-- Apply after 000015. Existing pending requests remain actionable without a hold.
alter table public.service_requests
 drop constraint service_requests_status_check,
 drop constraint service_requests_traveler_service_id_starts_at_key,
 add constraint service_requests_status_check check(status in ('pending','accepted','declined','cancelled')),
 add column hold_until timestamptz,
 add column fee_rate numeric(5,2) check(fee_rate between 0 and 50),
 add column fee_kgs numeric(12,2) generated always as (round(total_kgs*fee_rate/100,2)) stored,
 add column payment_state text not null default 'unpaid' check(payment_state in ('unpaid','paid','refund_due','refunding','refunded')),
 add column paid_cents bigint;
create unique index active_service_request on public.service_requests(traveler,service_id,starts_at)
 where status in ('pending','accepted');
create index service_schedule on public.service_requests(service_id,starts_at) where status in ('pending','accepted');
update public.service_requests r set fee_rate=c.commission_rate
 from public.travel_services s join public.tour_companies c on c.owner_user_id=s.provider
 where r.service_id=s.id;

create table public.service_blocks(
 service_id uuid references public.travel_services not null,
 day date not null, primary key(service_id,day));
create table public.service_alerts(
 id uuid primary key default gen_random_uuid(), recipient uuid not null references auth.users,
 request_id uuid not null references public.service_requests, event text not null,
 sent_at timestamptz not null default now(), seen boolean not null default false);
create index service_alert_feed on public.service_alerts(recipient,sent_at desc);
create table public.service_charges(
 request_id uuid primary key references public.service_requests,
 usd_cents bigint not null check(usd_cents>0), kgs_per_usd numeric not null check(kgs_per_usd>0),
 intent text unique, refund_id text unique, created_at timestamptz not null default now());
alter table public.service_charges enable row level security;
alter table public.service_alerts enable row level security;
alter table public.service_blocks enable row level security;
revoke all on public.service_charges,public.service_alerts,public.service_blocks from public,anon,authenticated;
grant select,update(seen) on public.service_alerts to authenticated;
create policy own_alerts on public.service_alerts for all to authenticated using(recipient=auth.uid()) with check(recipient=auth.uid());
grant select on public.service_blocks to authenticated;
create policy own_blocks on public.service_blocks for select using(public.owns_travel_service(service_id));

create function public.service_busy(p_id uuid,p_from timestamptz,p_to timestamptz)
returns table(begins timestamptz,ends timestamptz)
language sql stable security definer set search_path='' as $$
 with ranges as (
 select starts_at a,starts_at+make_interval(hours=>quantity*case unit when 'day' then 24 else 1 end) b
 from public.service_requests where service_id=p_id and (status='accepted' or (status='pending' and hold_until>now()))
 union all
 select day::timestamp at time zone 'Asia/Bishkek',(day+1)::timestamp at time zone 'Asia/Bishkek'
 from public.service_blocks where service_id=p_id)
 select a,b from ranges where a<p_to and b>p_from and p_to>p_from and p_to<=p_from+interval '93 days'
 and exists(select 1 from public.travel_services where id=p_id and published)
$$;

create function public.block_service_day(p_id uuid,p_day date,p_block boolean)
returns void language plpgsql security definer set search_path='' as $$
declare a timestamptz:=p_day::timestamp at time zone 'Asia/Bishkek';
begin
 perform 1 from public.travel_services where id=p_id and provider=auth.uid() and published for update;
 if not found or p_day<(now() at time zone 'Asia/Bishkek')::date then raise exception 'Not available';end if;
 if p_block then
  if exists(select 1 from public.service_busy(p_id,a,a+interval '24 hours')) then raise exception 'Occupied';end if;
  insert into public.service_blocks values(p_id,p_day);
 else delete from public.service_blocks where service_id=p_id and day=p_day;end if;
end $$;

-- Serialize every reservation/acceptance with blackout changes on the listing row.
drop trigger service_slot on public.service_requests;
create or replace function public.check_service_slot() returns trigger
language plpgsql security definer set search_path='' as $$
declare s public.travel_services; finish timestamptz;
begin
 if tg_op='UPDATE' and new.status not in ('accepted','declined') then
  if new.status<>'cancelled' or old.status not in ('accepted','pending') or old.starts_at<=now()
   or auth.uid() is null or (old.traveler<>auth.uid() and not public.owns_travel_service(old.service_id))
   then raise exception 'Invalid cancellation';end if;
  if old.payment_state='paid' then new.payment_state:='refund_due';end if;
  return new;
 end if;
 if tg_op='UPDATE' and (old.status<>'pending' or not public.owns_travel_service(old.service_id) or old.traveler=auth.uid())
 then raise exception 'Invalid decision';end if;
 if new.status='declined' then return new;end if;
 select * into s from public.travel_services where id=new.service_id and published for update;
 if not found or new.starts_at<=now() or s.provider=new.traveler then raise exception 'Unavailable';end if;
 if tg_op='INSERT' then
  select commission_rate into new.fee_rate from public.tour_companies where owner_user_id=s.provider and status='approved';
  if new.fee_rate is null then raise exception 'Unapproved company';end if;
  new.hold_until:=least(now()+interval '15 minutes',new.starts_at);
 end if;
 finish:=new.starts_at+make_interval(hours=>new.quantity*case new.unit when 'day' then 24 else 1 end);
 if exists(select 1 from public.service_requests r where r.service_id=new.service_id and r.id<>new.id
   and (r.status='accepted' or (r.status='pending' and r.hold_until>now()))
   and r.starts_at<finish and r.starts_at+make_interval(hours=>r.quantity*case r.unit when 'day' then 24 else 1 end)>new.starts_at)
 or exists(select 1 from public.service_blocks where service_id=new.service_id
   and (day::timestamp at time zone 'Asia/Bishkek')<finish and ((day+1)::timestamp at time zone 'Asia/Bishkek')>new.starts_at)
 then raise exception 'Slot unavailable';end if;
 return new;
