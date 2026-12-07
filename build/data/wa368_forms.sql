-- 06/12/26 - wave368: each person's page and forms on the serving's Itinerary tab, and the Hub's program forms
-- set beside the three Google Forms (Tracking, Debrief, Volunteer). Applied 06/12/26 (migration wa368_people, then the data).

-- 1. Who is on a serving, the forms their role gets and their own link (the Itinerary tab's first card).
create or replace function public.wa368_people(p_event bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $fn$
declare
  v_can boolean := coalesce(public.wa256_can_text(), false);
  v_base text := coalesce((select value from public.app_config where key = 'sms_link_base'), 'https://hub.welfareavenue.com/c/');
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only'; end if;
  if not exists (select 1 from public.volunteer_events where id = p_event) then raise exception 'No such event.'; end if;
  return jsonb_build_object('can', v_can, 'edit', coalesce(public.pb_can_edit(), false),
    'people', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', er.id, 'name', er.person_name, 'role', lower(coalesce(er.role, '')), 'confirmed', coalesce(er.confirm_status, '') = 'confirmed',
        'link', case when v_can and er.confirm_token is not null then v_base || er.confirm_token end,
        'count', coalesce(public.pb_may_count(er.id), false), 'talk', coalesce(public.pb_may_talk(er.id), false),
        'check', lower(coalesce(er.role, '')) = 'team_leader')
        order by (coalesce(er.confirm_status, '') = 'confirmed') desc, lower(coalesce(er.role, '')), er.person_name), '[]'::jsonb)
      from public.event_roster er
      where er.event_id = p_event and lower(coalesce(er.status, '')) not in ('cancelled', 'unavailable') and coalesce(er.confirm_status, '') <> 'declined'));
end $fn$;
revoke all on function public.wa368_people(bigint) from public, anon;
grant execute on function public.wa368_people(bigint) to authenticated, service_role;
comment on function public.wa368_people(bigint) is 'Volunteer Manager, a serving''s Itinerary tab (wave368): each person on the serving, whether they confirmed, which forms their role gets (the count by pb_may_count, Conversations by pb_may_talk, the team leader''s storage check) and their own link. Staff only; links only for people who may message volunteers (wa256_can_text). Read-only.';

-- 2. The count beside the Tracking form: the age choices say their band. The four values stay (the dashboard and past reports are built on them).
update public.pb_forms set updated_at = now(), updated_by = 'wave368', def = jsonb_set(def, '{fields}', (
  select jsonb_agg(case when f->>'k' = 'age' then jsonb_set(f, '{o}', (
    select jsonb_agg(o || case o->>'v'
      when 'child' then '{"en":"Child 0-12","fr":"Enfant 0-12"}'::jsonb
      when 'youth' then '{"en":"Teen 13-19","fr":"Ado 13-19"}'::jsonb
      when 'adult' then '{"en":"Adult 20-59","fr":"Adulte 20-59"}'::jsonb
      when 'senior' then '{"en":"Senior 60+","fr":"Aîné·e 60+"}'::jsonb
      else '{}'::jsonb end order by ord) from jsonb_array_elements(f->'o') with ordinality x(o, ord))) else f end order by ford)
  from jsonb_array_elements(def->'fields') with ordinality y(f, ford)))
where key = 'count';

-- 3. The debrief and the survey beside the Debrief and Volunteer forms: the forms' words for two needs, and the debrief in the form's order.
update public.volunteer_survey_questions set updated_at = now(), updated_by = 'wave368', options = (
  select jsonb_agg(o || case o->>'v'
    when 'housing' then '{"en":"Housing assistance","fr":"Aide au logement"}'::jsonb
    when 'employment' then '{"en":"Employment assistance","fr":"Aide à l’emploi"}'::jsonb
    else '{}'::jsonb end order by ord) from jsonb_array_elements(options) with ordinality x(o, ord))
where qkey = 'needs';
update public.volunteer_survey_questions set sort = 175, updated_at = now(), updated_by = 'wave368' where role = 'community_debrief' and qkey = 'services';
update public.volunteer_survey_questions set sort = 178, updated_at = now(), updated_by = 'wave368' where role = 'community_debrief' and qkey = 'clothes_after';
insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
values ('pb_forms', 'count', 'def', 'Child, Youth, Adult, Senior', 'Child 0-12, Teen 13-19, Adult 20-59, Senior 60+ (the Tracking form''s bands; values unchanged)', 'Claude (for Steel, 06/12/26)'),
       ('volunteer_survey_questions', 'needs', 'options', 'Housing, Employment', 'Housing assistance, Employment assistance (the Google Forms'' words)', 'Claude (for Steel, 06/12/26)'),
       ('volunteer_survey_questions', 'community_debrief', 'sort', 'clothes_after 110, services 180', 'services 175, clothes_after 178 (the Debrief form''s order)', 'Claude (for Steel, 06/12/26)');

-- 4. wave368b (Steel, 06/12/26: yes to both, to align with the Tracking form). Applied as migration
-- wa368b_count_like_the_tracking_form: pb_tally's age check takes 'young_adult'; volunteer_tally_add and pb_link_add accept it;
-- pb_form_save's fixed age list takes it and the count allows 10 choices a question; the count's form gains Young adult 20-29
-- (Adult becomes 30-59) and the question eth, Perceived race/ethnicity, with the form's nine choices (stored in pb_tally.extra).
