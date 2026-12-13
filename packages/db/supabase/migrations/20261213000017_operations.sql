-- Keep profile self-service separate from privileges. Existing RLS remains in force.
revoke update on public.profiles from authenticated,anon,public;
grant update(full_name,phone,preferred_locale,preferred_currency,telegram_chat_id) on public.profiles to authenticated;
create table public.company_reviews (
 id uuid primary key default gen_random_uuid(),company_id uuid not null references public.tour_companies(id),
 reviewer uuid not null references auth.users, decision text not null check(decision in ('approved','rejected')),
 contact_checked boolean not null, documents_checked boolean not null,
 reason text not null check(length(trim(reason)) between 4 and 240),
 reviewed_at timestamptz not null default now());
alter table public.company_reviews enable row level security;
revoke all on public.company_reviews from public,anon,authenticated;
grant select on public.company_reviews to authenticated;
create policy review_admin on public.company_reviews for select to authenticated using(public.is_admin());

-- All status changes use a reviewed decision. Keep company registration open to owners.
revoke insert,update on public.tour_companies from public,anon,authenticated;
grant insert(owner_user_id,company_name,business_type,contact_name,phone_whatsapp,instagram_handle,telegram_chat_id,city,status) on public.tour_companies to authenticated;
create function public.review_business(p_id uuid,p_decision text,p_contact boolean,p_docs boolean,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
 if not coalesce(public.is_admin(),false) or auth.uid() is null
  or (p_decision='approved' and not(p_contact and p_docs)) then raise exception 'Review required'; end if;
 update public.tour_companies set status=p_decision
 where id=p_id and status<>p_decision and owner_user_id<>auth.uid() returning owner_user_id into owner_id;
 if not found then raise exception 'Refresh application';end if;
 insert into public.company_reviews(company_id,reviewer,decision,contact_checked,documents_checked,reason)
 values(p_id,auth.uid(),p_decision,p_contact,p_docs,trim(p_reason));
 if p_decision='rejected' then
  update public.travel_services set published=false where provider=owner_id;
 end if;
end $$;

-- Paid service bookings by booking month. USD collections and KGS contract values are distinct.
create function public.operations_report() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not coalesce(public.is_admin(),false) then raise exception 'Admin only'; end if;
 with months as (
 select generate_series(date_trunc('month',now() at time zone 'Asia/Bishkek')-interval '11 months',
 date_trunc('month',now() at time zone 'Asia/Bishkek'),interval '1 month') as m),
 totals as (select m, count(r.id) requests,
 count(r.id) filter(where payment_state='paid' and status='accepted') paid,
 coalesce(sum(total_kgs) filter(where payment_state='paid' and status='accepted'),0) gross,
 coalesce(sum(fee_kgs) filter(where payment_state='paid' and status='accepted'),0) fees,
 coalesce(sum(paid_cents) filter(where payment_state='paid' and status='accepted'),0) cents,
 coalesce(sum(paid_cents) filter(where payment_state='refunded'),0) refunded
 from months left join public.service_requests r on date_trunc('month',r.created_at at time zone 'Asia/Bishkek')=m group by m)
 select jsonb_build_object('months',jsonb_agg(jsonb_build_object('month',to_char(m,'YYYY-MM'),'requests',requests,'paid',paid,'gross',gross,'fees',fees,'cents',cents,'refunded',refunded) order by m),
 'pending',(select count(*) from public.tour_companies where status='pending'),
 'refunds',(select count(*) from public.service_requests where payment_state in ('refund_due','refunding')),
 'listings',(select count(*) from public.travel_services where published)) into result from totals;
 return result;
end $$;

-- Telegram is opt-in. Link a private chat via a short-lived one-use challenge.
create table public.booking_channels(owner_id uuid primary key references auth.users,chat_id bigint unique,
 challenge uuid unique, valid_until timestamptz);
create table public.booking_dispatch(alert_id uuid primary key references public.service_alerts,
 attempts int not null default 0, retry_at timestamptz not null default now(),sent_at timestamptz);
alter table public.booking_channels enable row level security;
alter table public.booking_dispatch enable row level security;
revoke all on public.booking_channels,public.booking_dispatch from public,anon,authenticated;
grant select,update on public.booking_dispatch to service_role;
create function public.booking_channel(p_action text) returns text language plpgsql security definer set search_path='' as $$
declare challenge_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in'; end if;
 if p_action='disable' then
  delete from public.booking_channels where owner_id=auth.uid();
  delete from public.booking_dispatch d using public.service_alerts a where d.alert_id=a.id and a.recipient=auth.uid() and d.sent_at is null;
  return 'off';
 elsif p_action='link' then
  challenge_id:=gen_random_uuid();
  insert into public.booking_channels(owner_id,challenge,valid_until) values(auth.uid(),challenge_id,now()+interval '10 minutes')
  on conflict(owner_id) do update set challenge=excluded.challenge,valid_until=excluded.valid_until;
  return challenge_id::text;
 end if;
 return case when exists(select 1 from public.booking_channels where owner_id=auth.uid() and chat_id is not null) then 'on' else 'off' end;
end $$;
create function public.connect_booking_channel(p_code uuid,p_chat bigint) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update public.booking_channels set chat_id=p_chat,challenge=null,valid_until=null
 where challenge=p_code and valid_until>now() and p_chat>0;
 return found;
end $$;
create function public.queue_booking_alert() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.booking_channels where owner_id=new.recipient and chat_id is not null) then
  insert into public.booking_dispatch(alert_id) values(new.id);
 end if; return new;
end $$;
create trigger booking_alert_queued after insert on public.service_alerts for each row execute function public.queue_booking_alert();
create function public.claim_booking_alerts() returns table(alert_id uuid,chat_id text,event text,request_id uuid)
language sql security definer set search_path='' as $$
 with due as (select d.alert_id from public.booking_dispatch d where d.sent_at is null and d.attempts<5 and d.retry_at<=now()
 order by d.retry_at limit 10 for update skip locked),
 claimed as (update public.booking_dispatch d set attempts=d.attempts+1,retry_at=now()+interval '5 minutes'*(d.attempts+1)
 from due where d.alert_id=due.alert_id returning d.alert_id)
 select a.id,c.chat_id::text,a.event,a.request_id from claimed join public.service_alerts a on a.id=claimed.alert_id
 join public.booking_channels c on c.owner_id=a.recipient where c.chat_id is not null
$$;
revoke all on function public.review_business(uuid,text,boolean,boolean,text), public.operations_report(),public.booking_channel(text),
 public.connect_booking_channel(uuid,bigint),public.claim_booking_alerts() from public,anon,authenticated;
grant execute on function public.review_business(uuid,text,boolean,boolean,text),public.operations_report(),public.booking_channel(text) to authenticated;
grant execute on function public.connect_booking_channel(uuid,bigint),public.claim_booking_alerts() to service_role;
