-- wave441 part 2: the 13 jobs of a serving (What's next), and Wayfinder's help beside buttons. Additive; sends nothing.
create table if not exists public.volunteer_jobs (
  key text primary key, sort int not null, phase text not null check (phase in ('before','day','after')), title text not null, why text,
  days int not null, owner text not null, owner_email text, auto boolean not null default false, tab text, sop_ids text[] not null default '{}', active boolean not null default true, updated_at timestamptz not null default now(), updated_by text);
comment on table public.volunteer_jobs is 'wave441: the jobs every Montreal serving has (they replace the 61 SOP ticks). days counts from the serving date (negative is before). auto: the Hub sees it done (wa441_job_signal). sop_ids: the SOP steps that say how.';
create table if not exists public.volunteer_event_jobs (
  event_id bigint not null references public.volunteer_events(id) on delete cascade, job_key text not null references public.volunteer_jobs(key) on delete cascade,
  owner text, due_date date, done boolean, done_at timestamptz, done_by text, note text, updated_at timestamptz not null default now(), updated_by text, primary key (event_id, job_key));
comment on table public.volunteer_event_jobs is 'wave441: what people changed or ticked on one serving''s jobs. done null: the Hub''s own signal decides.';
create table if not exists public.wayfinder_help (
  key text primary key, app text not null, title text not null, does text not null, learned text, source text, ask text, href text, href_label text, live text, sel text, active boolean not null default true, sort int not null default 100, updated_at timestamptz not null default now(), updated_by text);
comment on table public.wayfinder_help is 'wave441: what Wayfinder says next to a button: what it does, what we learned (with its source), a live fact (wa441_help_live) and where to read more. The page decides which button a key belongs to.';
alter table public.volunteer_jobs enable row level security; alter table public.volunteer_event_jobs enable row level security; alter table public.wayfinder_help enable row level security;
revoke all on public.volunteer_jobs, public.volunteer_event_jobs, public.wayfinder_help from anon, authenticated;
grant select on public.volunteer_jobs, public.volunteer_event_jobs, public.wayfinder_help to authenticated;
grant all on public.volunteer_jobs, public.volunteer_event_jobs, public.wayfinder_help to service_role;
drop policy if exists volunteer_jobs_read on public.volunteer_jobs; create policy volunteer_jobs_read on public.volunteer_jobs for select to authenticated using ((select public.is_wa_staff()));
drop policy if exists volunteer_event_jobs_read on public.volunteer_event_jobs; create policy volunteer_event_jobs_read on public.volunteer_event_jobs for select to authenticated using ((select public.is_wa_staff()));
drop policy if exists wayfinder_help_read on public.wayfinder_help; create policy wayfinder_help_read on public.wayfinder_help for select to authenticated using ((select public.is_wa_staff()));

insert into public.volunteer_jobs (key, sort, phase, title, why, days, owner, owner_email, auto, tab, sop_ids) values
('fill', 10, 'before', 'Fill every role', 'Place cooks and drivers first. The servers follow from them.', -14, 'Ahmed', 'ahmedfakhir@welfareavenue.com', true, 'team', '{86e055xwa,86e056mr1,86e04vjah,86e04vjbw,86e04vjbq,86e04vj8k,86e04vjbz}'),
('guides', 20, 'before', 'Send the cooks their guide', 'Recipe, portions and pick-up time in one message.', -7, 'Mary', 'marydilusha.celestine@welfareavenue.com', true, 'messages', '{86e04vjb5,86e04vjam}'),
('storage', 30, 'before', 'Check the storage unit', 'Enough cups, utensils, foil and gloves, nothing expired.', -4, 'Suro Fieremans-Li', 'suro.fieremans-li@welfareavenue.com', false, null, '{86e04vjea,86e04vjet,86e04vjeq}'),
('confirm', 40, 'before', 'Get everyone to confirm', 'By Thursday, so the itineraries can go out.', -3, 'Ahmed', 'ahmedfakhir@welfareavenue.com', true, 'messages', '{86e04vjax,86e04vjaq,86e04vjbt,86e04vjbb}'),
('brief', 50, 'before', 'Brief the team leader and the drivers', 'A short call: the storage unit, the pick-ups, where to park.', -3, 'Ahmed', 'ahmedfakhir@welfareavenue.com', false, 'team', '{86e04vjb4,86e04vjb0}'),
('food', 60, 'before', 'Order the ingredients', 'One list, checked against the budget, delivered the day before.', -3, 'Mary', 'marydilusha.celestine@welfareavenue.com', false, 'plan', '{86e04vjan}'),
('group', 70, 'before', 'Make the WhatsApp group', 'Paste its link on the serving and it goes out with the itineraries.', -3, 'Ibrahim Saoud', 'ibrahim.saoud@welfareavenue.com', true, 'day', '{86e04vjr8}'),
('itineraries', 80, 'before', 'Send the itineraries', 'Check the route first, then send.', -2, 'Ibrahim Saoud', 'ibrahim.saoud@welfareavenue.com', true, 'day', '{86e04vjp1,86e04vjrc,86e04vjrd}'),
('phone', 90, 'day', 'Someone is on the WA phone', 'Volunteers call it when they are lost or late.', 0, 'Ahmed', 'ahmedfakhir@welfareavenue.com', false, null, '{86e04vjru}'),
('thanks', 100, 'after', 'Thank everyone and send the survey', 'The same evening, with a photo and the next date.', 0, 'Ahmed', 'ahmedfakhir@welfareavenue.com', true, 'messages', '{86e04vjxe,86e04vjrh}'),
('meals', 110, 'after', 'Record the meals served', 'The number we report to partners and funders.', 1, 'Ola', 'ola.kuti@welfareavenue.com', true, 'wrap', '{86e04vjxd,86e04vjwu,86e04vjrf}'),
('photos', 120, 'after', 'Get the photos to marketing', 'From the photographer, while it is fresh.', 2, 'Ian', 'ian.odhiambo@welfareavenue.com', true, 'wrap', '{86e04vk24,86e04vk2e}'),
('driver', 130, 'after', 'Pay the driver back', 'Gas and parking, with the receipt.', 3, 'Ahmed', 'ahmedfakhir@welfareavenue.com', false, 'wrap', '{86e04vjxj}')
on conflict (key) do nothing;

create or replace function public.wa441_job_signal(p_event bigint, p_key text) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare n int; m int; v record;
begin
  case p_key
    when 'fill' then
      select count(*) filter (where have < need), coalesce(sum(greatest(need - have, 0)), 0) into n, m from (
        select g.role, coalesce((e.spot_counts->>g.role)::int, g.target, 0) need,
               (select count(*) from public.event_roster r where r.event_id = e.id and (case when lower(r.role) = 'community_talker' then 'community_debrief' else lower(r.role) end) = g.role
                  and lower(coalesce(r.status,'')) not in ('unavailable','cancelled') and coalesce(r.confirm_status,'') <> 'declined' and not public.wa342_to_place(r)) have
          from public.volunteer_events e cross join public.volunteer_role_guides g where e.id = p_event) q where need > 0;
      return jsonb_build_object('done', n = 0, 'left', m, 'say', case when n > 0 then m || case when m = 1 then ' spot' else ' spots' end || ' open' end);
    when 'confirm' then
      select count(*), count(*) filter (where lower(coalesce(r.status,'')) = 'confirmed' or r.confirm_status = 'confirmed') into n, m from public.event_roster r
       where r.event_id = p_event and lower(coalesce(r.status,'')) not in ('unavailable','cancelled') and coalesce(r.confirm_status,'') <> 'declined' and not public.wa342_to_place(r);
      return jsonb_build_object('done', n > 0 and m = n, 'left', n - m, 'say', case when n = 0 then 'Nobody placed yet' when m < n then m || ' of ' || n || ' confirmed' end);
    when 'guides' then
      select count(*), count(*) filter (where coalesce(r.detail,'{}'::jsonb) ? 'confirm_emailed_at' or exists (select 1 from public.quo_messages q where q.roster_id = r.id and q.direction = 'out' and q.kind in ('confirm','signup') and q.status = 'sent')) into n, m
        from public.event_roster r where r.event_id = p_event and lower(r.role) = 'cook' and lower(coalesce(r.status,'')) not in ('unavailable','cancelled') and coalesce(r.confirm_status,'') <> 'declined' and not public.wa342_to_place(r);
      return jsonb_build_object('done', n > 0 and m = n, 'left', n - m, 'say', case when n = 0 then 'No cook placed yet' when m < n then m || ' of ' || n || ' cooks have it' end);
    when 'group' then return jsonb_build_object('done', exists (select 1 from public.volunteer_events e where e.id = p_event and nullif(btrim(coalesce(e.whatsapp_url,'')),'') is not null));
    when 'itineraries' then
      select count(*), count(*) filter (where exists (select 1 from public.volunteer_itinerary_sends s where s.roster_id = r.id and s.status in ('scheduled','queued','sent')) or exists (select 1 from public.quo_messages q where q.roster_id = r.id and q.direction = 'out' and q.kind = 'itinerary' and q.status in ('queued','sent'))) into n, m
        from public.event_roster r where r.event_id = p_event and lower(coalesce(r.status,'')) = 'confirmed' and exists (select 1 from public.volunteer_role_guides g where g.role = lower(r.role) and g.itinerary is not null);
      return jsonb_build_object('done', n > 0 and m = n, 'left', n - m, 'say', case when n = 0 then 'Nobody confirmed yet' when m < n then m || ' of ' || n || ' sent' end);
    when 'thanks' then
      select count(*), count(*) filter (where exists (select 1 from public.quo_messages q where q.roster_id = r.id and q.direction = 'out' and q.kind = 'survey' and q.status in ('queued','sent'))) into n, m from public.event_roster r where r.event_id = p_event and lower(coalesce(r.status,'')) = 'confirmed';
      return jsonb_build_object('done', m > 0 and m * 2 >= n, 'left', n - m, 'say', case when m * 2 < n or m = 0 then m || ' of ' || n || ' thanked' end);
    when 'meals' then
      return jsonb_build_object('done', exists (select 1 from public.pb_tally t where t.event_id = p_event) or exists (select 1 from public.pb_count_asks a where a.event_id = p_event and a.meals is not null));
    when 'photos' then return jsonb_build_object('done', exists (select 1 from public.volunteer_events e where e.id = p_event and (e.photos_in_at is not null or nullif(e.photos_album_url,'') is not null)));
    else return jsonb_build_object('done', false);
  end case;
end $f$;

create or replace function public.wa441_jobs(p_event bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare e record; v_today date := (now() at time zone 'America/Toronto')::date; v jsonb; x jsonb;
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  select id, event_date, status, location into e from public.volunteer_events where id = p_event; if not found then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object('key', q.key, 'phase', q.phase, 'title', q.title, 'why', q.why, 'due', q.due, 'owner', q.owner, 'auto', q.auto, 'tab', q.tab, 'sop', to_jsonb(q.sop_ids),
      'done', coalesce(q.sdone, (q.sig->>'done')::boolean, false) or (q.auto and coalesce((q.sig->>'done')::boolean, false)), 'by', case when q.sdone then q.done_by end, 'at', q.done_at, 'say', q.sig->>'say', 'left', q.sig->'left', 'note', q.note,
      'closed', e.event_date < v_today and q.phase <> 'after', 'late', q.due < v_today) order by q.sort), '[]'::jsonb) into v
   from (select j.*, coalesce(s.owner, case when j.key = 'storage' then st.owner end, j.owner) as o2, s.done sdone, s.done_by, s.done_at, s.note, coalesce(s.due_date, e.event_date + j.days) due,
                case when j.auto then public.wa441_job_signal(p_event, j.key) when j.key = 'storage' and st.id is not null then jsonb_build_object('done', st.done) end sig
           from public.volunteer_jobs j left join public.volunteer_event_jobs s on s.event_id = p_event and s.job_key = j.key
           left join lateral (select x.id, x.owner, x.done from public.sop_event_extras x where x.event_id = p_event and x.title ilike 'storage unit check%' order by x.id limit 1) st on true where j.active) q0
   cross join lateral (select q0.key, q0.sort, q0.phase, q0.title, q0.why, q0.due, q0.o2 as owner, q0.auto, q0.tab, q0.sop_ids, q0.sdone, q0.done_by, q0.done_at, q0.sig, q0.note) q;
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'detail', t.detail, 'owner', t.owner, 'due', t.due_date, 'done', t.done, 'source', t.source) order by t.done, t.due_date nulls last, t.id), '[]'::jsonb) into x
    from public.sop_event_extras t where t.event_id = p_event and t.title not ilike 'storage unit check%';
  return jsonb_build_object('jobs', v, 'extras', x, 'past', e.event_date < v_today, 'date', e.event_date, 'status', e.status);
