-- wave387 (14/12/26, Steel): the data behind the Hub's loading-screen animations, in one call (applied as migrations
-- wa387_loading_feed and wa387_loading_feed_v2). Meals come only from www_impact_figures(), the one figure the whole Hub shows.
-- Read only; no email addresses, no donor names, nothing confidential.
create or replace function public.wa387_loading_feed()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  with fig as (select public.www_impact_figures() f),
  partners as (
    select count(*)::int n,
      coalesce(jsonb_agg(jsonb_build_object('name', nm, 'city', city) order by ord) filter (where ord <= 14), '[]'::jsonb) list
    from (
      select btrim(regexp_replace(p.name, '\s*\(.*\)\s*$', '')) nm, coalesce(p.city, '') city,
        row_number() over (order by (p.category = 'partner') desc, coalesce(p.last_year, 0) desc, coalesce(p.first_year, 9999), p.id) ord
      from public.wa_partners p
      where p.status = 'active' and p.category in ('partner', 'collaborator') and p.visibility = 'everyone'
    ) x
  ),
  flag as (
    select f.result_note from public.fund_events f
    where f.title ilike 'flag football%' and f.status = 'done' order by f.start_date desc nulls last limit 1
  ),
  sends as (
    select regexp_replace(s.template_key, '_fr$', '') base, s.subject, s.to_email, s.created_at, s.template_key ~ '_fr$' fr
    from public.crm_email_sends s
    where s.created_at > now() - interval '60 days' and coalesce(s.is_test, false) = false and s.error is null
      and s.template_key is not null
  ),
  grp as (
    select g.base, max(g.created_at) last, count(distinct lower(g.to_email))::int people, bool_or(g.fr) has_fr, bool_or(not g.fr) has_en,
      (array_agg(g.subject order by g.created_at desc) filter (where not g.fr))[1] last_subject
    from sends g group by g.base
  ),
  named as (
    select g.*,
      case when g.base like 'gift_drive%' then 'GIFT BASKET DRIVE'
           when g.base like 'volunteer%' or g.base like 'welcome_volunteer%' then 'VOLUNTEERS'
           when t.kind = 'newsletter' then 'NEWSLETTER' else 'FROM THE HUB' end label,
      case when t.kind = 'newsletter' or t.subject is null or t.subject ~ '^\{\{[^}]*\}\}$' then g.last_subject
           when btrim(regexp_replace(t.subject, ',?\s*\{\{[^}]*\}\}', '', 'g')) ~* '(\m(for|to|of|from)|:)$' then null
           else btrim(regexp_replace(t.subject, ',?\s*\{\{[^}]*\}\}', '', 'g')) end subj
    from grp g left join public.crm_email_templates t on t.key = g.base
    where g.base not in ('receipt', 'signoff_ready') and g.base not like 'st\_%' and g.people >= 3
  ),
  top4 as (
    select * from named where subj is not null and subj !~* '(test|temporary)' and length(subj) between 6 and 90
    order by last desc limit 4
  ),
  mails as (
    select coalesce(jsonb_agg(jsonb_build_object('label', label, 'subject', subj, 'people', people, 'both', has_fr and has_en,
      'date', to_char(last at time zone 'America/Toronto', 'Mon FMDD')) order by last desc), '[]'::jsonb) list from top4
  ),
  shouts as (
    select coalesce(jsonb_agg(jsonb_build_object('person', person, 'team', team, 'text', text, 'kind', kind) order by pri, created_at desc), '[]'::jsonb) list
    from (
      select distinct on (lower(s.person)) s.person, s.team, s.text, s.kind, s.created_at, case when s.kind = 'manual' then 0 else 1 end pri
      from public.hub_shoutouts s
      where s.active and s.expires_at > now() and coalesce(s.text, '') <> '' and coalesce(s.person, '') <> ''
      order by lower(s.person), case when s.kind = 'manual' then 0 else 1 end, s.created_at desc
    ) z
  ),
  proj as (
    select p.id, p.name, p.department,
      count(t.*) filter (where t.status <> 'Discarded')::int total,
      count(t.*) filter (where t.status = 'Done')::int done,
      count(t.*) filter (where t.status = 'Done' and coalesce(t.closed_at, t.updated_at) > now() - interval '14 days')::int recent
    from public.projects p join public.dept_tasks t on t.project_id = p.id
    where p.status = 'active' and coalesce(p.department, '') <> 'board'
    group by p.id, p.name, p.department
  ),
  pick as (
    select * from proj where total >= 10 and done::numeric / total between 0.1 and 0.97
    order by recent desc, done desc limit 1
  )
  select jsonb_build_object(
    'at', now(),
    'meals', (select (f->>'meals')::int from fig),
    'meals_exact', (select (f->>'meals_exact')::int from fig),
    'partners', (select jsonb_build_object('count', n, 'list', list) from partners),
    'flag_note', (select result_note from flag),
    'mails', (select list from mails),
    'shouts', (select list from shouts),
    'project', (select jsonb_build_object('name', name, 'team', department, 'done', done, 'total', total, 'recent', recent) from pick)
  );
$$;
revoke all on function public.wa387_loading_feed() from public, anon;
grant execute on function public.wa387_loading_feed() to authenticated;