end $$;
create trigger service_slot before insert or update of status on public.service_requests
 for each row execute function public.check_service_slot();

create function public.cancel_service(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.service_requests set status='cancelled' where id=p_id and status in ('pending','accepted')
 and (traveler=auth.uid() or public.owns_travel_service(service_id));
 if not found then raise exception 'Cannot cancel';end if;
end $$;

create function public.notify_service() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; ev text;
begin
 select provider into owner_id from public.travel_services where id=new.service_id;
 ev:=case when tg_op='INSERT' or old.status<>new.status then new.status else new.payment_state end;
 insert into public.service_alerts(recipient,request_id,event)
 select distinct u,new.id,ev from unnest(array[new.traveler,owner_id]) u where u is distinct from auth.uid();
 return new;
end $$;
create trigger service_alert after insert or update of status,payment_state on public.service_requests
 for each row execute function public.notify_service();

revoke all on function public.service_busy(uuid,timestamptz,timestamptz), public.block_service_day(uuid,date,boolean),public.cancel_service(uuid) from public,anon,authenticated;
grant execute on function public.service_busy(uuid,timestamptz,timestamptz) to anon,authenticated;
grant execute on function public.block_service_day(uuid,date,boolean),public.cancel_service(uuid) to authenticated;
create or replace function public.request_service(p_service uuid,p_start timestamptz,p_unit text,p_qty int,p_contact text,p_expected int)
returns uuid language plpgsql security definer set search_path='' as $$
declare s public.travel_services; price int; ref uuid;
begin
 select * into s from public.travel_services where id=p_service and published for update;
 if not found or auth.uid() is null or p_start<=now() or p_qty not between 1 and 30
    or (p_unit='hour' and p_qty>12) then raise exception 'Unavailable'; end if;
 price := case p_unit when 'day' then s.daily_kgs when 'hour' then s.hourly_kgs end;
 if price is null or price*p_qty is distinct from p_expected then raise exception 'Refresh price'; end if;
 insert into public.service_requests(service_id,traveler,starts_at,unit,quantity,contact,total_kgs)
 values(s.id,auth.uid(),p_start,p_unit,p_qty,trim(p_contact),price*p_qty) returning id into ref;
 return ref;
end $$;

-- Financial transitions are called only by the server after payment verification.
create function public.service_money(p_id uuid,p_event text,p_intent text,p_cents bigint,p_refund text)
returns text language plpgsql security definer set search_path='' as $$
declare r public.service_requests; c public.service_charges; target text;
begin
 select * into strict r from public.service_requests where id=p_id for update;
 select * into strict c from public.service_charges where request_id=p_id for update;
 if p_cents is distinct from c.usd_cents or p_intent is null or (c.intent is not null and c.intent<>p_intent)
 then raise exception 'Charge mismatch';end if;
 if p_event='paid' then
  if r.payment_state<>'unpaid' then return r.payment_state;end if;
  if r.status not in ('accepted','cancelled') then raise exception 'Not accepted';end if;
  update public.service_charges set intent=p_intent where request_id=p_id;
  target:=case when r.status='cancelled' then 'refund_due' else 'paid' end;
 elsif p_event in ('refunding','refunded','refund_due') and r.status='cancelled' and c.intent=p_intent
 and r.payment_state in ('refund_due','refunding','refunded') and p_refund is not null then
  if r.payment_state='refunded' then return r.payment_state;end if;
  if c.refund_id is not null and c.refund_id<>p_refund then raise exception 'Refund mismatch';end if;
  update public.service_charges set refund_id=p_refund where request_id=p_id;
  target:=p_event;
 else raise exception 'Invalid transition';end if;
 if target<>r.payment_state then
  update public.service_requests set payment_state=target,paid_cents=p_cents where id=p_id;
 end if;
 return target;
end $$;
revoke all on function public.service_money(uuid,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.service_money(uuid,text,text,bigint,text) to service_role;
grant select,insert on public.service_charges to service_role;
alter table public.service_charges add column checkout_id text unique;
grant update(checkout_id) on public.service_charges to service_role;
