-- wave441 (19/12/26): the Volunteer Manager on one design. Additive only; nothing here sends a message.
create table if not exists public.volunteer_community (
  person_id bigint primary key references public.volunteer_profiles(id) on delete cascade,
  state text not null check (state in ('invited','joined')),
  invited_at timestamptz, invited_by text, joined_at timestamptz, joined_by text,
  updated_at timestamptz not null default now());
comment on table public.volunteer_community is 'wave441: who was invited to, or is in, the volunteers'' WhatsApp community. Written by wa441_community_set (staff); read by staff.';
create table if not exists public.volunteer_tips (
  id bigint generated always as identity primary key,
  key text not null unique, city text check (city in ('montreal','toronto')), place text not null, rule text not null default 'always',
  title text not null, body text not null, source text, active boolean not null default true, sort int not null default 100,
  updated_at timestamptz not null default now(), updated_by text);
comment on table public.volunteer_tips is 'wave441: Wayfinder''s tips in the Volunteer Manager, each from a meeting, a debrief or a survey (source). place and rule decide when one shows. Leaders edit through wa441_tip_save.';
create table if not exists public.volunteer_tip_hides (
  email text not null, tip_key text not null, scope text not null default '', hidden_at timestamptz not null default now(), primary key (email, tip_key, scope));
comment on table public.volunteer_tip_hides is 'wave441: tips a person closed, per event (scope). Own rows only, through wa441_tip_hide.';
alter table public.volunteer_community enable row level security;
alter table public.volunteer_tips enable row level security;
alter table public.volunteer_tip_hides enable row level security;
revoke all on public.volunteer_community, public.volunteer_tips, public.volunteer_tip_hides from anon, authenticated;
grant select on public.volunteer_community, public.volunteer_tips, public.volunteer_tip_hides to authenticated;
grant all on public.volunteer_community, public.volunteer_tips, public.volunteer_tip_hides to service_role;
drop policy if exists volunteer_community_read on public.volunteer_community;
create policy volunteer_community_read on public.volunteer_community for select to authenticated using (public.is_wa_staff());
drop policy if exists volunteer_tips_read on public.volunteer_tips;
create policy volunteer_tips_read on public.volunteer_tips for select to authenticated using (public.is_wa_staff());
drop policy if exists volunteer_tip_hides_own on public.volunteer_tip_hides;
create policy volunteer_tip_hides_own on public.volunteer_tip_hides for select to authenticated using (email = lower(coalesce(auth.jwt()->>'email','')));

alter table public.volunteer_event_runs add column if not exists manual jsonb, add column if not exists manual_hash text, add column if not exists manual_at timestamptz, add column if not exists manual_by text;
comment on column public.volunteer_event_runs.manual is 'wave441: the route as a person edited it (same shape as plan). When set, the Hub page and every itinerary read it instead of plan.';

create or replace function public.wa441_community_set(p_people bigint[], p_state text) returns int language plpgsql security definer set search_path to '' as $f$
declare n int; v_who text := coalesce(auth.jwt()->>'email','staff');
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  if p_people is null or cardinality(p_people) = 0 then return 0; end if;
  if cardinality(p_people) > 500 then raise exception 'At most 500 people at a time.'; end if;
  if coalesce(p_state,'') not in ('invited','joined','none') then raise exception 'Invited, joined or none.'; end if;
  if p_state = 'none' then
    delete from public.volunteer_community c where c.person_id = any(p_people); get diagnostics n = row_count;
  else
    insert into public.volunteer_community as c (person_id, state, invited_at, invited_by, joined_at, joined_by)
    select p.id, p_state, case when p_state='invited' then now() end, case when p_state='invited' then v_who end, case when p_state='joined' then now() end, case when p_state='joined' then v_who end
      from public.volunteer_profiles p where p.id = any(p_people)
    on conflict (person_id) do update set
      state = case when c.state = 'joined' and excluded.state = 'invited' then 'joined' else excluded.state end,
      invited_at = coalesce(excluded.invited_at, c.invited_at), invited_by = coalesce(excluded.invited_by, c.invited_by),
      joined_at = coalesce(excluded.joined_at, c.joined_at), joined_by = coalesce(excluded.joined_by, c.joined_by), updated_at = now();
    get diagnostics n = row_count;
  end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by) values ('volunteer_community', case when cardinality(p_people)=1 then p_people[1]::text else 'bulk' end, 'state', null, p_state || ': ' || n || ' people', v_who);
  return n;
end $f$;

create or replace function public.wa441_tip_hide(p_key text, p_scope text default '') returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  insert into public.volunteer_tip_hides (email, tip_key, scope) values (lower(coalesce(auth.jwt()->>'email','')), left(p_key,80), left(coalesce(p_scope,''),40)) on conflict do nothing;
end $f$;