end $f$;

create or replace function public.wa441_job_set(p_event bigint, p_key text, p_patch jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v_who text := coalesce((select t.name from public.team_members t where lower(t.email) = lower(coalesce(auth.jwt()->>'email','')) limit 1), auth.jwt()->>'email', 'staff'); v_done boolean;
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  if not exists (select 1 from public.volunteer_jobs where key = p_key) or not exists (select 1 from public.volunteer_events where id = p_event) then raise exception 'No such job.'; end if;
  if p_patch ? 'owner' and length(btrim(coalesce(p_patch->>'owner',''))) < 2 then raise exception 'Every job needs an owner.'; end if;
  if p_patch ? 'done' then v_done := (p_patch->>'done')::boolean; end if;
  insert into public.volunteer_event_jobs as j (event_id, job_key, owner, due_date, done, done_at, done_by, note, updated_by)
  values (p_event, p_key, left(btrim(p_patch->>'owner'), 80), (p_patch->>'due')::date, v_done, case when v_done then now() end, case when v_done then v_who end, left(p_patch->>'note', 300), v_who)
  on conflict (event_id, job_key) do update set
    owner = case when p_patch ? 'owner' then excluded.owner else j.owner end, due_date = case when p_patch ? 'due' then excluded.due_date else j.due_date end,
    done = case when p_patch ? 'done' then excluded.done else j.done end, done_at = case when p_patch ? 'done' then excluded.done_at else j.done_at end, done_by = case when p_patch ? 'done' then excluded.done_by else j.done_by end,
    note = case when p_patch ? 'note' then excluded.note else j.note end, updated_at = now(), updated_by = v_who;
  if p_key = 'storage' and p_patch ? 'done' then update public.sop_event_extras set done = v_done where event_id = p_event and title ilike 'storage unit check%'; end if;
  insert into public.change_log (entity_type, entity_id, field, new_value, changed_by) values ('volunteer_event', p_event::text, 'job: ' || p_key, left(p_patch::text, 200), v_who);
  return public.wa441_jobs(p_event);
end $f$;

create or replace function public.wa441_help_live(p_key text, p_event bigint default null) returns text language plpgsql stable security definer set search_path to '' as $f$
declare n int; m int; d int; j jsonb;
begin
  if not coalesce(public.is_wa_staff(), false) then return null; end if;
  case p_key
    when 'fill','confirm','itineraries','guides','thanks' then if p_event is null then return null; end if; j := public.wa441_job_signal(p_event, p_key); return case when (j->>'done')::boolean then 'All done for this event.' else (j->>'say') || '.' end;
    when 'to_place' then select count(*) into n from public.event_roster r where r.event_id = p_event and public.wa342_to_place(r); return case when n > 0 then n || case when n = 1 then ' person is' else ' people are' end || ' waiting to be placed on this event.' end;
    when 'community' then select count(*) into n from public.volunteer_profiles p; select count(*) into m from public.volunteer_community; return m || ' of ' || n || ' volunteers are invited or in.';
    when 'applicants' then select count(*), max(current_date - a.applied_at::date), count(*) filter (where a.applied_at < now() - interval '14 days') into n, d, m from public.volunteer_applications a where a.status in ('received','contacted'); return n || ' waiting, ' || m || ' of them for more than two weeks.';
    when 'quiet' then select count(*) into n from (select r.person_id from public.event_roster r join public.volunteer_events e on e.id = r.event_id where lower(coalesce(r.status,'')) = 'confirmed' and e.status <> 'cancelled' and e.event_date < current_date and r.person_id is not null group by 1 having max(e.event_date) < current_date - 182) q; return n || ' people served before and have not been back in 6 months.';
    when 'tasks_late' then select count(*) into n from public.dept_tasks t where not coalesce(t.done,false) and t.due_date < current_date and t.banked_at is null and not coalesce(t.confidential,false) and not coalesce(t.board_only,false) and coalesce(t.visibility,'') in ('','everyone','team'); return n || ' open tasks across the Hub are past their date.';
    when 'spend' then select count(*), count(*) filter (where s > b) into n, m from (select e.budget b, -sum(t.amount) s from public.volunteer_events e join public.finance_transactions t on t.event_id = e.id and t.duplicate_of is null where e.budget is not null group by e.id) q; return case when n > 0 then m || ' of ' || n || ' events with a budget went over it.' end;
    else return null;
  end case;
end $f$;

create or replace function public.wa441_help_save(p_key text, p_title text, p_does text, p_learned text, p_source text, p_active boolean) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not coalesce(public.is_wa_leader(), false) then raise exception 'Only leads and admins change Wayfinder''s help.'; end if;
  if length(btrim(coalesce(p_title,''))) < 3 or length(p_title) > 80 or length(btrim(coalesce(p_does,''))) < 3 or length(p_does) > 300 or length(coalesce(p_learned,'')) > 300 then raise exception 'Keep the title under 80 characters and the rest under 300.'; end if;
  update public.wayfinder_help set title = btrim(p_title), does = btrim(p_does), learned = nullif(btrim(coalesce(p_learned,'')),''), source = nullif(btrim(coalesce(p_source,'')),''), active = coalesce(p_active, active), updated_at = now(), updated_by = coalesce(auth.jwt()->>'email','staff') where key = p_key;
  if not found then raise exception 'No such tip.'; end if;
end $f$;

revoke execute on function public.wa441_job_signal(bigint,text), public.wa441_jobs(bigint), public.wa441_job_set(bigint,text,jsonb), public.wa441_help_live(text,bigint), public.wa441_help_save(text,text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.wa441_jobs(bigint), public.wa441_job_set(bigint,text,jsonb), public.wa441_help_live(text,bigint), public.wa441_help_save(text,text,text,text,text,boolean) to authenticated, service_role;
grant execute on function public.wa441_job_signal(bigint,text) to service_role;

-- Ahmed is away 31 Dec to 17 Jan and Adelina covers (recorded on the 24 Jan serving): his jobs due then are hers
insert into public.volunteer_event_jobs (event_id, job_key, owner, updated_by)
select e.id, j.key, 'Adelina Yordanova', 'Claude for Steel (19/12/26): Ahmed is away 31 Dec to 17 Jan' from public.volunteer_events e cross join public.volunteer_jobs j
 where e.location = 'Montreal' and e.kind = 'service' and e.status <> 'cancelled' and j.owner = 'Ahmed' and e.event_date + j.days between date '2026-12-31' and date '2027-01-17'
on conflict do nothing;

create or replace function public.wa441_welcome_add(p_people bigint[], p_dry boolean default true) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a record; p record; n int := 0; v_had int := 0; v_no int := 0; v_who text := coalesce(auth.jwt()->>'email','staff');
begin
  if not coalesce(public.wa256_can_text(), false) then raise exception 'Only leaders, HR and admins can add people to a series.'; end if;
  if p_people is null or cardinality(p_people) not between 1 and 200 then raise exception 'Between 1 and 200 people at a time.'; end if;
  select * into a from public.crm_automations where id = coalesce((select value::bigint from public.app_config where key = 'wayfinder_welcome_automation'), 11) and status = 'on' and paused_at is null;
  if not found then raise exception 'The welcome series is off. Turn it on in CRM, Automations.'; end if;
  for p in select vp.id, vp.contact_id from public.volunteer_people vp where vp.id = any(p_people) loop
    if p.contact_id is null or not coalesce(public.wa340_email_ok(p.id, null, null), false) then v_no := v_no + 1; continue; end if;
    if exists (select 1 from public.crm_automation_runs r join public.crm_automations x on x.id = r.automation_id where r.contact_id = p.contact_id and not r.is_test and (x.id = a.id or x.trigger = a.trigger)) then v_had := v_had + 1; continue; end if;
    if not p_dry then perform public.crm_automation_enroll(a.id, p.contact_id, 'once', jsonb_build_object('why', 'Added from an event by ' || v_who), false, v_who); end if;
    n := n + 1;
  end loop;
  if not p_dry then insert into public.change_log (entity_type, entity_id, field, new_value, changed_by) values ('crm_automation', a.id::text, 'added by hand', n || ' volunteers', v_who); end if;
  return jsonb_build_object('added', n, 'already', v_had, 'no_contact', v_no, 'series', a.name, 'sends', (select count(*) from jsonb_array_elements(a.steps) s where s->>'type' = 'send'), 'days', (select coalesce(sum((s->>'days')::int), 0) from jsonb_array_elements(a.steps) s where s->>'type' like 'wait%'));
end $f$;
revoke execute on function public.wa441_welcome_add(bigint[],boolean) from public, anon, authenticated;
grant execute on function public.wa441_welcome_add(bigint[],boolean) to authenticated, service_role;
insert into public.app_config (key, value) values ('wayfinder_welcome_automation', '11') on conflict (key) do nothing;

insert into public.wayfinder_help (key, app, title, does, learned, source, ask, href, href_label, live, sort) values
('place','volunteer','Place someone in a role','Holds the spot for them. Nobody is messaged until you ask them to confirm.','Place cooks first: every cook opens 2 more server spots.','Staffing rule, 14 Nov 2026','Who should I place first on this event?',null,null,'to_place',10),
('offer','volunteer','Offer another date','Moves them to a date with room, or tells them not this time, with a message you see first.','People who hear back stay with us. People who hear nothing don''t.','Operations meeting, 17 Dec 2026','Which upcoming events still need people?',null,null,'to_place',20),
('assign','volunteer','Place on a date','Shows the next dates and the open spots in each role.','Ask regulars in person first. They say yes more often than a group message.','CRM direction, 12 Dec 2026','Which upcoming events still need people?',null,null,null,30),
('invite','volunteer','Invite to the WhatsApp community','Emails them the link, with the words shown first, and keeps track of who was invited.','The Hub can''t read WhatsApp, so mark people as in when you see them join.','Operations meeting, 17 Dec 2026',null,null,null,'community',40),
('bulk-mail','volunteer','Email several people','One message, each with their own first name. Review it before it goes.',null,null,'Help me write a message to volunteers who have gone quiet',null,null,'quiet',50),
('confirm-round','volunteer','Ask everyone to confirm','Sends each person their own link. One tap says yes or no.','Confirm by Thursday, so the itineraries can go out.','Montreal SOP',null,null,null,'confirm',60),
('thanks-round','volunteer','Thank everyone','Sends the thank-you with the survey.','Send it the same evening, with a photo and the next date.','Steel, 7 Dec 2026',null,null,null,'thanks',70),
('route-edit','volunteer','Edit the route','Add a stop, move a time or leave a note for the driver. Everyone''s page follows as soon as you save.',null,null,null,'#training/t/173','Take the training',null,80),
('route-run','volunteer','Work out the route again','Uses the current addresses and drivers. It replaces a route edited by hand.',null,null,null,null,null,null,90),
('itinerary-send','volunteer','Send the itinerary','Shows the words first, then sends to one person, one role or everyone who confirmed.','In November they went out before the stops were settled. Check the route first.','Operations meeting, 12 Nov 2026',null,'#training/t/173','Take the training','itineraries',100),
('budget','volunteer','Set a budget','Finance and Program Builder read the same number.','Chafing fuel adds about $10 a serving in winter.','Community kitchen debrief, 7 Dec 2026','What did our last servings cost?',null,null,'spend',110),
('tab-todo','volunteer','What''s next','The jobs this event needs, the next five first. Open one to see how it is done.',null,null,null,null,null,'fill',120)
on conflict (key) do nothing;
