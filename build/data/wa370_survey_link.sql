-- 07/12/26 - wave370: the volunteer survey on one link per serving (Steel, 07/12/26: "one link that people open up, and if
-- they're signed up to the event, they will [...] get the survey link, which we can post in our WhatsApp chats").
-- The link lists the people on the serving by first name and last initial; a volunteer taps their name and gets the survey
-- for their role. The answer is saved on their spot, exactly as from their own link. An answer already in is never
-- shown or replaced through the shared link.
alter table public.pb_form_links drop constraint pb_form_links_form_check;
alter table public.pb_form_links add constraint pb_form_links_form_check check (form = any (array['count', 'talk', 'survey']));

create or replace function public.pb_links_for(p_event bigint)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare v_who text := lower(coalesce(auth.jwt()->>'email', 'staff')); f text;
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only'; end if;
  if not exists (select 1 from public.volunteer_events where id = p_event) then raise exception 'No such event.'; end if;
  foreach f in array array['count', 'talk', 'survey'] loop
    insert into public.pb_form_links (code, event_id, form, created_by) values (replace(gen_random_uuid()::text, '-', ''), p_event, f, v_who) on conflict (event_id, form) do nothing;
  end loop;
  return (select jsonb_object_agg(l.form, 'https://hub.welfareavenue.com/c/?f=' || l.code) from public.pb_form_links l where l.event_id = p_event);
end $fn$;

create or replace function public.pb_link_get(p_code text)
returns jsonb language plpgsql stable security definer set search_path to '' as $fn$
declare l record;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9]{10,40}$' then return null; end if;
  select k.code, k.form, e.id as event_id, e.event_date, e.start_time, e.status, e.location into l
    from public.pb_form_links k join public.volunteer_events e on e.id = k.event_id where k.code = p_code;
  if not found or l.status = 'cancelled' then return null; end if;
  if l.form = 'survey' then   -- wave370: the volunteer survey; names as first name and last initial, nothing else about anyone
    return jsonb_build_object('kind', 'survey', 'open', public.wa174_survey_open(l.event_date, coalesce(l.start_time, '12:00'::time)),
      'day', l.event_date, 'start', coalesce(l.start_time, '12:00'::time), 'city', public.wa298_city(l.location),
      'people', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.nm, 'done', x.done) order by lower(x.nm), x.id), '[]'::jsonb)
        from (select er.id,
                btrim(split_part(btrim(er.person_name), ' ', 1) || case when position(' ' in btrim(er.person_name)) > 0 then ' ' || upper(left(regexp_replace(btrim(er.person_name), '^.*\s', ''), 1)) || '.' else '' end) as nm,
                exists (select 1 from public.volunteer_survey_responses s where s.roster_id = er.id) as done
              from public.event_roster er
              where er.event_id = l.event_id and btrim(coalesce(er.person_name, '')) <> '' and lower(coalesce(er.status, '')) not in ('cancelled', 'unavailable') and coalesce(er.confirm_status, '') <> 'declined') x));
  end if;
  return jsonb_build_object('kind', l.form, 'open', public.wa298_tally_open(l.event_date, l.start_time), 'preview', false, 'mine', 0, 'mine_form', true, 'can_share', false, 'team', '[]'::jsonb,
    'count', case when l.form = 'count' then (select count(*) from public.pb_tally t where t.event_id = l.event_id) else (select count(*) from public.pb_conversations c where c.event_id = l.event_id) end,
    'form', public.pb_form_public(l.form), 'day', l.event_date, 'start', coalesce(l.start_time, '12:00'::time), 'city', public.wa298_city(l.location));
end $fn$;

create or replace function public.pb_link_survey_get(p_code text, p_roster bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $fn$
declare l record; r record;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9]{10,40}$' or p_roster is null then return null; end if;
  select k.event_id, e.event_date, coalesce(e.start_time, '12:00'::time) as start_time, e.status into l
    from public.pb_form_links k join public.volunteer_events e on e.id = k.event_id where k.code = p_code and k.form = 'survey';
  if not found or l.status = 'cancelled' then return null; end if;
  select er.id, lower(coalesce(er.role, '')) as role into r from public.event_roster er
    where er.id = p_roster and er.event_id = l.event_id and lower(coalesce(er.status, '')) not in ('cancelled', 'unavailable') and coalesce(er.confirm_status, '') <> 'declined';
  if not found then return null; end if;
  if exists (select 1 from public.volunteer_survey_responses s where s.roster_id = r.id) then return jsonb_build_object('done', true, 'role', r.role); end if;
  return jsonb_build_object('done', false, 'role', r.role,
    'survey', jsonb_build_object('open', public.wa174_survey_open(l.event_date, l.start_time), 'questions', public.wa174_questions(r.role), 'answers', null, 'submitted_at', null));
