-- Approved companies may submit private drafts. Only an administrator can publish.
create function public.submit_service(p_kind text, p_name text, p_city text, p_description text,
 p_daily integer, p_hourly integer, p_seats integer, p_languages text[])
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); ref uuid;
begin
 perform 1 from public.tour_companies where owner_user_id=uid and status='approved' for update;
 if not found then raise exception 'Company approval required'; end if;
 if length(trim(p_name)) not between 2 and 100 or length(trim(p_city)) not between 2 and 80
    or length(trim(p_description)) not between 10 and 1200
    or cardinality(p_languages)>12 or exists(select 1 from unnest(p_languages) lang where lang is null or length(trim(lang)) not between 1 and 40)
    or (p_kind='guides' and p_seats is not null)
    or (p_kind='car-rental' and cardinality(p_languages)>0)
 then raise exception 'Invalid listing'; end if;
 if exists(select 1 from public.travel_services where provider=uid and kind=p_kind
    and lower(name)=lower(trim(p_name)) and lower(city)=lower(trim(p_city)))
 then raise exception 'Duplicate listing' using errcode='23505'; end if;
 insert into public.travel_services(provider,kind,name,city,description,languages,seats,daily_kgs,hourly_kgs,published)
 values(uid,p_kind,trim(p_name),trim(p_city),trim(p_description),p_languages,p_seats,p_daily,p_hourly,false)
 returning id into ref;
 return ref;
end $$;

create function public.service_workspace()
returns table(id uuid,kind text,name text,city text,description text,languages text[],seats smallint,
 daily_kgs integer,hourly_kgs integer,published boolean,company text)
language sql stable security definer set search_path='' as $$
 select s.id,s.kind,s.name,s.city,s.description,s.languages,s.seats,s.daily_kgs,s.hourly_kgs,s.published,c.company_name
 from public.travel_services s join public.tour_companies c on s.provider=c.owner_user_id
 where s.provider=auth.uid() or public.is_admin()
 order by s.published,s.city,s.name,s.id
$$;

create function public.set_service_visibility(p_id uuid,p_publish boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Admin required'; end if;
 update public.travel_services s set published=p_publish
 where s.id=p_id and published<>p_publish and (not p_publish or exists (
   select 1 from public.tour_companies c where c.owner_user_id=s.provider and c.status='approved'));
 if not found then raise exception 'Refresh listings'; end if;
 return p_publish;
end $$;

revoke all on function public.submit_service(text,text,text,text,integer,integer,integer,text[]),
 public.service_workspace(),public.set_service_visibility(uuid,boolean) from public,anon;
grant execute on function public.submit_service(text,text,text,text,integer,integer,integer,text[]),
 public.service_workspace(),public.set_service_visibility(uuid,boolean) to authenticated;
