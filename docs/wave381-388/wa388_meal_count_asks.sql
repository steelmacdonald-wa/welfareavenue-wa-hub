-- wave388 (14/12/26, Steel): "if meals were forgotten to be counted please send operations and program development a message on
-- slack ask for an amount in which someone could reply with the number and it gets added to the event and the source of truth number".
-- Applied as migrations wa388_meal_count_asks and wa388_tally_source_count.
-- A serving after the meals base date with nothing counted gets one Slack ask (fn/meal-count-ask, daily cron wa-meal-count-ask).
-- The answer (fn/slack-command: "Add the count" box, or a thread reply tagging @WA HUB) is written by wa388_record as that many
-- rows in pb_tally for the event (source 'count'), so the event, Program Builder, the board numbers and www_impact_figures
-- (the one meals figure) all include it. A later answer for the same event replaces the earlier Slack count.

alter table public.pb_tally drop constraint pb_tally_source_check;
alter table public.pb_tally add constraint pb_tally_source_check check (source = any (array['hub'::text, 'form'::text, 'count'::text]));

create table if not exists public.pb_count_asks (
  event_id bigint primary key references public.volunteer_events(id) on delete cascade,
  asked_at timestamptz not null default now(),
  posts jsonb not null default '[]'::jsonb,
  status text not null default 'asked',
  meals int,
  answered_at timestamptz,
  answered_by text,
  answered_via text,
  constraint pb_count_asks_status_chk check (status in ('asked', 'answered', 'counted_in_hub'))
);
alter table public.pb_count_asks enable row level security;
revoke all on public.pb_count_asks from anon, authenticated;

create or replace function public.wa388_due()
returns table (event_id bigint, code text, event_date date, city text, title text, kind text)
language sql stable security definer set search_path to ''
as $$
  with b as (select coalesce((c.value::text::jsonb->>'meals_base_date')::date, (c.value::text::jsonb->>'as_of')::date) d
             from public.app_config c where c.key = 'public_impact_figures')
  select e.id, e.code, e.event_date, public.wa298_city(e.location), e.title, e.kind
  from public.volunteer_events e, b
  where e.kind in ('service', 'meal') and coalesce(e.status, '') <> 'cancelled'
    and e.event_date > b.d
    and e.event_date <= ((now() at time zone 'America/Toronto')::date - 1)
    and e.event_date >= ((now() at time zone 'America/Toronto')::date - 21)
    and not exists (select 1 from public.pb_tally t where t.event_id = e.id)
    and not exists (select 1 from public.pb_count_asks a where a.event_id = e.id)
  order by e.event_date;
$$;

create or replace function public.wa388_record(p_event bigint, p_meals int, p_by text, p_by_email text, p_via text)
returns jsonb
language plpgsql security definer set search_path to ''
as $$
declare e record; v_real int; v_prev int; f jsonb;
begin
  if p_meals is null or p_meals < 0 or p_meals > 2000 then return jsonb_build_object('ok', false, 'reason', 'range'); end if;
  select * into e from public.volunteer_events where id = p_event;
  if e.id is null then return jsonb_build_object('ok', false, 'reason', 'no_event'); end if;
  select count(*) into v_real from public.pb_tally where event_id = p_event and source <> 'count';
  if v_real > 0 then
    update public.pb_count_asks set status = 'counted_in_hub' where event_id = p_event;
    return jsonb_build_object('ok', false, 'reason', 'counted_in_hub', 'meals', v_real);
  end if;
  select count(*) into v_prev from public.pb_tally where event_id = p_event and source = 'count';
  delete from public.pb_tally where event_id = p_event and source = 'count';
  if p_meals > 0 then
    insert into public.pb_tally (event_id, served_on, city, meal, source, by_name, import_key, extra)
    select p_event, e.event_date, public.wa298_city(e.location), 'standard', 'count', nullif(btrim(coalesce(p_by, '')), ''),
           'count:' || p_event || ':' || g, jsonb_build_object('counted_after', true, 'via', coalesce(p_via, 'slack'), 'by_email', p_by_email)
    from generate_series(1, p_meals) g;
  end if;
  insert into public.pb_count_asks (event_id, status, meals, answered_at, answered_by, answered_via)
  values (p_event, 'answered', p_meals, now(), p_by, p_via)
  on conflict (event_id) do update set status = 'answered', meals = excluded.meals, answered_at = now(), answered_by = excluded.answered_by, answered_via = excluded.answered_via;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by, changed_at)
  values ('volunteer_event', p_event::text, 'meals counted after the event (wave388)', nullif(v_prev, 0)::text, p_meals::text, coalesce(p_by, 'Slack') || ' (' || coalesce(p_via, 'slack') || ')', now());
  f := public.www_impact_figures();
  return jsonb_build_object('ok', true, 'meals', p_meals, 'previous', v_prev, 'code', e.code, 'date', e.event_date,
                            'total', (f->>'meals_exact')::int, 'shown', (f->>'meals')::int);
end $$;

revoke all on function public.wa388_due() from public, anon, authenticated;
revoke all on function public.wa388_record(bigint, int, text, text, text) from public, anon, authenticated;
grant execute on function public.wa388_due() to service_role;
grant execute on function public.wa388_record(bigint, int, text, text, text) to service_role;

-- the daily ask, 10:23 Toronto (15:23 UTC in winter)
select cron.schedule('wa-meal-count-ask', '23 15 * * *', $c$select public.call_edge('meal-count-ask', '{"action":"run"}'::jsonb)$c$);
