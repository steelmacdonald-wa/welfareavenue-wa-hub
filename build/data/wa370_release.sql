-- 07/12/26 - wave370: the volunteer survey on one link per serving, and Every serving filled in. Run once, all of it.
-- A good run ends with live_md5 75a15cee11bbb1e9034c09a01ca44586 and c_md5 3e33abf153990edbb2f53abbea7bb0e1.
-- Part 1 is the database; part 2 the two pages (each checked against the live page before anything is written).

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

do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wc370_0$    if (fn === 'pb_link_get') return [fn, body];
$wc370_0$,
          $wc370_1$    if (fn === 'pb_link_get' || fn === 'pb_link_survey_get') return [fn, body];
    if (fn === 'volunteer_survey_submit') return ['pb_link_survey_submit', { p_code: c, p_roster: Number(S.fl.who) || 0, p: (body && body.p) || {} }];   /* wave370 */
$wc370_1$],
    array[$wc370_2$      if (r.body.kind === 'count') tallyLoad(); else talkLoad();
$wc370_2$,
          $wc370_3$      if (r.body.kind === 'survey') return;   /* wave370: nothing to load until they tap their name */
      if (r.body.kind === 'count') tallyLoad(); else talkLoad();
$wc370_3$],
    array[$wc370_4$  function formPaint() {
$wc370_4$,
          $wc370_5$  /* ---------- wave370 (07/12/26): the survey on one link per serving ----------
     Steel: one link the team can post in the WhatsApp group; whoever is on the serving taps their name and answers the
     survey for their role. Their answer lands on their own spot (pb_link_survey_submit); one already in is never shown. */
  function surveyLinkPaint(I, fr) {
    var dayTxt = ''; try { dayTxt = I.day ? day(I.day) : ''; } catch (e) { dayTxt = String(I.day || ''); }
    var h = '<h2>' + E(fr ? 'Comment ça s’est passé?' : 'How did it go?') + '</h2><div class="rule"></div><p style="margin:0 0 4px">' + E(dayTxt) + (I.city ? ' · ' + E(I.city) : '') + '</p>';
    var ppl = I.people || [], me = null; ppl.forEach(function (p) { if (String(p.id) === String(S.fl.who || '')) me = p; });
    if (S.d && S.d.survey && S.d.survey.submitted_at) S.fl.done = true;   /* sent: thank them; the shared link never reopens an answer */
    if (!I.open) h += '<div class="banner info">' + E(fr ? 'Le sondage ouvre une heure après le début du service et reste ouvert deux semaines.' : 'The survey opens an hour after the serving starts, and stays open for two weeks.') + '</div>';
    else if (!me) {
      h += '<p style="margin:14px 0 10px;font-weight:700">' + E(fr ? 'Touchez votre nom' : 'Tap your name') + '</p><div style="display:flex;flex-wrap:wrap;gap:8px">'
        + ppl.map(function (p) { return '<button type="button" data-flwho="' + E(p.id) + '"' + (p.done ? ' disabled' : '') + ' style="width:auto;min-height:44px;margin:0;padding:0 16px;border-radius:999px;border:1px solid rgba(16,63,57,.3);background:#FFFAF2;color:#103F39;font:inherit;font-weight:600;font-size:15px;' + (p.done ? 'opacity:.5' : 'cursor:pointer') + '">' + E(p.name) + (p.done ? ' ✓' : '') + '</button>'; }).join('')
        + '</div><p class="m" style="margin-top:14px">' + E(fr ? 'Votre nom n’y est pas? Écrivez à l’équipe : ' : 'Not on the list? Text the team: ') + '<a href="sms:' + OPS_TEL + '">' + OPS + '</a></p>';
    } else if (S.fl.done) {
      h += '<div class="banner ok">' + E(fr ? 'Merci, ' + me.name + ' : votre sondage est déjà reçu.' : 'Thank you, ' + me.name + ': your survey is already in.') + '</div><p><button type="button" data-flwho="0" style="width:auto;background:none;border:0;padding:0;color:#103F39;text-decoration:underline;font:inherit;cursor:pointer">' + E(fr ? 'Ce n’est pas vous?' : 'Not you?') + '</button></p>';
    } else {
      h += '<p style="margin:14px 0 0">' + E(fr ? 'Vous répondez en tant que ' : 'Answering as ') + '<b>' + E(me.name) + '</b> · <button type="button" data-flwho="0" style="width:auto;background:none;border:0;padding:0;color:#103F39;text-decoration:underline;font:inherit;cursor:pointer">' + E(fr ? 'Ce n’est pas vous?' : 'Not you?') + '</button></p>'
        + (S.d && S.d.survey ? surveyHtml() : '<p class="m">' + E(fr ? 'Un instant…' : 'One moment…') + '</p>');
    }
    app.innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-flwho]') : null; if (!b || !S.fl || !S.fl.info || S.fl.info.kind !== 'survey') return;
    e.preventDefault();
    var id = b.getAttribute('data-flwho');
    S.fl.who = id === '0' ? '' : id; S.fl.done = false; S.sv = null; S.svEdit = false; S.d = { first: '', role: '' };
    paint(); if (!S.fl.who) return;
    rpc('pb_link_survey_get', { p_code: S.fl.code, p_roster: Number(id) }).then(function (r) {
      if (!S.fl || String(S.fl.who) !== String(id)) return;
      if (!r.ok || !r.body) { S.fl.who = ''; paint(); return; }
      if (r.body.done) { S.fl.done = true; paint(); return; }
      S.d = { first: '', role: r.body.role || '', survey: r.body.survey }; paint();
    });
  });
  function formPaint() {
$wc370_5$],
    array[$wc370_6$    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';
    var nmEl = document.getElementById('flName')$wc370_6$,
          $wc370_7$    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';
    if (I.kind === 'survey') { surveyLinkPaint(I, fr); return; }   /* wave370 */
    var nmEl = document.getElementById('flName')$wc370_7$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'c/index.html';
  v_md5 := md5(v);
  if v_md5 = '3e33abf153990edbb2f53abbea7bb0e1' then raise notice 'c/index.html is already done, left as it is.'; return; end if;
  if v_md5 <> 'a4a35d5a802be60c690736a2d1f707bf' then raise exception 'Nothing was changed: the live c/index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of c/index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '3e33abf153990edbb2f53abbea7bb0e1' or octet_length(v) <> 222274 then raise exception 'Nothing was changed: the edited c/index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in c/index.html.'; end if;
  len := length(v); chunk := ceil(len / 1.0);
  for i in 1 .. 1 loop
    update public.site_files set content = substr(v, pos, case when i = 1 then len else chunk end), updated_at = now() where path = 'c/index.html' and part = i;
    if not found then raise exception 'site_files part % of c/index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'c/index.html';
  if v_md5 <> '3e33abf153990edbb2f53abbea7bb0e1' then raise exception 'post-check failed for c/index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'c/index.html', 'wave370 release', 'a4a35d5a802be60c690736a2d1f707bf', '3e33abf153990edbb2f53abbea7bb0e1', 'Claude (for Steel, 07/12/26)');
end $rel$;
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wi370_0$      + '<div class="w368r"><div class="w368n"><b>Volunteer survey</b><span>Every other volunteer, on their own page an hour after the serving starts</span></div></div>'$wi370_0$,
          $wi370_1$      + '<div class="w368r"><div class="w368n"><b>Volunteer survey</b><span>Every other volunteer, on their own page an hour after the serving starts, or from the one link below: post it in the serving\u2019s WhatsApp group and each person taps their name</span></div><div class="w368a">' + (L && L.survey ? '<button type="button" class="w368b gold" data-w368copy="' + E(L.survey) + '">Copy the survey link for everyone</button>' : '') + '</div></div>'$wi370_1$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '75a15cee11bbb1e9034c09a01ca44586' then raise notice 'index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '67fb2b58b94737f6d6431f807c533872' then raise exception 'Nothing was changed: the live index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '75a15cee11bbb1e9034c09a01ca44586' or octet_length(v) <> 9536763 then raise exception 'Nothing was changed: the edited index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in index.html.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % of index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '75a15cee11bbb1e9034c09a01ca44586' then raise exception 'post-check failed for index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave370 release', '67fb2b58b94737f6d6431f807c533872', '75a15cee11bbb1e9034c09a01ca44586', 'Claude (for Steel, 07/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;
