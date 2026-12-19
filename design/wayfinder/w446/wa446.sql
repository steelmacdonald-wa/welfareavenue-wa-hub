-- WA wave446: Wayfinder steps in (19/12/26). Steel: "explore how wayfinder could be proactive and go from the bottom right corner
-- to somewhere on a page where it could go help", then "yes" to building Fill the gap (meal counts) and Offer a draft (thank-yous).
-- Read: wa446_nudges() for the signed-in person, only what their access already lets them see.
-- Write: wa446_meals_record (through wa388_record, the same path as the Slack replies) and wa446_gift_thanked (ticks or makes the
-- wave392 thank-you task and logs the thank-you on the donor's timeline). Nothing is sent from here.

create or replace function public.wa446_can(p_tab text)
returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(public.wa_page_ok(p_tab),
                  exists (select 1 from public.hub_roles r where r.email = public.wa_email() and r.role in ('member', 'leader', 'admin')), false)
     and exists (select 1 from public.hub_roles r where r.email = public.wa_email() and coalesce(r.role, '') <> 'blocked');
$$;

create or replace function public.wa446_me()
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('email', public.wa_email(),
    'name', coalesce((select m.name from public.team_members m where lower(m.email) = lower(public.wa_email()) and coalesce(m.active, true) limit 1), public.wa_email()),
    'department', (select m.department from public.team_members m where lower(m.email) = lower(public.wa_email()) and coalesce(m.active, true) limit 1),
    'role', (select r.role from public.hub_roles r where r.email = public.wa_email()),
    'thanks_owner', (select value::jsonb ->> 'owner' from public.app_config where key = 'big_gift_thanks'));
$$;

create or replace function public.wa446_meals_list()
returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'code', e.code, 'date', e.event_date, 'city', public.wa298_city(e.location),
           'title', nullif(btrim(coalesce(e.title, '')), ''), 'status', e.status, 'link', '#volunteering/e/' || e.id) order by e.event_date desc), '[]'::jsonb)
  from public.volunteer_events e
  where e.kind in ('service', 'meal') and coalesce(e.status, '') <> 'cancelled'
    and e.event_date >= (case when extract(month from current_date) >= 10 then make_date(extract(year from current_date)::int, 10, 1)
                              else make_date(extract(year from current_date)::int - 1, 10, 1) end)
    and e.event_date < current_date
    and coalesce(e.title, '') !~* '(^|\W)test(\W|$)'
    and coalesce(public.wa393_event_meals(e.id), 0) = 0;
$$;

create or replace function public.wa446_gifts_list()
returns jsonb language sql stable security definer set search_path to '' as $$
  with cfg as (select coalesce((value::jsonb ->> 'min')::numeric, 250) mn from public.app_config where key = 'big_gift_thanks'
               union all select 250 where not exists (select 1 from public.app_config where key = 'big_gift_thanks') limit 1)
  select coalesce(jsonb_agg(jsonb_build_object('id', dn.id, 'contact_id', c.id,
           'name', coalesce(nullif(c.full_name, ''), c.primary_email, 'A donor'),
           'first', split_part(coalesce(nullif(c.full_name, ''), 'there'), ' ', 1), 'email', c.primary_email,
           'amount', dn.amount, 'on', coalesce(dn.donated_at, dn.created_at)::date, 'campaign', nullif(dn.campaign, ''),
           'task', t.id, 'owner', t.owner, 'link', '#crm/c/' || c.id) order by coalesce(dn.donated_at, dn.created_at) desc), '[]'::jsonb)
  from public.crm_donations dn
  join public.crm_contacts c on c.id = coalesce((select x.merged_into from public.crm_contacts x where x.id = dn.contact_id), dn.contact_id)
  left join public.wa392_gift_tasks gt on gt.donation_id = dn.id
  left join public.dept_tasks t on t.id = gt.task_id
  cross join cfg
  where dn.amount >= cfg.mn and coalesce(dn.donated_at, dn.created_at) >= now() - interval '365 days'
    and coalesce(dn.refunded_amount, 0) = 0 and coalesce(dn.kind, 'donation') not in ('registration', 'ticket')
    and (t.id is null or not coalesce(t.done, false));
$$;

