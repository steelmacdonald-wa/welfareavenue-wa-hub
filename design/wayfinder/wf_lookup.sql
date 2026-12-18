-- Wayfinder (18/12/26): the Hub's numbers, for one person, by the Hub's own rules.
-- Service role only. Sets the sign-in claims to the asker for this transaction (as wa_ask_access does), checks the page
-- the numbers belong to with wa_page_ok, and returns small, already-counted summaries. Reads only; writes nothing.
create or replace function public.wf_lookup(p_email text, p_kind text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  k text := lower(btrim(coalesce(p_kind, '')));
  a jsonb := coalesce(p_args, '{}'::jsonb);
  old_claims text := current_setting('request.jwt.claims', true);
  old_claim text := current_setting('request.jwt.claim', true);
  today date := (now() at time zone 'America/Toronto')::date;
  fy0 date; d0 date; d1 date; v_city text; out jsonb; page text; staff boolean; admin boolean; hr boolean; leader boolean;
begin
  if e = '' or e !~ '^[^@\s]+@[^@\s]+$' then return jsonb_build_object('error', 'no person'); end if;
  perform set_config('request.jwt.claim', '', true);
  perform set_config('request.jwt.claims', jsonb_build_object('email', e, 'role', 'authenticated')::text, true);
  staff := coalesce(public.is_wa_staff(), false);
  admin := coalesce(public.is_hub_admin(), false);
  hr := coalesce(public.wa_is_hr(), false);
  leader := coalesce(public.is_hub_leader(), false);
  fy0 := make_date(extract(year from today)::int - case when extract(month from today) >= 10 then 0 else 1 end, 10, 1);
  d1 := coalesce(nullif(a->>'to', '')::date, today);
  d0 := coalesce(nullif(a->>'from', '')::date, (date_trunc('month', today) - interval '5 months')::date);
  v_city := nullif(initcap(btrim(coalesce(a->>'city', ''))), '');
  page := case k when 'impact' then null when 'program' then 'programs' when 'goals' then 'orggoals' when 'projects' then 'projects'
    when 'task_moves' then null when 'volunteers' then 'volunteering' when 'fundraising' then 'fund' when 'studio' then 'studio'
    when 'people' then null when 'hr' then null when 'finance' then 'finances' when 'partners' then 'crm' else null end;
  if not staff then out := jsonb_build_object('not_allowed', 'only the Welfare Avenue team');
  elsif page is not null and not coalesce(public.wa_page_ok(page), false) and not admin then
    out := jsonb_build_object('not_allowed', page);
  elsif k = 'impact' then
    -- the one meals figure (the same as the website), then servings by month and city
    with ev as (
      select e2.id, e2.event_date, public.wa298_city(e2.location) c from public.volunteer_events e2
      where e2.kind in ('service', 'meal') and coalesce(e2.status, '') <> 'cancelled' and e2.event_date between d0 and least(d1, today)
        and (v_city is null or public.wa298_city(e2.location) = v_city)
    ), m as (
      select to_char(ev.event_date, 'YYYY-MM') mon, ev.c, count(*) servings,
        sum(coalesce(public.wa393_event_meals(ev.id), 0)) meals_counted,
        sum((select count(distinct coalesce(r.person_id::text, r.person_name)) from public.event_roster r where r.event_id = ev.id and lower(coalesce(r.status, '')) = 'confirmed')) volunteer_spots
      from ev group by 1, 2
    )
    select jsonb_build_object('official', public.www_impact_figures(),
      'note', 'official.meals is the one meals figure the Hub and the website use; by_month counts only meals recorded in the Hub per serving, so older months can be lower than reality',
      'by_month', coalesce((select jsonb_agg(to_jsonb(m) order by mon, c) from m), '[]'::jsonb), 'from', d0, 'to', d1,
      'this_fiscal_year', (select jsonb_build_object('since', fy0, 'fiscal_year', 'FY' || to_char(fy0 + 365, 'YY') || ' (Oct 1 to Sep 30)',
          'servings', count(*), 'meals_counted_in_hub', sum(coalesce(public.wa393_event_meals(e3.id), 0)),
          'servings_without_a_count', count(*) filter (where coalesce(public.wa393_event_meals(e3.id), 0) = 0))
        from public.volunteer_events e3 where e3.kind in ('service', 'meal') and coalesce(e3.status, '') <> 'cancelled' and e3.event_date between fy0 and today
          and (v_city is null or public.wa298_city(e3.location) = v_city))) into out;
  elsif k = 'partners' then
    with pt as (
      select p.id, p.name, p.relationship, p.status, p.city,
        (select max(i.occurred_at) from public.crm_interactions i where i.partner_id = p.id
            or i.contact_id in (select c.id from public.crm_contacts c where c.org_id = p.id)) last_touch
      from public.wa_partners p where coalesce(p.status, '') in ('active', 'prospect') and coalesce(p.visibility, 'everyone') = 'everyone')
    select jsonb_build_object('quiet', coalesce((select jsonb_agg(jsonb_build_object('name', pt.name, 'kind', pt.relationship, 'status', pt.status, 'city', pt.city,
          'last_touch', (pt.last_touch at time zone 'America/Toronto')::date, 'days', case when pt.last_touch is null then null else today - (pt.last_touch at time zone 'America/Toronto')::date end,
          'link', '#crm') order by pt.last_touch nulls first) from pt where pt.last_touch is null or pt.last_touch < now() - make_interval(days => coalesce((a->>'days')::int, 90))), '[]'::jsonb),
      'active_partners', (select count(*) from pt where pt.status = 'active'),
      'rule', 'quiet means no logged touchpoint (email, call, text, meeting note) in the CRM for that many days; never logged means none at all',
      'days', coalesce((a->>'days')::int, 90)) into out;
  elsif k = 'program' then
    out := jsonb_build_object('dashboard', public.pb_dashboard(d0, d1, v_city), 'from', d0, 'to', d1, 'city', v_city,
      'monthly', (select coalesce(jsonb_agg(x order by x->>'month'), '[]'::jsonb) from (
        select jsonb_build_object('month', to_char(t.served_on, 'YYYY-MM'), 'people_counted', count(*),
          'servings', count(distinct t.served_on), 'per_serving', round(count(*)::numeric / nullif(count(distinct t.served_on), 0), 1),
          'men', count(*) filter (where lower(coalesce(t.sex, '')) in ('m', 'male', 'man', 'homme')),
          'women', count(*) filter (where lower(coalesce(t.sex, '')) in ('f', 'female', 'woman', 'femme')),
          'sex_unknown', count(*) filter (where coalesce(t.sex, '') = '' or lower(t.sex) not in ('m', 'male', 'man', 'homme', 'f', 'female', 'woman', 'femme'))) x
        from public.pb_tally t where t.served_on between d0 and d1 and (v_city is null or t.city = v_city) and (t.source = 'hub' or t.event_id is not null)
        group by to_char(t.served_on, 'YYYY-MM')) z),
      'improvements', (select coalesce(jsonb_agg(jsonb_build_object('issue', i.issue, 'action', i.action, 'owner', i.owner, 'status', i.status, 'city', i.city) order by i.updated_at desc), '[]'::jsonb)
        from (select * from public.pb_improvements i2 order by i2.updated_at desc limit 12) i));
  elsif k = 'goals' then
    select jsonb_build_object('goals', coalesce(jsonb_agg(jsonb_build_object('number', g.number, 'title', g.title, 'team', g.department, 'owner', g.owner,
      'status', g.status, 'approval', g.approval, 'progress', g.progress, 'target_fy29', g.target_fy29, 'baseline', g.baseline,
      'measures', (select coalesce(jsonb_agg(jsonb_build_object('label', mm.label, 'target_fy27', mm.target_fy27, 'unit', mm.unit, 'source', mm.source) order by mm.sort), '[]'::jsonb) from public.goal_measures mm where mm.goal_id = g.id and mm.archived_at is null),
      'next_checkpoint', (select jsonb_build_object('due', c.due_date, 'status', c.status, 'what', left(c.body, 160)) from public.goal_checkpoints c where c.goal_id = g.id and c.archived_at is null and coalesce(c.status, '') not in ('done', 'met') order by c.due_date nulls last limit 1),
      'projects', (select count(*) from public.projects p where p.goal_id = g.id and p.banked_at is null),
      'open_tasks', (select count(*) from public.projects p join public.dept_tasks t on t.project_id = p.id where p.goal_id = g.id and not t.done and t.banked_at is null and not coalesce(t.board_only, false) and not coalesce(t.confidential, false))
      ) order by g.number nulls last, g.sort), '[]'::jsonb), 'note', 'goals still in draft have no live progress yet: say so, and use their measures and checkpoints')
    into out from public.goals g where g.retired_at is null and g.parent_goal_id is null and coalesce(g.department, '') <> 'board';
  elsif k = 'projects' then
    with p as (
      select pr.id, pr.name, pr.department, pr.status, pr.leads,
        count(t.id) filter (where not t.done) open_n, count(t.id) filter (where t.done) done_n,
        count(t.id) filter (where not t.done and t.due_date < today) overdue_n,
        count(t.id) filter (where not t.done and coalesce(t.owner, '') = '') no_owner_n,
        max(greatest(t.updated_at, t.closed_at)) last_move
      from public.projects pr left join public.dept_tasks t on t.project_id = pr.id and t.banked_at is null and not coalesce(t.board_only, false) and not coalesce(t.confidential, false) and coalesce(t.visibility, 'department') = 'department'
      where pr.banked_at is null and coalesce(pr.department, '') <> 'board' and not coalesce(pr.is_general, false) and coalesce(pr.status, '') not in ('done', 'archived', 'closed')
      group by pr.id)
    select jsonb_build_object('projects', coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'team', p.department, 'status', p.status,
      'leads', p.leads, 'open', p.open_n, 'done', p.done_n, 'overdue', p.overdue_n, 'open_without_owner', p.no_owner_n,
      'last_activity', (p.last_move at time zone 'America/Toronto')::date, 'link', '#project/' || p.id,
      'flags', array_remove(array[case when p.open_n = 0 then 'no open tasks' end, case when p.leads is null or p.leads = '[]'::jsonb or p.leads = 'null'::jsonb then 'no lead' end, case when p.overdue_n > 0 then 'overdue work' end, case when p.last_move < now() - interval '30 days' then 'quiet 30+ days' end], null))
      order by p.overdue_n desc, p.open_n desc), '[]'::jsonb)) into out from p;
  elsif k = 'task_moves' then
    select jsonb_build_object('tasks', coalesce(jsonb_agg(jsonb_build_object('title', t.title, 'owner', t.owner, 'team', t.department, 'due', t.due_date,
      'moved', t.push_count, 'last_moved', t.last_pushed_on, 'why', t.push_note, 'link', '#task/' || t.id) order by t.push_count desc, t.due_date), '[]'::jsonb),
      'rule', 'a task turns orange after 3 moves and red after 4; past 5 the owner must finish it or bank it')
    into out from (select * from public.dept_tasks t2 where not t2.done and t2.banked_at is null and coalesce(t2.push_count, 0) > 0
      and not coalesce(t2.board_only, false) and not coalesce(t2.confidential, false) and coalesce(t2.visibility, 'department') = 'department'
      order by t2.push_count desc limit 15) t;
  elsif k = 'volunteers' then
    with ev as (select e2.id, e2.event_date, public.wa298_city(e2.location) c, e2.kind from public.volunteer_events e2
                where coalesce(e2.status, '') <> 'cancelled' and e2.event_date <= today),
    r as (select ev.event_date, ev.c, coalesce(r2.person_id::text, lower(r2.person_name)) who, r2.person_name, lower(coalesce(r2.status, '')) st
          from public.event_roster r2 join ev on ev.id = r2.event_id),
    m as (select to_char(event_date, 'YYYY-MM') mon, c, count(distinct event_date) events,
            count(distinct who) filter (where st = 'confirmed') people, count(*) filter (where st = 'confirmed') confirmed_spots,
            count(*) filter (where st in ('unavailable', 'cancelled')) cannot
          from r where event_date between d0 and d1 and (v_city is null or c = v_city) group by 1, 2),
    dorm as (select who, max(person_name) name, count(*) n, max(event_date) last_on, max(c) city
             from r where st = 'confirmed' group by who having count(*) >= 3 and max(event_date) < today - 180)
    select jsonb_build_object('by_month', coalesce((select jsonb_agg(to_jsonb(m) order by mon, c) from m), '[]'::jsonb),
      'quiet_regulars', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'times', n, 'last', last_on, 'city', city) order by n desc) from (select * from dorm order by n desc limit 25) d), '[]'::jsonb),
      'quiet_rule', 'confirmed at 3 or more events, none in the last 6 months', 'from', d0, 'to', d1) into out;
  elsif k = 'fundraising' then
    select jsonb_build_object(
      'events', (select coalesce(jsonb_agg(jsonb_build_object('title', f.title, 'status', f.status, 'starts', f.start_date, 'ends', f.end_date, 'lead', f.lead,
          'target', case when f.target_min is not null or f.target_max is not null then concat_ws(' to ', f.target_min, f.target_max) end, 'raised', f.raised, 'result', f.result_note, 'link', '#fundevents/' || f.id) order by f.start_date nulls last), '[]'::jsonb)
        from public.fund_events f where coalesce(f.status, '') <> 'cancelled' and (f.start_date is null or f.start_date between today - 90 and today + 150)),
      'grants_due', (select coalesce(jsonb_agg(jsonb_build_object('title', coalesce(g.title, g.program), 'stage', g.stage, 'ask', g.amount_ask, 'deadline', g.deadline,
          'next', g.next_action, 'next_due', g.next_action_due, 'report_due', g.report_due, 'owner', g.owner_name, 'link', '#fund/grants') order by least(g.deadline, g.next_action_due, g.report_due)), '[]'::jsonb)
        from public.fund_grants g where g.stage in ('found', 'watching', 'drafting', 'submitted', 'reporting', 'awarded')
          and (g.deadline between today and today + coalesce((a->>'days')::int, 45) or g.next_action_due between today - 7 and today + coalesce((a->>'days')::int, 45) or g.report_due between today and today + coalesce((a->>'days')::int, 45))),
      'grant_stages', (select coalesce(jsonb_object_agg(stage, n), '{}'::jsonb) from (select g.stage, count(*) n from public.fund_grants g group by 1) s),
      'gifts_this_fy', (select jsonb_build_object('since', fy0, 'total', coalesce(sum(dn.amount), 0), 'gifts', count(*), 'monthly_gifts', count(*) filter (where dn.recurring),
          'donors', count(distinct dn.contact_id)) from public.crm_donations dn where dn.donated_at >= fy0 and coalesce(dn.refunded_amount, 0) = 0),
      'top_donors_this_fy', (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'total', x.total, 'gifts', x.n, 'last_gift', x.last_on, 'link', '#crm/c/' || x.contact_id) order by x.total desc), '[]'::jsonb)
        from (select dn.contact_id, max(c.full_name) name, sum(dn.amount) total, count(*) n, max(dn.donated_at)::date last_on from public.crm_donations dn left join public.crm_contacts c on c.id = dn.contact_id
              where dn.donated_at >= fy0 and coalesce(dn.refunded_amount, 0) = 0 group by dn.contact_id order by sum(dn.amount) desc limit 5) x),
      'big_gifts_to_thank', (select coalesce(jsonb_agg(jsonb_build_object('name', c.full_name, 'amount', dn.amount, 'on', dn.donated_at::date,
          'thank_you_task', case when t.id is null then 'none' when t.done then 'done' else 'open, ' || coalesce(t.owner, 'no owner') end, 'link', '#crm/c/' || dn.contact_id) order by dn.donated_at desc), '[]'::jsonb)
        from public.crm_donations dn left join public.crm_contacts c on c.id = dn.contact_id left join public.wa392_gift_tasks gt on gt.donation_id = dn.id left join public.dept_tasks t on t.id = gt.task_id
        where dn.amount >= 250 and dn.donated_at >= today - 365 and coalesce(dn.refunded_amount, 0) = 0 and (t.id is null or not t.done))
    ) into out;
  elsif k = 'studio' then
    select jsonb_build_object(
      'coming_up', (select coalesce(jsonb_agg(jsonb_build_object('title', coalesce(p.title, left(p.caption, 60)), 'when', (p.scheduled_at at time zone 'America/Toronto'), 'platforms', p.platforms, 'status', p.status, 'approval', p.approval_status, 'owner', p.owner) order by p.scheduled_at), '[]'::jsonb)
        from public.content_posts p where p.banked_at is null and p.scheduled_at between now() and now() + make_interval(days => coalesce((a->>'days')::int, 7)) and coalesce(p.status, '') not in ('published', 'posted', 'cancelled')),
      'waiting_for_approval', (select coalesce(jsonb_agg(jsonb_build_object('title', coalesce(p.title, left(p.caption, 60)), 'submitted_by', p.submitted_by, 'when', (p.scheduled_at at time zone 'America/Toronto')) order by p.scheduled_at nulls last), '[]'::jsonb)
        from public.content_posts p where p.approval_status = 'pending' and coalesce(p.status, '') not in ('published', 'posted', 'cancelled') and p.banked_at is null),
      'best_recent', (select coalesce(jsonb_agg(x order by (x->>'score')::numeric desc), '[]'::jsonb) from (
        select jsonb_build_object('title', coalesce(p.title, left(p.caption, 60)), 'published', (p.published_at at time zone 'America/Toronto')::date, 'platforms', p.platforms,
          'score', (select coalesce(sum(case when jsonb_typeof(v) = 'number' then v::text::numeric else 0 end), 0) from jsonb_each(coalesce(p.results, '{}'::jsonb)) pl(pk, pv), jsonb_each(case when jsonb_typeof(pl.pv) = 'object' then pl.pv else '{}'::jsonb end) s(sk, v) where sk in ('reach', 'views', 'impressions', 'plays', 'engagement', 'likes', 'comments', 'shares', 'saves')),
          'results', p.results) x
        from public.content_posts p where p.published_at >= now() - make_interval(days => coalesce((a->>'days')::int, 31)) order by p.published_at desc limit 40) z
        where (x->>'score')::numeric > 0),
      'note', 'score adds reach, views, likes, comments, shares and saves across platforms; say which numbers a post won on') into out;
    out := jsonb_set(out, '{best_recent}', coalesce((select jsonb_agg(v) from (select v from jsonb_array_elements(out->'best_recent') v limit 5) q), '[]'::jsonb));
  elsif k = 'people' then
    if not (admin or hr or leader) then out := jsonb_build_object('not_allowed', 'training and Hub use are for team leads, HR and admins');
    else
      select jsonb_build_object(
        'trainings_overdue', (select coalesce(jsonb_agg(jsonb_build_object('person', x.person_name, 'overdue', x.n, 'oldest_due', x.d) order by x.n desc), '[]'::jsonb)
          from (select tp.person_name, count(*) n, min(tp.due_date) d from public.training_progress tp where coalesce(tp.status, '') <> 'done' and tp.due_date < today group by 1 order by 2 desc limit 25) x),
        'trainings_open', (select count(*) from public.training_progress tp where coalesce(tp.status, '') <> 'done'),
        'not_on_hub_30_days', case when admin then (select coalesce(jsonb_agg(m.name order by m.name), '[]'::jsonb) from public.team_members m
            where m.active and m.email ilike '%@welfareavenue.com' and coalesce(m.department, '') <> 'board'
              and not exists (select 1 from public.hub_visits v where lower(v.email) = lower(m.email) and v.at > now() - interval '30 days')) end,
        'note', 'Hub use is listed for admins only') into out;
    end if;
  elsif k = 'hr' then
    if not (hr or admin) then out := jsonb_build_object('not_allowed', 'the hiring pipeline is for HR and admins');
    else
      select jsonb_build_object('by_stage', coalesce(jsonb_object_agg(s.status, s.n), '{}'::jsonb),
        'waiting', (select coalesce(jsonb_agg(jsonb_build_object('who', left(r.title, 80), 'stage', r.status, 'handled_by', coalesce(r.assignee, 'nobody yet'), 'since', r.created_at::date, 'link', '#requests/r/' || r.id) order by r.created_at), '[]'::jsonb)
          from public.dept_requests r where r.department = 'hr' and r.type_key = 'new-applicant' and not coalesce(r.done, false) and coalesce(r.status, '') not in ('Done', 'denied')),
        'link', '#hrcentre/applications') into out
      from (select coalesce(r.status, 'new') status, count(*) n from public.dept_requests r where r.department = 'hr' and r.type_key = 'new-applicant' and not coalesce(r.done, false) group by 1) s;
    end if;
  elsif k = 'finance' then
    if not (a ? 'from') then d0 := (date_trunc('month', today) - interval '1 month')::date; d1 := (date_trunc('month', today) - interval '1 day')::date; end if;
    select jsonb_build_object('from', d0, 'to', d1,
      'by_category', coalesce((select jsonb_agg(jsonb_build_object('category', c.category, 'spent', -c.out_amt, 'in', c.in_amt, 'lines', c.n) order by c.out_amt) from (
        select coalesce(t.category, 'Not sorted') category, sum(least(t.amount, 0)) out_amt, sum(greatest(t.amount, 0)) in_amt, count(*) n
        from public.finance_transactions t where t.txn_date between d0 and d1 and t.duplicate_of is null group by 1) c), '[]'::jsonb),
      'food_lines', (select coalesce(jsonb_agg(jsonb_build_object('on', t.txn_date, 'what', left(t.description, 60), 'amount', t.amount) order by t.amount), '[]'::jsonb)
        from (select * from public.finance_transactions t2 where t2.txn_date between d0 and d1 and t2.duplicate_of is null and t2.amount < 0
          and (t2.category ilike '%purchases%' or t2.category ilike '%supplies%' or t2.description ~* '(maxi|iga|metro|costco|instacart|super ?c|provigo|walmart|loblaw|no ?frills|food ?basics|adonis|epicerie|grocer)') order by t2.amount limit 15) t),
      'latest_statement_line', (select max(t3.txn_date) from public.finance_transactions t3),
      'note', 'amounts are from the bank statements in the Finance app; spent is money out; if the period is after latest_statement_line, the statements are not in yet') into out;
  else
    out := jsonb_build_object('error', 'unknown kind', 'kinds', 'impact, program, goals, projects, task_moves, volunteers, fundraising, studio, people, hr, finance, partners');
  end if;
  perform set_config('request.jwt.claims', coalesce(old_claims, ''), true);
  perform set_config('request.jwt.claim', coalesce(old_claim, ''), true);
  return out;
end $f$;
revoke all on function public.wf_lookup(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.wf_lookup(text, text, jsonb) to service_role;
comment on function public.wf_lookup(text, text, jsonb) is 'Wayfinder (wave Wayfinder, 18/12/26): the Hub''s numbers for one person, by the Hub''s own access rules (impact, program, goals, projects, task_moves, volunteers, fundraising, studio, people, hr, finance, partners). Service role only; reads only.';
