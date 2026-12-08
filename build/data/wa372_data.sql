-- 07/12/26 - wave372, the data side (applied by Claude on 07/12/26; kept here for the record, safe to run again).
-- From the Program Development meeting of 7 December: the count stops asking Indigenous yes or no, the briefings
-- gain what the team raised, and the two test entries on the 13 December serving are cleared.

-- 1. A copy of the role guides before the change.
create table if not exists public.volunteer_role_guides_bak_wa372 as select * from public.volunteer_role_guides;
alter table public.volunteer_role_guides_bak_wa372 enable row level security;

-- 2. The three functions, each changed in one place (nothing runs unless the old words are found exactly once).
do $w372$
declare d text; n text;
begin
  -- pb_form_save: Indigenous yes/no keeps its fixed list but can be switched off
  d := pg_get_functiondef('public.pb_form_save'::regproc);
  if position('core ? k and k <> ''bg'' then true' in d) = 0 then
    n := replace(d, '''active'', case when core ? k then true else', '''active'', case when core ? k and k <> ''bg'' then true else');
    if n = d then raise exception 'pb_form_save: the line was not found'; end if;
    execute n;
  end if;
  -- pb_dashboard: Indigenous also counts the ethnicity answer; the ethnicity answers get their own tally
  d := pg_get_functiondef('public.pb_dashboard'::regproc);
  if position('''eth'', coalesce(' in d) = 0 then
    n := replace(d, 'from (select coalesce(background, ''unknown'') k, count(*) n from ta group by 1) z), ''{}''::jsonb),',
      'from (select coalesce(nullif(background, ''unknown''), case when extra->>''eth'' = ''indigenous'' then ''indigenous'' when extra->>''eth'' is not null and extra->>''eth'' <> ''unknown'' then ''non_indigenous'' end, ''unknown'') k, count(*) n from ta group by 1) z), ''{}''::jsonb),   /* wave372 */
      ''eth'', coalesce((select jsonb_object_agg(k, n) from (select extra->>''eth'' k, count(*) n from ta where extra->>''eth'' is not null group by 1) z), ''{}''::jsonb),');
    if n = d then raise exception 'pb_dashboard: the line was not found'; end if;
    execute n;
  end if;
  -- pb_knowledge_refresh (what Ask the Hub reads): the same rule for Indigenous
  d := pg_get_functiondef('public.pb_knowledge_refresh'::regproc);
  if position('extra->>''eth'' = ''indigenous''' in d) = 0 then
    n := replace(d, 'count(*) filter (where background = ''indigenous'') as ind', 'count(*) filter (where background = ''indigenous'' or extra->>''eth'' = ''indigenous'') as ind');
    if n = d then raise exception 'pb_knowledge_refresh: the line was not found'; end if;
    execute n;
  end if;
end $w372$;
-- 3. The count: Indigenous yes/no off the form (it stays in the definition, switched off).
update public.pb_forms set def = jsonb_set(def, '{fields}', (select jsonb_agg(case when f->>'k' = 'bg' then f || '{"active": false}'::jsonb else f end order by i) from jsonb_array_elements(def->'fields') with ordinality x(f, i))),
  updated_at = now(), updated_by = 'wave372'
where key = 'count' and exists (select 1 from jsonb_array_elements(def->'fields') f where f->>'k' = 'bg' and coalesce((f->>'active')::boolean, true));

-- 4. The briefings (each only if it is not there yet).
update public.volunteer_role_guides set
  expect_en = expect_en[1:1] || array['Wear your Welfare Avenue pinny for the whole serving, and so does anyone counting or having conversations: people should see who to talk to.', 'Bring other volunteers into the conversations: the more of us who listen, the more we learn.'] || expect_en[2:],
  expect_fr = expect_fr[1:1] || array['Portez votre dossard Welfare Avenue pendant tout le service, comme toute personne qui compte ou mène des conversations : les gens doivent voir à qui parler.', 'Invitez d''autres bénévoles à prendre part aux conversations : plus nous sommes nombreux à écouter, plus nous apprenons.'] || expect_fr[2:],
  updated_at = now(), updated_by = 'wave372'
where role = 'community_debrief' and not exists (select 1 from unnest(expect_en) x where x like 'Wear your Welfare Avenue pinny%');
update public.volunteer_role_guides set
  expect_en = expect_en || array['Wear your Welfare Avenue pinny for the whole serving, so people know who to talk to.'],
  expect_fr = expect_fr || array['Portez votre dossard Welfare Avenue pendant tout le service, pour que les gens sachent à qui parler.'],
  updated_at = now(), updated_by = 'wave372'
where role = 'community_talker' and not exists (select 1 from unnest(expect_en) x where x like 'Wear your Welfare Avenue pinny%');
update public.volunteer_role_guides set
  expect_en = array_replace(expect_en[1:1] || array['Before you leave the storage unit, check that the clothing is in the car.'] || expect_en[2:3] || array['Ask one volunteer to look out for elderly people and people with a disability in the line, and to bring their meal to them if that helps.'] || expect_en[4:],
    'Your survey opens on this page after the serving; remind the volunteers that theirs comes by text.', 'Your survey opens on this page after the serving; remind the volunteers that theirs is on their own page and in the WhatsApp group.'),
  expect_fr = array_replace(expect_fr[1:1] || array['Avant de quitter l''entrepôt, vérifiez que les vêtements sont dans la voiture.'] || expect_fr[2:3] || array['Demandez à une ou un bénévole de veiller sur les personnes âgées ou en situation de handicap dans la file, et de leur apporter leur repas si cela aide.'] || expect_fr[4:],
    'Votre sondage ouvre sur cette page après le service; rappelez aux bénévoles que le leur arrive par texto.', 'Votre sondage ouvre sur cette page après le service; rappelez aux bénévoles que le leur est sur leur propre page et dans le groupe WhatsApp.'),
  updated_at = now(), updated_by = 'wave372'
where role = 'team_leader' and not exists (select 1 from unnest(expect_en) x where x like 'Before you leave the storage unit%');
update public.volunteer_role_guides set
  expect_en = array_replace(expect_en, 'After the serving we text you a two-minute survey: it helps us get better.', 'After the serving, fill in the two-minute survey on this page or from the link in the WhatsApp group: it helps us get better.'),
  expect_fr = array_replace(expect_fr, 'Après le service, nous vous textons un sondage de deux minutes : il nous aide à nous améliorer.', 'Après le service, remplissez le sondage de deux minutes sur cette page ou à partir du lien dans le groupe WhatsApp : il nous aide à nous améliorer.'),
  updated_at = now(), updated_by = 'wave372'
where role = 'server' and 'After the serving we text you a two-minute survey: it helps us get better.' = any (expect_en);

-- 5. The two test entries on the 13 December serving (made by Steel through a count link on 3 December, before any serving).
--    To put them back: insert into public.pb_tally (id, event_id, served_on, city, age_group, sex, background, meal, source, by_name, client_id, link_code, recorded_at, extra) values
--      (8463, 28, '2026-12-13', 'Montreal', 'child', 'woman', 'indigenous', 'standard', 'hub', 'Steel (link)', 'cmx89wfxhm7ic0v', '46485a66e1c94d31a6b48c8b2f87cdb4', '2026-12-04T00:56:27.774585+00:00', '{"also":["resource_guide"]}'),
--      (8464, 28, '2026-12-13', 'Montreal', 'youth', 'woman', 'non_indigenous', 'special', 'hub', 'Steel (link)', 'cmx89wkwxf4t37o', '46485a66e1c94d31a6b48c8b2f87cdb4', '2026-12-04T00:56:34.170145+00:00', '{"also":["hygiene_kit"]}');
delete from public.pb_tally where id in (8463, 8464) and event_id = 28 and by_name = 'Steel (link)';