end $fn$;

create or replace function public.pb_link_survey_submit(p_code text, p_roster bigint, p jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare v_event bigint; v_token text;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9]{10,40}$' or p_roster is null then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  select k.event_id into v_event from public.pb_form_links k where k.code = p_code and k.form = 'survey';
  if not found then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  select er.confirm_token into v_token from public.event_roster er where er.id = p_roster and er.event_id = v_event;
  if not found or v_token is null then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if exists (select 1 from public.volunteer_survey_responses s where s.roster_id = p_roster) then return jsonb_build_object('ok', false, 'reason', 'done'); end if;
  return public.volunteer_survey_submit(v_token, p);   -- the same checks and the same row as from their own link
end $fn$;
revoke all on function public.pb_link_survey_get(text, bigint) from public;
revoke all on function public.pb_link_survey_submit(text, bigint, jsonb) from public;
grant execute on function public.pb_link_survey_get(text, bigint) to anon, authenticated, service_role;
grant execute on function public.pb_link_survey_submit(text, bigint, jsonb) to anon, authenticated, service_role;
comment on function public.pb_link_survey_get(text, bigint) is 'The volunteer survey on a serving''s shared link (wave370): the questions for the role of the person who tapped their name. Never returns an answer already given.';
comment on function public.pb_link_survey_submit(text, bigint, jsonb) is 'The volunteer survey on a serving''s shared link (wave370): saves the answer on that person''s spot through volunteer_survey_submit. Refuses when an answer is already in, so the shared link cannot replace one.';
delete from public.app_config where key = 'sms_survey_url' and value like 'https://docs.google.com/forms/%';   -- the leftover Google Form address; nothing reads it

-- Program Builder, Every serving: the Survey answers column also counts the Google Volunteer Survey answers matched to the
-- serving, and the ratings fall back to the Google debrief when no Hub debrief was filled (Steel, 07/12/26: "this doesn't
-- seem to be filled out"). The tiles already counted both; the table showed the Hub's own answers only.
do $$
declare d text;
  a1 text := $a$'responses', (select count(*) from sr where sr.event_id = ev.id),$a$;
  a2 text := $a$'meal_rating', (select round(avg((sr.answers->>'meal_rating')::numeric), 1) from sr where sr.event_id = ev.id and sr.role = 'community_debrief' and jsonb_typeof(sr.answers->'meal_rating') = 'number'),$a$;
  a3 text := $a$'service_rating', (select round(avg((sr.answers->>'service_rating')::numeric), 1) from sr where sr.event_id = ev.id and sr.role = 'community_debrief' and jsonb_typeof(sr.answers->'service_rating') = 'number')$a$;
begin
  select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = 'pb_dashboard';
  if position('wave370' in d) > 0 then return; end if;
  if position(a1 in d) = 0 or position(a2 in d) = 0 or position(a3 in d) = 0 then raise exception 'pb_dashboard is not as expected: nothing was changed.'; end if;
  d := replace(d, a1, $b$'responses', (select count(*) from sr where sr.event_id = ev.id) + (select count(*) from public.pb_form_answers fa where fa.form = 'volunteer_survey' and fa.event_id = ev.id),   /* wave370: the Google Form's answers too */$b$);
  d := replace(d, a2, $b$'meal_rating', coalesce((select round(avg((sr.answers->>'meal_rating')::numeric), 1) from sr where sr.event_id = ev.id and sr.role = 'community_debrief' and jsonb_typeof(sr.answers->'meal_rating') = 'number'), (select round(avg((fa.answers->>'meal_rating')::numeric), 1) from public.pb_form_answers fa where fa.form = 'debrief' and fa.event_id = ev.id and jsonb_typeof(fa.answers->'meal_rating') = 'number')),$b$);
  d := replace(d, a3, $b$'service_rating', coalesce((select round(avg((sr.answers->>'service_rating')::numeric), 1) from sr where sr.event_id = ev.id and sr.role = 'community_debrief' and jsonb_typeof(sr.answers->'service_rating') = 'number'), (select round(avg((fa.answers->>'service_rating')::numeric), 1) from public.pb_form_answers fa where fa.form = 'debrief' and fa.event_id = ev.id and jsonb_typeof(fa.answers->'service_rating') = 'number'))$b$);
  execute d;
end $$;
