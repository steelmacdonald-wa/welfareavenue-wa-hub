-- 07/12/26 - wave370, undo (only if needed): puts the two pages back. The database changes can stay.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wc370_0$    if (fn === 'pb_link_get' || fn === 'pb_link_survey_get') return [fn, body];
    if (fn === 'volunteer_survey_submit') return ['pb_link_survey_submit', { p_code: c, p_roster: Number(S.fl.who) || 0, p: (body && body.p) || {} }];   /* wave370 */
$wc370_0$,
          $wc370_1$    if (fn === 'pb_link_get') return [fn, body];
$wc370_1$],
    array[$wc370_2$      if (r.body.kind === 'survey') return;   /* wave370: nothing to load until they tap their name */
      if (r.body.kind === 'count') tallyLoad(); else talkLoad();
$wc370_2$,
          $wc370_3$      if (r.body.kind === 'count') tallyLoad(); else talkLoad();
$wc370_3$],
    array[$wc370_4$  /* ---------- wave370 (07/12/26): the survey on one link per serving ----------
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
$wc370_4$,
          $wc370_5$  function formPaint() {
$wc370_5$],
    array[$wc370_6$    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';
    if (I.kind === 'survey') { surveyLinkPaint(I, fr); return; }   /* wave370 */
    var nmEl = document.getElementById('flName')$wc370_6$,
          $wc370_7$    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';
    var nmEl = document.getElementById('flName')$wc370_7$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'c/index.html';
  v_md5 := md5(v);
  if v_md5 = 'a4a35d5a802be60c690736a2d1f707bf' then raise notice 'c/index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '3e33abf153990edbb2f53abbea7bb0e1' then raise exception 'Nothing was changed: the live c/index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of c/index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> 'a4a35d5a802be60c690736a2d1f707bf' or octet_length(v) <> 218129 then raise exception 'Nothing was changed: the edited c/index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in c/index.html.'; end if;
  len := length(v); chunk := ceil(len / 1.0);
  for i in 1 .. 1 loop
    update public.site_files set content = substr(v, pos, case when i = 1 then len else chunk end), updated_at = now() where path = 'c/index.html' and part = i;
    if not found then raise exception 'site_files part % of c/index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'c/index.html';
  if v_md5 <> 'a4a35d5a802be60c690736a2d1f707bf' then raise exception 'post-check failed for c/index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'c/index.html', 'wave370 undo', '3e33abf153990edbb2f53abbea7bb0e1', 'a4a35d5a802be60c690736a2d1f707bf', 'Claude (for Steel, 07/12/26)');
end $rel$;
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wi370_0$      + '<div class="w368r"><div class="w368n"><b>Volunteer survey</b><span>Every other volunteer, on their own page an hour after the serving starts, or from the one link below: post it in the serving\u2019s WhatsApp group and each person taps their name</span></div><div class="w368a">' + (L && L.survey ? '<button type="button" class="w368b gold" data-w368copy="' + E(L.survey) + '">Copy the survey link for everyone</button>' : '') + '</div></div>'$wi370_0$,
          $wi370_1$      + '<div class="w368r"><div class="w368n"><b>Volunteer survey</b><span>Every other volunteer, on their own page an hour after the serving starts</span></div></div>'$wi370_1$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '67fb2b58b94737f6d6431f807c533872' then raise notice 'index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '75a15cee11bbb1e9034c09a01ca44586' then raise exception 'Nothing was changed: the live index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '67fb2b58b94737f6d6431f807c533872' or octet_length(v) <> 9536480 then raise exception 'Nothing was changed: the edited index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in index.html.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % of index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '67fb2b58b94737f6d6431f807c533872' then raise exception 'post-check failed for index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave370 undo', '75a15cee11bbb1e9034c09a01ca44586', '67fb2b58b94737f6d6431f807c533872', 'Claude (for Steel, 07/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;
