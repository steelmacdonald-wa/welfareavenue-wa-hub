-- 07/12/26 - wave372: the count without Indigenous yes or no, the briefing additions, the role ticks before Confirm, and the two test entries cleared. Run once (safe to run again).
-- A good run ends with live_md5 ad800c7477d6290bcdb39ff713b2ddcf and c_md5 baf81328ec98a0c6ace80458a70d9a6a.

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

do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wc372_0$      ruleNeed: 'Please tick the box first: it’s how we keep every serving covered.',$wc372_0$,
          $wc372_1$      roleBox_cook: 'If I can no longer cook, I’ll tell the team as early as I can, so someone else can take my dish.', roleBox_driver: 'Driving is a critical role: without a driver, the food doesn’t arrive. If anything changes, I’ll tell the team right away.', roleBox_lead: 'I’ll wear my Welfare Avenue pinny for the whole serving, so people know who to talk to.', roleNeed: 'Please tick the box about your role first.',
      ruleNeed: 'Please tick the box first: it’s how we keep every serving covered.',$wc372_1$],
    array[$wc372_2$      ruleNeed: 'Veuillez d’abord cocher la case : c’est ainsi que chaque service reste couvert.',$wc372_2$,
          $wc372_3$      roleBox_cook: 'Si je ne peux plus cuisiner, je préviens l’équipe le plus tôt possible, pour que quelqu’un d’autre prenne mon plat.', roleBox_driver: 'La livraison est un rôle essentiel : sans chauffeur, la nourriture n’arrive pas. Si quelque chose change, je préviens l’équipe tout de suite.', roleBox_lead: 'Je porterai mon dossard Welfare Avenue pendant tout le service, pour que les gens sachent à qui parler.', roleNeed: 'Veuillez d’abord cocher la case sur votre rôle.',
      ruleNeed: 'Veuillez d’abord cocher la case : c’est ainsi que chaque service reste couvert.',$wc372_3$],
    array[$wc372_4$  function ruleHtml() {
$wc372_4$,
          $wc372_5$  /* wave372: the role's own tick (cook, driver, community lead and welcome); '' for the other roles */
  function roleKey() { var r = String(((S.d || {}).role) || '').toLowerCase(); return r === 'cook' ? 'roleBox_cook' : r === 'driver' ? 'roleBox_driver' : (r === 'community_debrief' || r === 'community_talker') ? 'roleBox_lead' : ''; }
  function ruleHtml() {
$wc372_5$],
    array[$wc372_6$      + '<label class="opt"><input type="checkbox" id="rule4"' + (S.rule4 ? ' checked' : '') + '><span>' + E(ruleWords('ruleBox')) + '</span></label></div>';$wc372_6$,
          $wc372_7$      + (roleKey() ? '<label class="opt"><input type="checkbox" id="role4"' + (S.role4 ? ' checked' : '') + '><span>' + E(t(roleKey())) + '</span></label>' : '')
      + '<label class="opt"><input type="checkbox" id="rule4"' + (S.rule4 ? ' checked' : '') + '><span>' + E(ruleWords('ruleBox')) + '</span></label></div>';$wc372_7$],
    array[$wc372_8$      if (rb) S.rule4 = rb.checked; if (gb) S.guide4 = gb.checked;$wc372_8$,
          $wc372_9$      if (rb) S.rule4 = rb.checked; if (gb) S.guide4 = gb.checked;
      var ob = document.getElementById('role4'); if (ob) S.role4 = ob.checked;$wc372_9$],
    array[$wc372_10$      if (gb && !S.guide4) { cerr(t('guideNeed')); return; }$wc372_10$,
          $wc372_11$      if (gb && !S.guide4) { cerr(t('guideNeed')); return; }
      if (ob && !S.role4) { cerr(t('roleNeed')); return; }$wc372_11$],
    array[$wc372_12$guide_read: att === 'yes' && S.guide4 ? true : undefined } })$wc372_12$,
          $wc372_13$guide_read: att === 'yes' && S.guide4 ? true : undefined, role_ok: att === 'yes' && S.role4 ? true : undefined } })$wc372_13$],
    array[$wc372_14$    if (el.id === 'rule4' || el.id === 'guide4') {$wc372_14$,
          $wc372_15$    if (el.id === 'rule4' || el.id === 'guide4' || el.id === 'role4') {$wc372_15$],
    array[$wc372_16$      + row('bg', 'tBg', [['indigenous', 'ind'], ['non_indigenous', 'non']])
      + row('meal', 'tMeal',$wc372_16$,
          $wc372_17$      + row('meal', 'tMeal',$wc372_17$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'c/index.html';
  v_md5 := md5(v);
  if v_md5 = 'baf81328ec98a0c6ace80458a70d9a6a' then raise notice 'c/index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '8ae35e0773f70acbecf9c047bdc40775' then raise exception 'Nothing was changed: the live c/index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of c/index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> 'baf81328ec98a0c6ace80458a70d9a6a' or octet_length(v) <> 225683 then raise exception 'Nothing was changed: the edited c/index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in c/index.html.'; end if;
  len := length(v); chunk := ceil(len / 1.0);
  for i in 1 .. 1 loop
    update public.site_files set content = substr(v, pos, case when i = 1 then len else chunk end), updated_at = now() where path = 'c/index.html' and part = i;
    if not found then raise exception 'site_files part % of c/index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'c/index.html';
  if v_md5 <> 'baf81328ec98a0c6ace80458a70d9a6a' then raise exception 'post-check failed for c/index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'c/index.html', 'wave372 release', '8ae35e0773f70acbecf9c047bdc40775', 'baf81328ec98a0c6ace80458a70d9a6a', 'Claude (for Steel, 07/12/26)');
end $rel$;
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wi372_0$  var BG = { indigenous: 'Indigenous', non_indigenous: 'Not Indigenous', unknown: 'Not noted' };
  var MEAL = { standard: 'Standard meal', special: 'Special request' };$wi372_0$,
          $wi372_1$  var BG = { indigenous: 'Indigenous', non_indigenous: 'Not Indigenous', unknown: 'Not noted' };
  var ETH = { white: 'White', black: 'Black', east_asian: 'East/Southeast Asian', south_asian: 'South Asian', mena: 'Middle Eastern/North African', latino: 'Latino', indigenous: 'Indigenous', mixed: 'Mixed/Multiple', unknown: 'Unknown' };   /* wave372: the count's question since 06/12/26 */
  var MEAL = { standard: 'Standard meal', special: 'Special request' };$wi372_1$],
    array[$wi372_2$      + '<div class="pb-card"><h3>Indigenous</h3>' + bars(pe.background, BG) + '</div>'
      + '<div class="pb-card"><h3>Meals</h3>' + bars(pe.meal, MEAL) + '</div>'$wi372_2$,
          $wi372_3$      + '<div class="pb-card"><h3>Indigenous</h3>' + bars(pe.background, BG) + '</div>'
      + (pe.eth && Object.keys(pe.eth).length ? '<div class="pb-card"><h3>Perceived race/ethnicity</h3>' + bars(pe.eth, ETH) + '</div>' : '')   /* wave372 */
      + '<div class="pb-card"><h3>Meals</h3>' + bars(pe.meal, MEAL) + '</div>'$wi372_3$],
    array[$wi372_4$        + '<input type="text" maxlength="60" value="' + E(f.fr || '') + '" placeholder="En français" data-w365i="' + fi + '.fr"' + dis + ' aria-label="Question in French"></div>'
        + (core ? '<p class="w365n">On every count. The list of choices is fixed (the dashboard and past reports are built on it); the words can change.</p>'
          : '<div class="w365fo"><label><input type="checkbox" data-w365do="active" data-f="' + fi + '"' + (f.active === false ? '' : ' checked') + dis + '> On the form</label>'$wi372_4$,
          $wi372_5$        + '<input type="text" maxlength="60" value="' + E(f.fr || '') + '" placeholder="En français" data-w365i="' + fi + '.fr"' + dis + ' aria-label="Question in French"></div>'
        + (core && f.k === 'bg' ? '<div class="w365fo"><label><input type="checkbox" data-w365do="active" data-f="' + fi + '"' + (f.active === false ? '' : ' checked') + dis + '> On the form</label></div><p class="w365n">Off since 07/12/26: nobody can tell by looking, so Indigenous is now a choice under Perceived race/ethnicity. Earlier counts keep their answers.</p>'   /* wave372 */
          : core ? '<p class="w365n">On every count. The list of choices is fixed (the dashboard and past reports are built on it); the words can change.</p>'
          : '<div class="w365fo"><label><input type="checkbox" data-w365do="active" data-f="' + fi + '"' + (f.active === false ? '' : ' checked') + dis + '> On the form</label>'$wi372_5$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = 'ad800c7477d6290bcdb39ff713b2ddcf' then raise notice 'index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '8e147b1724c2d6a8c750cd784a835c65' then raise exception 'Nothing was changed: the live index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> 'ad800c7477d6290bcdb39ff713b2ddcf' or octet_length(v) <> 9543157 then raise exception 'Nothing was changed: the edited index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in index.html.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % of index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> 'ad800c7477d6290bcdb39ff713b2ddcf' then raise exception 'post-check failed for index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave372 release', '8e147b1724c2d6a8c750cd784a835c65', 'ad800c7477d6290bcdb39ff713b2ddcf', 'Claude (for Steel, 07/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;