create or replace function public.wa441_tip_save(p_id bigint, p_title text, p_body text, p_active boolean) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not coalesce(public.is_wa_leader(), false) then raise exception 'Only leads and admins change the tips.'; end if;
  if length(btrim(coalesce(p_title,''))) < 3 or length(p_title) > 120 then raise exception 'A title of 3 to 120 characters.'; end if;
  if length(btrim(coalesce(p_body,''))) < 3 or length(p_body) > 400 then raise exception 'A tip of 3 to 400 characters.'; end if;
  update public.volunteer_tips set title = btrim(p_title), body = btrim(p_body), active = coalesce(p_active, active), updated_at = now(), updated_by = coalesce(auth.jwt()->>'email','staff') where id = p_id;
end $f$;

create or replace function public.wa441_event_money(p_event bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare e record; v_fin boolean := coalesce(public.wa_page_ok('finance'), public.is_wa_admin(), false); v_spent numeric; v_n int; v_meals int;
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  select id, code, event_date, location, format, budget, planned_meals into e from public.volunteer_events where id = p_event;
  if not found then return null; end if;
  select round(coalesce(-sum(t.amount),0),2), count(*) into v_spent, v_n from public.finance_transactions t where t.event_id = p_event and t.duplicate_of is null;
  v_meals := public.wa393_event_meals(p_event);
  return jsonb_build_object('budget', e.budget, 'spent', v_spent, 'lines', v_n, 'meals', v_meals, 'planned_meals', e.planned_meals,
    'per_meal', case when coalesce(v_meals,0) > 0 and v_n > 0 then round(v_spent / v_meals, 2) end,
    'can_edit', coalesce(public.is_wa_leader(), false), 'can_finance', v_fin,
    'bank_to', (select max(txn_date) from public.finance_transactions),
    'usual', (select jsonb_build_object('n', count(*), 'avg', round(avg(s),2)) from (select -sum(t.amount) s from public.finance_transactions t join public.volunteer_events x on x.id = t.event_id
        where t.duplicate_of is null and x.location = e.location and x.id <> e.id and x.status <> 'cancelled' and x.event_date between e.event_date - 400 and e.event_date
          and coalesce(x.format,'') = coalesce(e.format,'') group by x.id having -sum(t.amount) > 0) q),
    'txns', case when v_fin then (select coalesce(jsonb_agg(jsonb_build_object('d', t.txn_date, 't', left(t.description, 80), 'a', -t.amount, 'how', t.event_match) order by t.txn_date), '[]'::jsonb) from public.finance_transactions t where t.event_id = p_event and t.duplicate_of is null) end);
end $f$;

create or replace function public.wa441_budget_set(p_event bigint, p_amount numeric) returns void language plpgsql security definer set search_path to '' as $f$
declare v_old numeric;
begin
  if not coalesce(public.is_wa_leader(), false) then raise exception 'Only leads and admins set a budget.'; end if;
  if p_amount is not null and (p_amount < 0 or p_amount > 100000) then raise exception 'An amount between $0 and $100,000.'; end if;
  select budget into v_old from public.volunteer_events where id = p_event for update; if not found then raise exception 'No such event.'; end if;
  update public.volunteer_events set budget = p_amount where id = p_event;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by) values ('volunteer_event', p_event::text, 'budget', v_old::text, p_amount::text, coalesce(auth.jwt()->>'email','staff'));
end $f$;

create or replace function public.wa441_run_manual(p_event bigint, p_plan jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v_who text := coalesce(auth.jwt()->>'email','staff'); x jsonb; s jsonb;
begin
  if not coalesce(public.is_wa_staff(), false) then raise exception 'Staff only.'; end if;
  if p_plan is not null then
    if jsonb_typeof(p_plan->'runs') is distinct from 'array' or length(p_plan::text) > 60000 then raise exception 'That route does not read as a route.'; end if;
    for x in select value from jsonb_array_elements(p_plan->'runs') loop
      if jsonb_typeof(x->'stops') is distinct from 'array' or jsonb_array_length(x->'stops') = 0 then raise exception 'Each driver needs at least one stop.'; end if;
      for s in select value from jsonb_array_elements(x->'stops') loop
        if coalesce(s->>'arrive','') !~ '^\d{2}:\d{2}$' then raise exception 'Each stop needs a time.'; end if;
        if length(btrim(coalesce(s->>'label',''))) = 0 then raise exception 'Each stop needs a name.'; end if;
      end loop;
    end loop;
  end if;
  update public.volunteer_event_runs set manual = p_plan, manual_at = case when p_plan is not null then now() end, manual_by = case when p_plan is not null then v_who end,
    manual_hash = case when p_plan is not null then public.wa191_run_inputs(p_event)->>'hash' end where event_id = p_event;
  if not found then raise exception 'Work out the route first, then edit it.'; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by) values ('volunteer_event', p_event::text, 'route', null, case when p_plan is null then 'back to the Hub''s route' else 'edited by hand' end, v_who);
  return public.wa191_run_get(p_event);
