-- 06/12/26 - wave369: Ask the Hub answers the Program Development team's questions on the data, from the data.
-- Run once in the Supabase SQL editor. It adds one function, writes one hub_knowledge page (program-data) and schedules
-- the hourly rebuild. Every figure Ask the Hub can quote is worked out here, so the model reads numbers and never estimates.
-- Undo: select cron.unschedule('wa-program-data-knowledge'); delete from public.hub_knowledge where slug = 'program-data';
create or replace function public.pb_knowledge_refresh()
returns text language plpgsql security definer set search_path to '' as $fn$
declare v_today date := (now() at time zone 'America/Toronto')::date; v_serv text; v_mon text; v_eth text; v_need text; v_first date; v_body text;
begin
  select min(served_on) into v_first from public.pb_tally where source = 'hub' and served_on <= v_today;
  with d as (
    select served_on, coalesce(city, 'Montreal') as city, count(*) as n,
      count(*) filter (where sex = 'man') as men, count(*) filter (where sex = 'woman') as women, count(*) filter (where sex not in ('man', 'woman')) as oth,
      count(*) filter (where age_group = 'child') as c, count(*) filter (where age_group = 'youth') as y, count(*) filter (where age_group = 'young_adult') as ya,
      count(*) filter (where age_group = 'adult') as a, count(*) filter (where age_group = 'senior') as sr,
      count(*) filter (where background = 'indigenous') as ind, count(*) filter (where meal = 'special') as sp
    from public.pb_tally where served_on <= v_today group by 1, 2)
  select
    (select string_agg(format('- %s, %s: %s %s counted%s. Men %s (%s%%), women %s (%s%%), other or not noted %s. Ages: children %s, teens %s, young adults %s, adults %s, seniors %s. Indigenous %s. Special-request meals %s.',
        to_char(served_on, 'FMDD FMMonth YYYY'), city, n, case when n = 1 then 'person' else 'people' end, case when n < 10 then ' (TOO FEW TO COMPARE: a test or a partial count)' else '' end,
        men, round(100.0 * men / n), women, round(100.0 * women / n), oth, c, y, ya, a, sr, ind, sp), E'\n' order by served_on desc)
      from (select * from d order by served_on desc limit 16) x),
    (select string_agg(format('- %s: %s serving%s with a full count, average %s people counted per serving, average %s men and %s women per serving, men are %s%% of the people counted, seniors are %s%%.',
        to_char(mth, 'FMMonth YYYY'), k, case when k = 1 then '' else 's' end, round(n::numeric / k), round(men::numeric / k), round(women::numeric / k), round(100.0 * men / n), round(100.0 * sr / n)), E'\n' order by mth desc)
      from (select date_trunc('month', served_on)::date as mth, count(*) as k, sum(n) as n, sum(men) as men, sum(women) as women, sum(sr) as sr
              from d where n >= 10 group by 1 order by 1 desc limit 14) m)
    into v_serv, v_mon;
  select string_agg(format('- %s: %s', coalesce(o.o->>'en', e.k), e.n), E'\n' order by e.n desc) into v_eth
    from (select extra->>'eth' as k, count(*) as n from public.pb_tally where served_on <= v_today and extra ? 'eth' group by 1) e
    left join lateral (select o from public.pb_forms f, jsonb_array_elements(f.def->'fields') fl, jsonb_array_elements(fl->'o') o where f.key = 'count' and fl->>'k' = 'eth' and o->>'v' = e.k limit 1) o on true;
  select string_agg(format('- %s: mentioned in %s conversation%s', coalesce(o.o->>'en', e.k), e.n, case when e.n = 1 then '' else 's' end), E'\n' order by e.n desc) into v_need
    from (select t.k, count(*) as n from public.pb_conversations c, jsonb_array_elements_text(case when jsonb_typeof(c.answers->'needs') = 'array' then c.answers->'needs' else '[]'::jsonb end) t(k)
            where c.served_on <= v_today and c.served_on > v_today - 365 and t.k <> 'none' group by 1) e
    left join lateral (select o from public.pb_forms f, jsonb_array_elements(f.def->'fields') fl, jsonb_array_elements(fl->'o') o where f.key = 'talk' and fl->>'k' = 'needs' and o->>'v' = e.k limit 1) o on true;
  v_body := '# Program data: who we serve' || E'\n\n'
    || 'Worked out by the Hub from the count taken at each serving (one entry per person served) and from the community leads'' Conversations form. Rebuilt on ' || to_char(v_today, 'FMDD FMMonth YYYY') || '.' || E'\n'
    || 'How to answer from this page: quote only the figures written here. A month or serving that is not listed has no count: say so, never estimate it. A serving marked TOO FEW TO COMPARE is left out of the monthly averages and must not be used for a comparison. Age and gender are noted by appearance by the person counting.' || E'\n'
    || coalesce('The count in the Hub started on ' || to_char(v_first, 'FMDD FMMonth YYYY') || '; earlier figures come from the Google Tracking form.' || E'\n', '')
    || E'\n## Monthly averages: people served, men, women, seniors, by month\n' || coalesce(v_mon, '- No serving has a full count yet.')
    || E'\n\n## Each serving''s count: people served, men, women, age groups, Indigenous, meals\n' || coalesce(v_serv, '- No count yet.')
    || E'\n\n## Perceived race or ethnicity of the people served (asked on the count since 6 December 2026)\n' || coalesce(v_eth, '- No answers yet.')
    || E'\n\n## Needs people told the community leads about, in Conversations, over the last 12 months\n' || coalesce(v_need, '- No conversations recorded yet.');
  insert into public.hub_knowledge (slug, title, body, source, updated_at)
  values ('program-data', 'Program data: who we serve (the count, by serving and by month)', v_body, 'pb_knowledge_refresh: rebuilt from pb_tally and pb_conversations', now())
  on conflict (slug) do update set title = excluded.title, body = excluded.body, source = excluded.source, updated_at = now();
  return v_body;
end $fn$;
revoke all on function public.pb_knowledge_refresh() from public, anon, authenticated;
grant execute on function public.pb_knowledge_refresh() to service_role;
comment on function public.pb_knowledge_refresh() is 'Program Builder (wave369): rebuilds the hub_knowledge page program-data from the count (pb_tally) and Conversations (pb_conversations): each serving''s count, monthly averages (servings with 10 or more counted), ethnicity and needs. Ask the Hub reads it as organization knowledge, so its answers on program data quote figures worked out here. Run hourly by the cron job wa-program-data-knowledge. Anonymous counts only.';
select cron.schedule('wa-program-data-knowledge', '23 * * * *', $c$select public.pb_knowledge_refresh()$c$);
select public.pb_knowledge_refresh() as the_page_ask_the_hub_reads;