create or replace function public.wa446_nudges()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare out jsonb := jsonb_build_object('me', public.wa446_me());
begin
  if public.wa_email() = '' then return '{}'::jsonb; end if;
  if public.wa446_can('volunteering') or public.wa446_can('programs') then out := out || jsonb_build_object('meals', public.wa446_meals_list()); end if;
  if public.wa446_can('crm') then out := out || jsonb_build_object('gifts', public.wa446_gifts_list()); end if;
  return out;
end $$;

create or replace function public.wa446_meals_record(p_event bigint, p_meals int)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me jsonb := public.wa446_me();
begin
  if not (public.wa446_can('volunteering') or public.wa446_can('programs')) then return jsonb_build_object('ok', false, 'reason', 'access'); end if;
  if not exists (select 1 from jsonb_array_elements(public.wa446_meals_list()) x where (x ->> 'id')::bigint = p_event) then
    return jsonb_build_object('ok', false, 'reason', 'not_waiting');
  end if;
  return public.wa388_record(p_event, p_meals, me ->> 'name', me ->> 'email', 'wayfinder');
end $$;

create or replace function public.wa446_gift_thanked(p_donation bigint, p_how text default 'note')
returns jsonb language plpgsql security definer set search_path to '' as $$
declare me jsonb := public.wa446_me(); g jsonb; v_task bigint; v_how text := case when p_how in ('call', 'email', 'note', 'in_person') then p_how else 'note' end;
begin
  if not public.wa446_can('crm') then return jsonb_build_object('ok', false, 'reason', 'access'); end if;
  select x into g from jsonb_array_elements(public.wa446_gifts_list()) x where (x ->> 'id')::bigint = p_donation;
  if g is null then return jsonb_build_object('ok', false, 'reason', 'not_waiting'); end if;
  v_task := nullif(g ->> 'task', '')::bigint;
  if v_task is not null then
    update public.dept_tasks set done = true, status = 'Done', updated_by = me ->> 'name', updated_at = now() where id = v_task;
  else
    insert into public.dept_tasks (department, subsection, title, owner, status, flag, priority, done, due_date, description, opened_at, updated_by, updated_at)
    values ('fundraising', 'Donor thanks', left('Thank ' || (g ->> 'name') || ' personally for their ' || to_char((g ->> 'amount')::numeric, 'FM$999,999,990.00') || ' gift', 200),
            me ->> 'name', 'Done', false, false, true, current_date,
            'Thanked through Wayfinder on ' || to_char(current_date, 'FMDD Mon YYYY') || ' by ' || (me ->> 'name') || '. Their CRM page: https://hub.welfareavenue.com/#crm/c/' || (g ->> 'contact_id'),
            now(), me ->> 'name', now())
    returning id into v_task;
    insert into public.wa392_gift_tasks (donation_id, task_id) values (p_donation, v_task);
  end if;
  insert into public.crm_interactions (contact_id, kind, direction, channel, subject, summary, occurred_at, source, source_ref, created_by)
  values ((g ->> 'contact_id')::bigint, case v_how when 'call' then 'call' when 'email' then 'email' when 'in_person' then 'meeting' else 'note' end, 'out',
          case v_how when 'call' then 'phone' when 'email' then 'email' when 'in_person' then 'in_person' else 'note' end, 'Personal thank-you',
          'Thanked personally for their ' || to_char((g ->> 'amount')::numeric, 'FM$999,999,990.00') || ' gift of ' || to_char((g ->> 'on')::date, 'FMDD Mon YYYY') || ' (' || replace(v_how, '_', ' ') || ').',
          now(), 'wayfinder', 'donation:' || p_donation, me ->> 'name');
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('crm_donation', p_donation::text, 'personal thanks', null, 'thanked (' || v_how || '), task ' || v_task, coalesce(me ->> 'name', 'Wayfinder') || ' (wave446)');
  return jsonb_build_object('ok', true, 'task', v_task);
end $$;

revoke all on function public.wa446_can(text), public.wa446_me(), public.wa446_meals_list(), public.wa446_gifts_list() from public, anon;
revoke all on function public.wa446_nudges(), public.wa446_meals_record(bigint, int), public.wa446_gift_thanked(bigint, text) from public, anon;
grant execute on function public.wa446_nudges(), public.wa446_meals_record(bigint, int), public.wa446_gift_thanked(bigint, text) to authenticated, service_role;
grant execute on function public.wa446_can(text), public.wa446_me(), public.wa446_meals_list(), public.wa446_gifts_list() to service_role;