end $f$;

-- the two readers of the run: the hand-edited route wins
create or replace function public.wa191_run_get(p_event bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare v record; v_in jsonb;
begin
  if not public.is_wa_staff() then raise exception 'Staff only'; end if;
  select * into v from public.volunteer_event_runs where event_id = p_event;
  v_in := public.wa191_run_inputs(p_event);
  return jsonb_build_object('plan', coalesce(v.manual, v.plan), 'computed_at', v.computed_at, 'computed_by', v.computed_by,
    'stale', case when v.event_id is null then null when v.manual is not null then v.manual_hash is distinct from (v_in->>'hash') else v.inputs_hash <> (v_in->>'hash') end,
    'manual', v.manual is not null, 'manual_at', v.manual_at, 'manual_by', v.manual_by,
    'cooks', jsonb_array_length(coalesce(v_in->'cooks', '[]'::jsonb)),
    'no_address', (select count(*) from jsonb_array_elements(coalesce(v_in->'cooks', '[]'::jsonb)) c where nullif(trim(coalesce(c->>'address', '')), '') is null),
    'drivers', jsonb_array_length(coalesce(v_in->'drivers', '[]'::jsonb)), 'team_leaders', jsonb_array_length(coalesce(v_in->'team_leaders', '[]'::jsonb)));
end $f$;
create or replace function public.wa191_run_for(p_roster bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare r record; p jsonb; x jsonb;
begin
  select er.id, er.event_id, lower(er.role) as role into r from public.event_roster er where er.id = p_roster;
  if not found then return null; end if;
  select coalesce(manual, plan) into p from public.volunteer_event_runs where event_id = r.event_id;
  if p is null then return null; end if;
  if r.role = 'cook' then
    return case when (p->'cook_eta') ? r.id::text then jsonb_build_object('eta', p->'cook_eta'->>r.id::text) end;
  elsif r.role = 'driver' then
    select value into x from jsonb_array_elements(coalesce(p->'runs', '[]'::jsonb)) where value->'drivers' @> to_jsonb(r.id) limit 1;
  elsif r.role = 'team_leader' then
    select value into x from jsonb_array_elements(coalesce(p->'runs', '[]'::jsonb)) where coalesce((value->>'with_tl')::boolean, false) limit 1;
  else return null; end if;
  if x is null then return null; end if;
  return jsonb_build_object('start', x->>'start', 'at', x->>'at', 'end', x->>'end', 'run', x,
    'after', case when coalesce((x->>'with_storage')::boolean, false) then p->'after' end, 'order', p->>'order', 'computed_at', p->>'computed_at');
end $f$;

revoke execute on function public.wa441_community_set(bigint[],text), public.wa441_tip_hide(text,text), public.wa441_tip_save(bigint,text,text,boolean), public.wa441_event_money(bigint), public.wa441_budget_set(bigint,numeric), public.wa441_run_manual(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.wa441_community_set(bigint[],text), public.wa441_tip_hide(text,text), public.wa441_tip_save(bigint,text,text,boolean), public.wa441_event_money(bigint), public.wa441_budget_set(bigint,numeric), public.wa441_run_manual(bigint,jsonb) to authenticated, service_role;

insert into public.volunteer_tips (key, city, place, rule, title, body, source, sort) values
('overfull', null, 'team', 'overfull', 'More people than spots', 'Place who fits, then offer everyone else a later date and the WhatsApp community, so nobody who raised a hand hears nothing.', 'Operations meeting, 17 Dec 2026', 10),
('cooks-first', 'montreal', 'team', 'few_cooks', 'Place cooks first', 'Every cook opens 2 more server spots. Ask them to bring their dish and stay to serve it: it saves a pick-up too.', 'Staffing rule, 14 Nov 2026', 20),
('partner-servers', 'montreal', 'team', 'many_servers', 'Is a partner group bringing servers?', 'On 15 Nov two organizations brought their own servers and the team had to cut people who had signed up. Set the partner under Plan first.', 'Operations meeting, 12 Nov 2026', 30),
('new-driver', 'montreal', 'team', 'soon', 'Walk a new driver through the run', 'New drivers asked for guidance before their first run. A short call covers the storage unit, the order of the pick-ups and where to park.', 'Team leaders'' meeting, Aug 2026', 40),
('cook-amounts', 'montreal', 'messages', 'soon', 'Check the amounts with each cook', 'A cook told us the quantities were vague and the pick-up time was off. Confirm the recipe, the portions and the time in the same message.', 'Cook survey, 2026', 20),
('not-silent', null, 'messages', 'always', 'Write to the people you can''t place', 'A short reply with another date keeps them with us. The sign-up list on Team does it for several people at once.', 'Operations meeting, 17 Dec 2026', 60),
('winter-hot', 'montreal', 'plan', 'winter', 'Keep the food hot outside', 'Foil the containers as they leave the oven and put chafing fuel under the trays: about $1.50 a can, two for a large pot, around $10 a serving.', 'Community kitchen debrief, 7 Dec 2026', 10),
('kitchen-bag', null, 'plan', 'kitchen', 'Bring a basics bag to the kitchen', 'The kitchen ran out of rags on 29 Nov. Pack reusable towels, salt, oil, vinegar and a few spices in one sealed bag.', 'Community kitchen debrief, 7 Dec 2026', 20),
('kitchen-order', null, 'plan', 'kitchen', 'Have groceries delivered the day before', 'Same-day orders have come late more than once, and the cooks wait.', 'Community kitchen debrief, 7 Dec 2026', 30),
('season-fruit', null, 'plan', 'cold_season', 'Choose desserts by the season', 'November''s fruit salad (pineapple, strawberries, grapes) put groceries over budget. Apple crumble or applesauce costs far less in winter.', 'Community kitchen debrief, 7 Dec 2026', 40),
('utensils', 'montreal', 'plan', 'always', 'Pack more plates and utensils than you think', 'Two volunteers told us we ran short on 6 Sept. The storage check a few days before is the moment to look.', 'Volunteer survey, 6 Sep 2026', 70),
('itinerary-late', 'montreal', 'day', 'soon', 'Settle the cooks, then send the itineraries', 'In November they went out before the team had met and the stops were wrong. Check the addresses on the route first.', 'Operations meeting, 12 Nov 2026', 10),
('group-hello', 'montreal', 'day', 'soon', 'Say hello in the WhatsApp group', 'Make the group once the team is confirmed, then have the team leader introduce themselves with the meeting time.', 'Operations meeting, 26 Nov 2026', 20),
('rotate', 'montreal', 'day', 'always', 'Rotate servers every 30 minutes', 'It keeps everyone busy and lets new people try more than one station.', 'Team leaders'' meeting, Aug 2026', 30),
('early', 'montreal', 'day', 'always', 'Ask for 15 minutes early', 'Volunteers told us the start felt rushed when people arrived on the hour.', 'Volunteer survey, 6 Sep 2026', 40),
('talk-time', 'montreal', 'day', 'always', 'Give conversations time', 'Five minutes is too short for someone to open up. Put a community lead with no other job on it.', 'Program Development meeting, 7 Dec 2026', 50),
('thanks', null, 'wrap', 'always', 'Thank people the same evening', 'Send the thank-you with a photo and the survey, and mention the next date while the day is fresh.', 'Steel, 7 Dec 2026', 10),
('quiet', null, 'people', 'always', 'Check in with people who went quiet', 'The Quiet list is everyone who served before and has not come in 6 months. A personal message beats a group one.', 'CRM direction, 12 Dec 2026', 20),
('community', null, 'people', 'always', 'Everyone belongs in the WhatsApp community', 'People who hear about the next dates come back. Filter by Not invited yet, tick them, and invite them together.', 'Operations meeting, 17 Dec 2026', 10),
('two-weeks', null, 'applicants', 'always', 'Reply within two weeks', 'CABM asks for it. No spot right now? Offer a later date and the WhatsApp community.', 'CABM guideline; operations meeting, 17 Dec 2026', 10),
('ask-form', null, 'applicants', 'always', 'CABM and Je Bénévole: ask for our form', 'Ask to sign up sends them our form. Once they fill it in, they show up on the date they chose.', 'Operations meeting, 17 Dec 2026', 20),
('to-backup', 'toronto', 'team', 'always', 'Confirm one or two extra people', 'On 22 Aug people cancelled late and the crew still brought 40 meals to Eva''s. A backup makes that easier.', 'Toronto digest, 24 Aug 2026', 10),
('to-diet', 'toronto', 'plan', 'always', 'Ask for the headcount and dietary needs together', 'Put both on the organization''s card, so whoever buys the groceries sees them.', 'Toronto process, Nov 2026', 10),
('holiday', null, 'events', 'holiday', 'Plan January before the break', 'The team is off between 20 Dec and New Year. The prep meetings for 10 Jan are on 4 and 7 Jan.', 'Operations meeting, 17 Dec 2026', 10)
on conflict (key) do nothing;
insert into public.change_log (entity_type, entity_id, field, new_value, changed_by) values ('release','wave441','database','volunteer_community, volunteer_tips, the hand-edited route, event money','Claude for Steel (19/12/26)');
