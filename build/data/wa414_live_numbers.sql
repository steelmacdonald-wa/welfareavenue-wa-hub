-- wa414_live_numbers (18/12/26): any live number in the Hub on any goal.
-- Steel, 18/12/26: "I just want to be able to add any live number in the hub to any of these goals."
-- hub_live_numbers is the catalogue of every number the Hub can count; wa414_numbers() counts them; the
-- strategy_measure_* functions let a goal's owners and the admins put one on a goal, name it, give it this year's
-- target, make it the headline, reorder and take it off. Additive: wa353_measures() and goal_measures stay as they are.

-- 1. The catalogue -------------------------------------------------------------------------------------------------
create table if not exists public.hub_live_numbers (
  key text primary key check (key ~ '^[a-z0-9_]{2,40}$'),
  label text not null,
  unit text,
  grp text not null,
  source text not null,
  how text not null,
  period text not null default 'fy' check (period in ('fy', 'now', '6m', '90d', '30d', '4w')),
  calc text,
  calc_prev text,
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.hub_live_numbers is 'wave414: the catalogue of live numbers the Hub can count and show on a goal (Goals, Add a live number). Written by migrations only; read through wa414_numbers(), never straight from the API (no grants to anon or authenticated). To add a number: one row with its calc.';
comment on column public.hub_live_numbers.key is 'The number''s stable key; goal_measures.key and goal_milestones.measure_key point at it.';
comment on column public.hub_live_numbers.unit is '$ and % format the value; any other word is shown after it (meals, people).';
comment on column public.hub_live_numbers.grp is 'The group it sits under in the picker.';
comment on column public.hub_live_numbers.source is 'Where the Hub counts it from, in the words people see.';
comment on column public.hub_live_numbers.how is 'How it is counted, one plain sentence shown under the number.';
comment on column public.hub_live_numbers.period is 'What the number covers: fy (this fiscal year, from Oct 1), now, 6m, 90d, 30d or 4w.';
comment on column public.hub_live_numbers.calc is 'One scalar SELECT, every table schema-qualified. $1 is the first day of the fiscal year, $2 is today in Toronto. Null: wa353_measures() counts it. Run by wa414_numbers() as its owner, so only migrations may write it.';
comment on column public.hub_live_numbers.calc_prev is 'The same count for the period before, for the trend. Optional.';
alter table public.hub_live_numbers enable row level security;
revoke all on public.hub_live_numbers from public, anon, authenticated;
grant all on public.hub_live_numbers to service_role;

insert into public.hub_live_numbers (key, label, unit, grp, source, how, period, calc, calc_prev, sort) values
  ('meals_fy', 'Meals served this year', 'meals', 'Meals and servings', 'Servings, the Program Manager and the tally', 'Team leaders count meals after each serving; without a count the Hub uses the tally, then the plan.', 'fy', null, null, 10),
  ('servings_fy', 'Servings held this year', 'servings', 'Meals and servings', 'The Program Manager', 'Servings and meal events held this fiscal year, not counting cancelled ones.', 'fy', null, null, 20),
  ('montreal_servings_fy', 'Montreal servings this year', 'servings', 'Meals and servings', 'The Program Manager', 'Servings held in Montreal this fiscal year.', 'fy', 'select count(*) from public.volunteer_events e where e.kind in (''service'',''meal'') and coalesce(e.status,'''') <> ''cancelled'' and e.event_date between $1 and $2 and public.wa298_city(e.location) = ''Montreal''', null, 30),
  ('toronto_servings_fy', 'Toronto servings this year', 'servings', 'Meals and servings', 'The Program Manager', 'Servings held in Toronto this fiscal year.', 'fy', null, null, 40),
  ('servings_cancelled_fy', 'Servings cancelled this year', 'servings', 'Meals and servings', 'The Program Manager', 'Servings marked cancelled this fiscal year.', 'fy', 'select count(*) from public.volunteer_events e where e.kind in (''service'',''meal'') and e.status = ''cancelled'' and e.event_date between $1 and ($1 + interval ''1 year'' - interval ''1 day'')::date', null, 50),
  ('servings_ahead', 'Servings planned ahead', 'servings', 'Meals and servings', 'The Program Manager', 'Servings on the calendar after today.', 'now', 'select count(*) from public.volunteer_events e where e.kind in (''service'',''meal'') and coalesce(e.status,'''') <> ''cancelled'' and e.event_date > $2', null, 60),
  ('meals_counted_pct', 'Servings with a meal count', '%', 'Meals and servings', 'Team leader surveys and the tally', 'The share of this year’s servings where a team leader logged the meals or the tally was used.', 'fy', 'select case when count(*) = 0 then null else round(100.0 * count(*) filter (where exists (select 1 from public.volunteer_survey_responses s where s.event_id = e.id and s.role = ''team_leader'' and jsonb_typeof(s.answers->''meals'') = ''number'') or exists (select 1 from public.pb_tally x where x.event_id = e.id)) / count(*)) end from public.volunteer_events e where e.kind in (''service'',''meal'') and coalesce(e.status,'''') <> ''cancelled'' and e.event_date between $1 and $2', null, 70),
  ('people_served_fy', 'People counted on the tally', 'people', 'Meals and servings', 'The tally at servings', 'People counted on the tally at servings this fiscal year.', 'fy', null, null, 80),
  ('conversations_fy', 'Real conversations with people we serve', 'conversations', 'Meals and servings', 'Community lead debriefs', 'Conversations community leads report in their debriefs this fiscal year.', 'fy', null, null, 90),
  ('clothing_fy', 'Clothing items given', 'items', 'Meals and servings', 'Community lead debriefs', 'Clothing items given out, from the before and after counts in the debriefs.', 'fy', null, null, 100),
  ('feedback_fy', 'Survey answers this year', 'answers', 'Meals and servings', 'Program Builder surveys', 'Survey answers from volunteers, team leaders and community leads this fiscal year.', 'fy', null, null, 110),
  ('vol_unique_fy', 'Volunteers this year', 'people', 'Volunteers and team', 'The Program Manager', 'Different people confirmed at an event this fiscal year.', 'fy', null, null, 120),
  ('vol_returning_6m', 'Returning volunteers (6 months)', 'people', 'Volunteers and team', 'The Program Manager', 'People who served at two or more events in the last 6 months.', '6m', null, null, 130),
  ('vol_return_rate', 'Last year’s volunteers who came back', '%', 'Volunteers and team', 'The Program Manager', 'Of the people confirmed at an event last fiscal year, the share confirmed at one this year.', 'fy', 'with s as (select er.person_id, e.event_date from public.event_roster er join public.volunteer_events e on e.id = er.event_id where er.person_id is not null and lower(coalesce(er.status,'''')) = ''confirmed'' and coalesce(e.status,'''') <> ''cancelled'' and e.event_date <= $2) , last as (select distinct person_id from s where event_date >= ($1 - interval ''1 year'')::date and event_date < $1), back as (select distinct person_id from s where event_date >= $1) select case when (select count(*) from last) = 0 then null else round(100.0 * (select count(*) from last l where exists (select 1 from back b where b.person_id = l.person_id)) / (select count(*) from last)) end', null, 140),
  ('vol_first_fy', 'First-time volunteers this year', 'people', 'Volunteers and team', 'The Program Manager', 'People whose first confirmed event was this fiscal year.', 'fy', 'with s as (select er.person_id, e.event_date from public.event_roster er join public.volunteer_events e on e.id = er.event_id where er.person_id is not null and lower(coalesce(er.status,'''')) = ''confirmed'' and coalesce(e.status,'''') <> ''cancelled'' and e.event_date <= $2) select count(*) from (select person_id from s group by person_id having min(event_date) >= $1) a', null, 150),
  ('vol_signups_fy', 'Volunteer sign-ups this year', 'sign-ups', 'Volunteers and team', 'The Program Manager', 'People added to the volunteer list this fiscal year.', 'fy', 'select count(*) from public.volunteer_people v where v.created_at >= $1', null, 160),
  ('vol_total', 'Volunteers on record', 'people', 'Volunteers and team', 'The Program Manager', 'Everyone on the volunteer list today.', 'now', 'select count(*) from public.volunteer_people v', null, 170),
  ('team_size', 'People on the team', 'people', 'Volunteers and team', 'People and the org chart', 'Active team members today.', 'now', 'select count(*) from public.team_members m where coalesce(m.active, true)', null, 180),
  ('team_joined_fy', 'People who joined the team this year', 'people', 'Volunteers and team', 'People and the org chart', 'Active team members whose start date is in this fiscal year.', 'fy', 'select count(*) from public.team_members m where coalesce(m.active, true) and coalesce(m.start_date, m.created_at::date) >= $1', null, 190),
  ('applicants_fy', 'Team applications this year', 'applications', 'Volunteers and team', 'The HR centre', 'Applications received in the HR centre this fiscal year.', 'fy', 'select count(*) from public.hub_candidates c where c.created_at >= $1', null, 200),
  ('onboarded_fy', 'Onboardings completed this year', 'people', 'Volunteers and team', 'The HR centre', 'People who finished their onboarding this fiscal year.', 'fy', 'select count(*) from public.onboardings o where o.status = ''completed'' and o.completed_at >= $1', null, 210),
  ('trainings_done_fy', 'Trainings completed this year', 'trainings', 'Volunteers and team', 'The Avenue Academy', 'Trainings marked done in the Avenue Academy this fiscal year.', 'fy', 'select count(*) from public.training_progress p where p.status = ''done'' and p.done_at >= $1', null, 220),
  ('team_hours_4w', 'Team hours, last 4 weeks', 'hours', 'Volunteers and team', 'The Loop', 'Hours the whole team logged in the Loop over the last 4 weeks.', '4w', 'select coalesce(round(sum(h.hours)), 0) from public.slack_hours h where h.week_start > $2 - 28', 'select round(sum(h.hours)) from public.slack_hours h where h.week_start > $2 - 56 and h.week_start <= $2 - 28', 230),
  ('roles_written_pct', 'Team roles with a written description', '%', 'Volunteers and team', 'People and the org chart', 'The share of active team members whose role has a written description on file.', 'now', 'select case when count(*) = 0 then null else round(100.0 * count(*) filter (where nullif(m.jd_url, '''') is not null) / count(*)) end from public.team_members m where coalesce(m.active, true)', null, 240),
  ('raised_fy', 'Raised this year', '$', 'Fundraising', 'The CRM and Grants', 'Gifts in the CRM plus grants awarded, this fiscal year.', 'fy', null, null, 250),
  ('donations_fy', 'Gifts in the CRM this year', '$', 'Fundraising', 'The CRM', 'Gifts recorded in the CRM this fiscal year, less refunds.', 'fy', 'select coalesce(sum(d.amount - coalesce(d.refunded_amount, 0)), 0) from public.crm_donations d where d.donated_at >= $1', null, 260),
  ('gifts_count_fy', 'Number of gifts this year', 'gifts', 'Fundraising', 'The CRM', 'How many gifts were recorded in the CRM this fiscal year.', 'fy', 'select count(*) from public.crm_donations d where d.donated_at >= $1', null, 270),
  ('donors_fy', 'Donors this year', 'donors', 'Fundraising', 'The CRM', 'Different people who gave this fiscal year.', 'fy', 'select count(distinct d.contact_id) from public.crm_donations d where d.contact_id is not null and d.donated_at >= $1', null, 280),
  ('donors_new_fy', 'First-time donors this year', 'donors', 'Fundraising', 'The CRM', 'People whose first recorded gift was this fiscal year.', 'fy', 'select count(*) from (select d.contact_id from public.crm_donations d where d.contact_id is not null group by d.contact_id having min(d.donated_at) >= $1) a', null, 290),
  ('donors_back', 'Returning donors (6 months)', 'donors', 'Fundraising', 'The CRM', 'Donors who gave in the last 6 months and also before.', '6m', null, null, 300),
  ('monthly_donors', 'Monthly donors', 'donors', 'Fundraising', 'The CRM', 'Active monthly gift plans today.', 'now', null, null, 310),
  ('avg_gift_fy', 'Average gift this year', '$', 'Fundraising', 'The CRM', 'The average gift recorded in the CRM this fiscal year.', 'fy', 'select round(avg(d.amount - coalesce(d.refunded_amount, 0))) from public.crm_donations d where d.donated_at >= $1', null, 320),
  ('avg_month_6m', 'Gifts a month (6-month average)', '$', 'Fundraising', 'The CRM', 'Average gifts a month over the last 6 months, against the 6 before.', '6m', null, null, 330),
  ('events_raised_fy', 'Raised by events this year', '$', 'Fundraising', 'The Fundraising app', 'What this fiscal year’s events raised, as the fundraising team records it.', 'fy', null, null, 340),
  ('fund_events_fy', 'Fundraising events this year', 'events', 'Fundraising', 'The Fundraising app', 'Fundraising events and drives dated in this fiscal year.', 'fy', 'select count(*) from public.fund_events f where coalesce(f.start_date, f.end_date) between $1 and ($1 + interval ''1 year'' - interval ''1 day'')::date', null, 350),
  ('grants_awarded_fy', 'Grants awarded this year', '$', 'Fundraising', 'The Fundraising app: Grants', 'Grant money awarded this fiscal year.', 'fy', null, null, 360),
  ('grants_submitted_fy', 'Grant applications sent this year', 'applications', 'Fundraising', 'The Fundraising app: Grants', 'Grant applications submitted this fiscal year.', 'fy', 'select count(*) from public.fund_grants g where g.submitted_on >= $1', null, 370),
  ('grants_open', 'Grants in the pipeline', 'grants', 'Fundraising', 'The Fundraising app: Grants', 'Grants found, screened, in relationship, in drafting or submitted today.', 'now', 'select count(*) from public.fund_grants g where g.stage in (''found'',''screened'',''relationship'',''drafting'',''submitted'')', null, 380),
  ('community_back', 'Community that comes back', 'people', 'Community and reach', 'Volunteers, the CRM and email', 'Returning volunteers, returning donors and repeat email readers, added up.', '6m', null, null, 390),
  ('contacts_total', 'Contacts in the CRM', 'contacts', 'Community and reach', 'The CRM', 'Every contact in the CRM today.', 'now', 'select count(*) from public.crm_contacts c where c.merged_into is null', null, 400),
  ('contacts_new_fy', 'New contacts this year', 'contacts', 'Community and reach', 'The CRM', 'Contacts added to the CRM this fiscal year.', 'fy', 'select count(*) from public.crm_contacts c where c.merged_into is null and c.created_at >= $1', null, 410),
  ('email_subscribers', 'Email subscribers', 'subscribers', 'Community and reach', 'The CRM', 'Contacts subscribed to our emails today.', 'now', 'select count(*) from public.crm_contacts c where c.merged_into is null and c.email_status = ''subscribed'' and not coalesce(c.do_not_contact, false)', null, 420),
  ('emails_sent_fy', 'Emails sent this year', 'emails', 'Community and reach', 'Email in the CRM', 'Emails the Hub sent this fiscal year, not counting tests.', 'fy', 'select count(*) from public.crm_email_sends s where not coalesce(s.is_test, false) and s.status in (''sent'',''delivered'') and coalesce(s.sent_at, s.created_at) >= $1', null, 430),
  ('email_openers', 'Repeat email readers (90 days)', 'readers', 'Community and reach', 'Email in the CRM', 'Readers who opened two or more of our emails in 90 days.', '90d', null, null, 440),
  ('followers', 'Followers', 'followers', 'Community and reach', 'Instagram, Facebook, LinkedIn', 'Instagram, Facebook and LinkedIn followers, added up.', 'now', null, null, 450),
  ('ig_followers', 'Instagram followers', 'followers', 'Community and reach', 'Social media connections', 'Followers on Instagram at the last count, against 30 days before.', 'now', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''instagram'' order by d.day desc limit 1)', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''instagram'' and d.day <= $2 - 30 order by d.day desc limit 1)', 460),
  ('fb_followers', 'Facebook followers', 'followers', 'Community and reach', 'Social media connections', 'Followers on Facebook at the last count, against 30 days before.', 'now', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''facebook'' order by d.day desc limit 1)', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''facebook'' and d.day <= $2 - 30 order by d.day desc limit 1)', 470),
  ('li_followers', 'LinkedIn followers', 'followers', 'Community and reach', 'Social media connections', 'Followers on LinkedIn at the last count, against 30 days before.', 'now', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''linkedin'' order by d.day desc limit 1)', 'select (select d.value from public.social_daily d where d.metric = ''followers'' and d.platform = ''linkedin'' and d.day <= $2 - 30 order by d.day desc limit 1)', 480),
  ('web_users_30d', 'Website visitors (30 days)', 'visitors', 'Community and reach', 'Google Analytics', 'Visitors to welfareavenue.com over the last 30 days, added up by day.', '30d', 'select coalesce(sum(d.value), 0) from public.social_daily d where d.platform = ''ga4'' and d.metric = ''users'' and d.day > $2 - 30', 'select sum(d.value) from public.social_daily d where d.platform = ''ga4'' and d.metric = ''users'' and d.day > $2 - 60 and d.day <= $2 - 30', 490),
  ('web_returning_30d', 'Returning website visitors (30 days)', 'visitors', 'Community and reach', 'Google Analytics', 'Returning website visitors over the last 30 days.', '30d', null, null, 500),
  ('posts_fy', 'Posts published this year', 'posts', 'Community and reach', 'Social media connections', 'Posts published on our connected social accounts this fiscal year.', 'fy', 'select count(*) from public.social_posts p where p.published_at >= $1', null, 510),
  ('partners_active', 'Active partners', 'partners', 'Community and reach', 'Partners', 'Partners marked active today.', 'now', 'select count(*) from public.wa_partners p where p.status = ''active''', null, 520),
  ('form_answers_fy', 'Form answers this year', 'answers', 'Community and reach', 'Forms in the CRM', 'Answers to Hub forms this fiscal year, not counting tests.', 'fy', 'select count(*) from public.crm_form_submissions s where not coalesce(s.is_test, false) and s.created_at >= $1', null, 530),
  ('projects_linked_pct', 'Projects serving a goal', '%', 'The work', 'Projects', 'Projects (not the general ones) linked to a goal.', 'now', null, null, 540),
  ('projects_active', 'Active projects', 'projects', 'The work', 'Projects', 'Active projects today, not counting the general ones.', 'now', 'select count(*) from public.projects p where p.banked_at is null and coalesce(p.is_general, false) = false and coalesce(p.status, ''active'') = ''active''', null, 550),
  ('tasks_done_fy', 'Tasks completed this year', 'tasks', 'The work', 'Every team’s tasks', 'Tasks closed this fiscal year. Private and restricted tasks are left out.', 'fy', 'select count(*) from public.dept_tasks t where coalesce(t.done, false) and t.closed_at >= $1 and not coalesce(t.confidential,false) and not coalesce(t.board_only,false) and (t.visibility is null or t.visibility = ''department'') and t.banked_at is null', null, 560),
  ('tasks_open', 'Open tasks', 'tasks', 'The work', 'Every team’s tasks', 'Tasks still open today. Private and restricted tasks are left out.', 'now', 'select count(*) from public.dept_tasks t where not coalesce(t.done, false) and not coalesce(t.confidential,false) and not coalesce(t.board_only,false) and (t.visibility is null or t.visibility = ''department'') and t.banked_at is null', null, 570),
  ('overdue_tasks', 'Open tasks past due', 'tasks', 'The work', 'Every team’s tasks', 'Open tasks past their due date, every team.', 'now', null, null, 580),
  ('requests_open', 'Open team requests', 'requests', 'The work', 'Requests', 'Team requests not yet handled.', 'now', 'select count(*) from public.dept_requests r where not coalesce(r.done, false)', null, 590),
  ('milestones_done_pct', 'This year’s milestones done', '%', 'The work', 'Goals', 'The share of this fiscal year’s milestones, across the five goals, marked done.', 'fy', 'select case when count(*) = 0 then null else round(100.0 * count(*) filter (where m.status = ''done'') / count(*)) end from public.goal_milestones m join public.goals g on g.id = m.goal_id where m.archived_at is null and g.department = ''org'' and g.retired_at is null and m.fy = ''FY'' || to_char($1 + interval ''1 year'', ''YY'')', null, 600),
  ('checkpoints_done_pct', 'This year’s checkpoints done', '%', 'The work', 'Goals', 'The share of this fiscal year’s quarterly checkpoints marked done.', 'fy', 'select case when count(*) = 0 then null else round(100.0 * count(*) filter (where c.status = ''done'') / count(*)) end from public.goal_checkpoints c join public.goal_year_targets y on y.id = c.target_id where c.archived_at is null and y.archived_at is null and y.fy = ''FY'' || to_char($1 + interval ''1 year'', ''YY'')', null, 610),
  ('hub_people_30d', 'People in the Hub (30 days)', 'people', 'The work', 'The Loop', 'Different people who checked in to the Hub in the last 30 days.', '30d', 'select count(distinct lower(c.email)) from public.hub_checkins c where c.started_at > $2 - 30', null, 620)
on conflict (key) do update set label = excluded.label, unit = excluded.unit, grp = excluded.grp, source = excluded.source, how = excluded.how,
  period = excluded.period, calc = excluded.calc, calc_prev = excluded.calc_prev, sort = excluded.sort, updated_at = now();

-- 2. Counting them ---------------------------------------------------------------------------------------------------
create or replace function public.wa414_numbers()
returns jsonb language plpgsql stable security definer set search_path to '' as $fn$
declare
  t date := (now() at time zone 'America/Toronto')::date;
  fy0 date := make_date(case when extract(month from t) >= 10 then extract(year from t)::int else extract(year from t)::int - 1 end, 10, 1);
  base jsonb; r record; v numeric; p numeric; nums jsonb := '{}'::jsonb; cat jsonb := '[]'::jsonb; one jsonb;
begin
  if not (public.is_wa_staff() or public.is_board_viewer()) then raise exception 'staff and board only'; end if;
  base := public.wa353_measures();
  for r in select * from public.hub_live_numbers where active order by sort, key loop
    cat := cat || jsonb_build_array(jsonb_build_object('key', r.key, 'label', r.label, 'unit', r.unit, 'grp', r.grp, 'source', r.source, 'how', r.how, 'period', r.period));
    if r.calc is null then
      one := coalesce(base -> r.key, jsonb_build_object('v', null, 'tracked', false));
      if not (one ? 'note') then one := one || jsonb_build_object('note', r.how); end if;
    else
      begin
        execute r.calc into v using fy0, t;
        p := null;
        if r.calc_prev is not null then execute r.calc_prev into p using fy0, t; end if;
        one := jsonb_build_object('v', v, 'note', r.how);
        if p is not null then one := one || jsonb_build_object('prev', p); end if;
        if v is null then one := one || jsonb_build_object('empty', true); end if;
      exception when others then
        one := jsonb_build_object('v', null, 'tracked', false, 'note', 'The Hub could not count this just now.');
      end;
    end if;
    nums := nums || jsonb_build_object(r.key, one);
  end loop;
  -- anything wa353_measures() counts that the catalogue does not list yet stays readable
  nums := ((base - '_as_of') || nums);
  return jsonb_build_object('as_of', now(), 'fy', 'FY' || to_char(fy0 + interval '1 year', 'YY'), 'fy_start', fy0, 'numbers', nums, 'catalog', cat);
end $fn$;
comment on function public.wa414_numbers() is 'wave414: every live number in the catalogue with its value now ({as_of, fy, numbers: {key: {v, prev, note, tracked, empty}}, catalog: [...]}). Staff and board viewers. One number that fails to count is marked not tracked; the others still come back.';
revoke execute on function public.wa414_numbers() from public, anon, authenticated;
grant execute on function public.wa414_numbers() to authenticated;

-- 3. A goal's numbers: add, change, order, take off ------------------------------------------------------------------
alter table public.goal_history drop constraint if exists goal_history_entity_check;
alter table public.goal_history add constraint goal_history_entity_check check (entity = any (array['goal', 'milestone', 'path', 'owner', 'project', 'activity', 'target', 'checkpoint', 'measure']));
create unique index if not exists goal_measures_goal_key_live on public.goal_measures (goal_id, key) where archived_at is null;

create or replace function public.wa414_hist(p_goal bigint, p_id bigint, p_field text, p_old text, p_new text)
returns void language sql security definer set search_path to '' as $fn$
  insert into public.goal_history (goal_id, entity, entity_id, field, old_value, new_value, changed_by, changed_by_name)
  values (p_goal, 'measure', p_id, p_field, p_old, p_new, public.wa205_who(), public.wa205_name(public.wa205_who()));
$fn$;
comment on function public.wa414_hist(bigint, bigint, text, text, text) is 'wave414: one goal_history line for a change to a goal''s live number (entity measure). Internal: called by the strategy_measure_* functions.';
revoke execute on function public.wa414_hist(bigint, bigint, text, text, text) from public, anon, authenticated;

create or replace function public.strategy_measure_add(p_goal bigint, p_key text)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare c public.hub_live_numbers; m public.goal_measures; nxt int; has_head boolean;
begin
  if not public.wa205_can_edit(p_goal) then raise exception 'Only this goal''s owners and the admins can change its numbers.'; end if;
  select * into c from public.hub_live_numbers where key = p_key and active;
  if not found then raise exception 'That is not a number the Hub counts.'; end if;
  select * into m from public.goal_measures where goal_id = p_goal and key = p_key and archived_at is null;
  if found then return to_jsonb(m); end if;
  select coalesce(max(sort), 0) + 1, coalesce(bool_or(is_headline), false) into nxt, has_head from public.goal_measures where goal_id = p_goal and archived_at is null;
  select * into m from public.goal_measures where goal_id = p_goal and key = p_key order by archived_at desc limit 1;
  if found then
    update public.goal_measures set archived_at = null, sort = nxt, is_headline = not has_head, updated_at = now(), updated_by = public.wa205_who() where id = m.id returning * into m;
  else
    insert into public.goal_measures (goal_id, key, label, unit, source, is_headline, sort, updated_by)
    values (p_goal, c.key, c.label, c.unit, c.source, not has_head, nxt, public.wa205_who()) returning * into m;
  end if;
  perform public.wa414_hist(p_goal, m.id, 'added', null, m.label);
  return to_jsonb(m);
end $fn$;
comment on function public.strategy_measure_add(bigint, text) is 'wave414: put a live number from the catalogue on a goal (the goal''s owners and admins). The first number on a goal becomes its headline. Returns the goal_measures row.';

create or replace function public.strategy_measure_set(p_id bigint, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare m public.goal_measures; v text; n numeric;
begin
  select * into m from public.goal_measures where id = p_id and archived_at is null;
  if not found then raise exception 'That number is not on the goal any more.'; end if;
  if not public.wa205_can_edit(m.goal_id) then raise exception 'Only this goal''s owners and the admins can change its numbers.'; end if;
  if p_patch ? 'label' then
    v := left(btrim(coalesce(p_patch ->> 'label', '')), 80);
    if v = '' then raise exception 'Give the number a name.'; end if;
    if v is distinct from m.label then
      update public.goal_measures set label = v, updated_at = now(), updated_by = public.wa205_who() where id = p_id;
      perform public.wa414_hist(m.goal_id, p_id, 'label', m.label, v);
    end if;
  end if;
  if p_patch ? 'target' then
    if jsonb_typeof(p_patch -> 'target') = 'null' or btrim(coalesce(p_patch ->> 'target', '')) = '' then n := null;
    else
      begin n := (p_patch ->> 'target')::numeric; exception when others then raise exception 'The target has to be a number.'; end;
      if n < 0 then raise exception 'The target cannot be below zero.'; end if;
    end if;
    if n is distinct from m.target_fy27 then
      update public.goal_measures set target_fy27 = n, updated_at = now(), updated_by = public.wa205_who() where id = p_id;
      perform public.wa414_hist(m.goal_id, p_id, 'target', m.target_fy27::text, n::text);
    end if;
  end if;
  if coalesce((p_patch ->> 'headline')::boolean, false) and not m.is_headline then
    update public.goal_measures set is_headline = (id = p_id), updated_at = now(), updated_by = public.wa205_who() where goal_id = m.goal_id and archived_at is null and (is_headline or id = p_id);
    perform public.wa414_hist(m.goal_id, p_id, 'headline', null, (select x.label from public.goal_measures x where x.id = p_id));
  end if;
  return (select to_jsonb(x) from public.goal_measures x where x.id = p_id);
end $fn$;
comment on function public.strategy_measure_set(bigint, jsonb) is 'wave414: change a goal''s live number (owners and admins): {label}, {target} (this fiscal year''s target, null to clear) and {headline: true} (one headline a goal). Every change lands in goal_history.';

create or replace function public.strategy_measure_remove(p_id bigint)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare m public.goal_measures; nxt bigint;
begin
  select * into m from public.goal_measures where id = p_id and archived_at is null;
  if not found then return jsonb_build_object('ok', true); end if;
  if not public.wa205_can_edit(m.goal_id) then raise exception 'Only this goal''s owners and the admins can change its numbers.'; end if;
  update public.goal_measures set archived_at = now(), is_headline = false, updated_at = now(), updated_by = public.wa205_who() where id = p_id;
  if m.is_headline then
    select id into nxt from public.goal_measures where goal_id = m.goal_id and archived_at is null order by sort, id limit 1;
    if nxt is not null then update public.goal_measures set is_headline = true where id = nxt; end if;
  end if;
  perform public.wa414_hist(m.goal_id, p_id, 'removed', m.label, null);
  return jsonb_build_object('ok', true, 'headline', nxt);
end $fn$;
comment on function public.strategy_measure_remove(bigint) is 'wave414: take a live number off a goal (owners and admins). The row is kept (archived_at); adding the same number again brings it back. If it was the headline, the next number takes over.';

create or replace function public.strategy_measure_order(p_goal bigint, p_ids bigint[])
returns jsonb language plpgsql security definer set search_path to '' as $fn$
begin
  if not public.wa205_can_edit(p_goal) then raise exception 'Only this goal''s owners and the admins can change its numbers.'; end if;
  update public.goal_measures g set sort = o.ord::int, updated_at = now(), updated_by = public.wa205_who()
    from unnest(p_ids) with ordinality as o(id, ord) where g.id = o.id and g.goal_id = p_goal and g.archived_at is null;
  return jsonb_build_object('ok', true);
end $fn$;
comment on function public.strategy_measure_order(bigint, bigint[]) is 'wave414: the order of a goal''s live numbers, as the ids are given (owners and admins).';

revoke execute on function public.strategy_measure_add(bigint, text) from public, anon, authenticated;
revoke execute on function public.strategy_measure_set(bigint, jsonb) from public, anon, authenticated;
revoke execute on function public.strategy_measure_remove(bigint) from public, anon, authenticated;
revoke execute on function public.strategy_measure_order(bigint, bigint[]) from public, anon, authenticated;
grant execute on function public.strategy_measure_add(bigint, text) to authenticated;
grant execute on function public.strategy_measure_set(bigint, jsonb) to authenticated;
grant execute on function public.strategy_measure_remove(bigint) to authenticated;
grant execute on function public.strategy_measure_order(bigint, bigint[]) to authenticated;

-- 4. A milestone can follow any number in the catalogue (it could only follow one already on a goal) -------------------
create or replace function public.strategy_milestone_meta(p_id bigint, p_quarter smallint, p_measure_key text, p_target numeric)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare g bigint; o record;
begin
  select m.goal_id, m.quarter, m.measure_key, m.target_value into o from public.goal_milestones m where m.id = p_id and m.archived_at is null;
  if not found then raise exception 'That milestone is not there.'; end if;
  g := o.goal_id;
  if not public.wa205_can_edit(g) then raise exception 'Only this goal''s owners and the admins can change it.'; end if;
  if p_quarter is not null and p_quarter not between 1 and 4 then raise exception 'Pick a quarter from Q1 to Q4.'; end if;
  if nullif(p_measure_key, '') is not null
     and not exists (select 1 from public.goal_measures where key = p_measure_key and archived_at is null)
     and not exists (select 1 from public.hub_live_numbers where key = p_measure_key and active) then
    raise exception 'That measure is not one the Hub counts.';
  end if;
  update public.goal_milestones set quarter = p_quarter, measure_key = nullif(p_measure_key, ''), target_value = p_target,
    updated_at = now(), updated_by = public.wa_email() where id = p_id;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
    values ('milestone', p_id::text, 'quarter, measure, target',
            concat_ws(' / ', o.quarter, o.measure_key, o.target_value), concat_ws(' / ', p_quarter, p_measure_key, p_target), public.wa_email());
  return (select to_jsonb(m) from public.goal_milestones m where m.id = p_id);
end $function$;

-- 5. Other people on the page see a number arrive without a reload ---------------------------------------------------
do $do$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'goal_measures') then
    alter publication supabase_realtime add table public.goal_measures;
  end if;
end $do$;

insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
values ('release', 'wave414', 'live numbers (database)', null, 'The catalogue of live numbers (hub_live_numbers, wa414_numbers) and a goal''s numbers edited by its owners (strategy_measure_add, _set, _remove, _order).', 'Claude for Steel (18/12/26)');
