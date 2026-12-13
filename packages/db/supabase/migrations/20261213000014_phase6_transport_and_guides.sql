-- Inventory is published by trusted operators. Sample inventory stays out of production.
create table public.travel_services (
 id uuid primary key default gen_random_uuid(),
 provider uuid not null references auth.users(id),
 kind text not null check (kind in ('guides','car-rental')),
 name text not null, city text not null, description text not null,
 languages text[] not null default '{}',
 seats smallint check (seats between 1 and 20),
 daily_kgs integer not null check (daily_kgs between 1 and 1000000),
 hourly_kgs integer check (hourly_kgs between 1 and 1000000),
 published boolean not null default false,
 check (case when kind='guides' then cardinality(languages)>0 else seats is not null and hourly_kgs is null end)
);
create table public.service_requests (
 id uuid primary key default gen_random_uuid(),
 service_id uuid not null references public.travel_services,
 traveler uuid not null references auth.users(id),
 starts_at timestamptz not null,
 unit text not null check(unit in ('hour','day')),
 quantity smallint not null check(quantity between 1 and 30),
 contact text not null check(length(trim(contact)) between 6 and 80),
 total_kgs integer not null,
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 unique(traveler,service_id,starts_at)
);
alter table public.travel_services enable row level security;
alter table public.service_requests enable row level security;
revoke all on public.travel_services,public.service_requests from public,anon,authenticated;
grant select(id,kind,name,city,description,languages,seats,daily_kgs,hourly_kgs,published) on public.travel_services to anon,authenticated;
create policy published_services on public.travel_services for select using(published);
grant select on public.service_requests to authenticated;
create policy my_requests on public.service_requests for select using(traveler=auth.uid());

create function public.request_service(p_service uuid,p_start timestamptz,p_unit text,p_qty int,p_contact text,p_expected int)
returns uuid language plpgsql security definer set search_path='' as $$
declare s public.travel_services; price int; ref uuid;
begin
 select * into s from public.travel_services where id=p_service and published for share;
 if not found or auth.uid() is null or p_start<=now() or p_qty not between 1 and 30
    or (p_unit='hour' and p_qty>12) then raise exception 'Unavailable'; end if;
 price := case p_unit when 'day' then s.daily_kgs when 'hour' then s.hourly_kgs end;
 if price is null or price*p_qty is distinct from p_expected then raise exception 'Refresh price'; end if;
 insert into public.service_requests(service_id,traveler,starts_at,unit,quantity,contact,total_kgs)
 values(s.id,auth.uid(),p_start,p_unit,p_qty,trim(p_contact),price*p_qty) returning id into ref;
 return ref;
end $$;
revoke all on function public.request_service(uuid,timestamptz,text,int,text,int) from public,anon;
grant execute on function public.request_service(uuid,timestamptz,text,int,text,int) to authenticated;

-- Allow the assigned provider to review and decide only their own pending requests.
create function public.owns_travel_service(sid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.travel_services where id=sid and provider=auth.uid())
$$;
revoke all on function public.owns_travel_service(uuid) from public,anon;
grant execute on function public.owns_travel_service(uuid) to authenticated;
create policy provider_inbox on public.service_requests for select to authenticated
 using(public.owns_travel_service(service_id));
grant update(status) on public.service_requests to authenticated;
create policy provider_decision on public.service_requests for update to authenticated
 using(status='pending' and public.owns_travel_service(service_id) and traveler<>auth.uid())
 with check(status in ('accepted','declined') and public.owns_travel_service(service_id));

create function public.check_service_slot() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='accepted' then
  perform 1 from public.travel_services where id=new.service_id for update;
  if new.starts_at<=now() or exists (
   select 1 from public.service_requests r
   where r.service_id=new.service_id and r.status='accepted' and r.id<>new.id
   and (r.starts_at,r.starts_at+make_interval(hours=>r.quantity*case r.unit when 'day' then 24 else 1 end))
   overlaps (new.starts_at,new.starts_at+make_interval(hours=>new.quantity*case new.unit when 'day' then 24 else 1 end))
  ) then raise exception 'Slot unavailable'; end if;
 end if;
 return new;
end $$;
create trigger service_slot before update of status on public.service_requests
for each row execute function public.check_service_slot();
create index service_inbox on public.service_requests(service_id,status,starts_at);
create index provider_inventory on public.travel_services(provider);
