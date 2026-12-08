-- 07/12/26 - wave371: the Forms tab restyled, and the volunteer's page showing one form at a time. Run once.
-- A good run ends with live_md5 8e147b1724c2d6a8c750cd784a835c65 and c_md5 8ae35e0773f70acbecf9c047bdc40775. Pages only: nothing in the data changes.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wc371_0$      st.textContent = '.f368{display:flex;$wc371_0$,
          $wc371_1$      st.textContent = '#app[data-fold] #tally,#app[data-fold] #talk,#app[data-fold] #inv,#app[data-fold] #survey{display:none}#app[data-fold="tally"] #tally,#app[data-fold="talk"] #talk,#app[data-fold="inv"] #inv,#app[data-fold="survey"] #survey{display:block}.f368.cur b{color:#1F201E}.f368.cur{box-shadow:inset 3px 0 0 #DCA527;padding-left:12px}.f368 button.sec368{background:#FFFAF2;color:#103F39;box-shadow:inset 0 0 0 1px rgba(16,63,57,.3)}.f368{display:flex;$wc371_1$],
    array[$wc371_2$      return '<div class="f368' + (i ? '' : ' first') + '"><div><b>' + E(f.t) + '</b><span>' + E(f.p) + '</span></div>'
        + (f.on ? '<button type="button" data-f368="' + f.id + '">' + E(f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '</button>'$wc371_2$,
          $wc371_3$      var cur = !!(S.foldOn && S.fold === f.id);
      return '<div class="f368' + (i ? '' : ' first') + (cur ? ' cur' : '') + '" data-f368row="' + f.id + '"><div><b>' + E(f.t) + '</b><span>' + E(f.p) + '</span></div>'
        + (f.on ? '<button type="button" data-f368="' + f.id + '" data-f368l="' + E(f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '"' + (cur ? ' class="sec368" aria-expanded="true"' : '') + '>' + E(cur ? (fr ? 'Fermer' : 'Close') : f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '</button>'$wc371_3$],
    array[$wc371_4$  function formsHtml() {
    var rows = ''; try { rows = formsRows(); } catch (e) { rows = ''; }$wc371_4$,
          $wc371_5$  function foldSet() {
    var L = formsList().filter(function (f) { return f.on; });
    S.foldOn = L.length >= 2;
    if (!S.foldOn) { app.removeAttribute('data-fold'); return; }
    if (S.fold === undefined || (S.fold && !L.some(function (f) { return f.id === S.fold; }))) S.fold = L[0].id;   /* the first one, open */
    app.setAttribute('data-fold', S.fold || 'none');
  }
  function formsHtml() {
    var rows = ''; try { foldSet(); rows = formsRows(); } catch (e) { rows = ''; app.removeAttribute('data-fold'); }$wc371_5$],
    array[$wc371_6$    if (S.view === 'it') showView('page');
    setTimeout(function () { var el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);$wc371_6$,
          $wc371_7$    var wasIt = S.view === 'it'; if (wasIt) showView('page');
    if (S.foldOn) {
      S.fold = (S.fold === id && !wasIt) ? '' : id;
      app.setAttribute('data-fold', S.fold || 'none');
      var fr = S.lang === 'fr';
      Array.prototype.forEach.call(document.querySelectorAll('[data-f368row]'), function (row) {
        var on = row.getAttribute('data-f368row') === S.fold, bt = row.querySelector('[data-f368]');
        row.classList.toggle('cur', on);
        if (bt) { bt.classList.toggle('sec368', on); bt.textContent = on ? (fr ? 'Fermer' : 'Close') : (bt.getAttribute('data-f368l') || 'Open'); if (on) bt.setAttribute('aria-expanded', 'true'); else bt.removeAttribute('aria-expanded'); }
      });
      if (!S.fold) return;
    }
    setTimeout(function () { var el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);$wc371_7$],
    array[$wc371_8$spotHtml() + tallyHtml() + talkHtml() + invHtml() + surveyHtml() + teaserHtml() + linksHtml() + callHtml();$wc371_8$,
          $wc371_9$spotHtml() + formsHtml() + tallyHtml() + talkHtml() + invHtml() + surveyHtml() + teaserHtml() + linksHtml() + callHtml();$wc371_9$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'c/index.html';
  v_md5 := md5(v);
  if v_md5 = '8ae35e0773f70acbecf9c047bdc40775' then raise notice 'c/index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '3e33abf153990edbb2f53abbea7bb0e1' then raise exception 'Nothing was changed: the live c/index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of c/index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '8ae35e0773f70acbecf9c047bdc40775' or octet_length(v) <> 224113 then raise exception 'Nothing was changed: the edited c/index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in c/index.html.'; end if;
  len := length(v); chunk := ceil(len / 1.0);
  for i in 1 .. 1 loop
    update public.site_files set content = substr(v, pos, case when i = 1 then len else chunk end), updated_at = now() where path = 'c/index.html' and part = i;
    if not found then raise exception 'site_files part % of c/index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'c/index.html';
  if v_md5 <> '8ae35e0773f70acbecf9c047bdc40775' then raise exception 'post-check failed for c/index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'c/index.html', 'wave371 release', '3e33abf153990edbb2f53abbea7bb0e1', '8ae35e0773f70acbecf9c047bdc40775', 'Claude (for Steel, 07/12/26)');
end $rel$;
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wi371_0$und:none;box-shadow:0 0 0 1px rgba(16,63,57,.2);}' + T + ' .pb-tile:first-child b{color:' + GREEN + ';}' + T + ' .pb-tile:first-child span{color:' + MUT + ';}}';
    document.head.appendChild(st);
  }
  function count(el, from, to, tail) {
    var t0 = 0, D = 600;
    function step(t) {
      if (!el.isConnected) retur$wi371_0$,
          $wi371_1$und:none;box-shadow:0 0 0 1px rgba(16,63,57,.2);}' + T + ' .pb-tile:first-child b{color:' + GREEN + ';}' + T + ' .pb-tile:first-child span{color:' + MUT + ';}}'
      /* WA v371 (07/12/26): the Forms tab. Each question a card (gold edge on the one being edited), choices with their ring, switches for On the form and Several choices, Save always within reach. Steel: "The forms tab is really ugly". */
      + "#programs.w369 .w365pills{display:inline-flex;flex-wrap:nowrap;gap:2px;max-width:100%;overflow-x:auto;scrollbar-width:none;padding:3px;margin:0 0 16px;border-radius:12px;background:rgba(16,63,57,.06);}#programs.w369 .w365pills::-webkit-scrollbar{display:none;}#programs.w369 .w365pill{flex:0 0 auto;border:0;background:transparent;color:#103F39;border-radius:9px;padding:8px 14px;font-size:13.5px;font-weight:600;white-space:nowrap;box-shadow:none;transition:background-color 160ms ease,transform 120ms cubic-bezier(0.23, 1, 0.32, 1);}#programs.w369 .w365pill.on{background:#103F39;color:#FFFAF2;}#programs.w369 .w365pill:active{transform:scale(.97);}#programs.w369 .w347c{border:0;border-radius:16px;padding:20px 22px;margin:0 0 16px;box-shadow:0 0 0 1px rgba(16,63,57,.07),0 1px 2px rgba(16,32,29,.05);}#programs.w369 .w347c h3{font:500 20px/1.15 \"Barlow Condensed\",\"Arial Narrow\",Arial,sans-serif;letter-spacing:.3px;margin:0 0 10px;}#programs.w369 .w347m{font-size:13.5px;line-height:1.5;max-width:72ch;}#programs.w369 .w347big b{font-size:clamp(44px,6vw,60px);}#programs.w369 .w347g .r{grid-template-columns:minmax(0,1fr) minmax(60px,96px) 34px;padding:3px 0;}#programs.w369 .w347g .b{height:8px;}#programs.w369 .w347f{position:relative;margin:12px 0 0;padding:16px 18px 12px;border:0;border-radius:14px;background:rgba(16,63,57,.035);transition:box-shadow 160ms ease,background-color 160ms ease;}#programs.w369 .w347f:focus-within{background:#FFFAF2;box-shadow:0 0 0 1px rgba(16,63,57,.16),inset 3px 0 0 #DCA527;}#programs.w369 .w347f.off{opacity:.62;}#programs.w369 .w347fh{margin:0 0 8px;}#programs.w369 .w347c .w347fh input[type=\"text\"]{min-height:44px;padding:8px 2px;border:0;border-bottom:1px solid rgba(16,63,57,.25);border-radius:0;background:transparent;font-size:16px;font-weight:600;}#programs.w369 .w347c .w347fh input[type=\"text\"]:focus{outline:0;border-bottom:2px solid #103F39;padding-bottom:7px;}#programs.w369 .w347n{font-size:12.5px;line-height:1.45;margin:2px 0 8px;}#programs.w369 .w347os{margin:6px 0 2px;}#programs.w369 .w347o{position:relative;padding-left:26px;margin:0 0 4px;}#programs.w369 .w347o::before{content:\"\";position:absolute;left:2px;top:50%;width:14px;height:14px;margin-top:-8px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(16,63,57,.35);}#programs.w369 .w347c .w347o input[type=\"text\"]{min-height:40px;padding:6px 2px;border:0;border-bottom:1px solid transparent;border-radius:0;background:transparent;font-size:14.5px;}#programs.w369 .w347c .w347o input[type=\"text\"]:focus{outline:0;border-bottom:1px solid #103F39;}@media (hover:hover) and (pointer:fine){#programs.w369 .w347c .w347o input[type=\"text\"]:hover{border-bottom-color:rgba(16,63,57,.2);}#programs.w369 .w365pill:not(.on):hover{background:rgba(16,63,57,.07);}}#programs.w369 .w347x{width:36px;height:36px;transition:background-color 160ms ease;}#programs.w369 .w347fo{gap:8px 22px;margin:10px 0 2px;padding-top:10px;border-top:1px solid rgba(16,63,57,.1);}#programs.w369 .w347fo label{min-height:36px;gap:9px;}#programs.w369 .w347fo input[type=\"checkbox\"]{-webkit-appearance:none;appearance:none;position:relative;flex:none;width:38px;height:22px;margin:0;border-radius:999px;background:rgba(16,63,57,.22);cursor:pointer;transition:background-color 160ms ease;}#programs.w369 .w347fo input[type=\"checkbox\"]::before{content:\"\";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#FFFAF2;box-shadow:0 1px 2px rgba(16,32,29,.3);transition:transform 160ms cubic-bezier(0.23, 1, 0.32, 1);}#programs.w369 .w347fo input[type=\"checkbox\"]:checked{background:#103F39;}#programs.w369 .w347fo input[type=\"checkbox\"]:checked::before{transform:translateX(16px);}#programs.w369 .w347fo input[type=\"checkbox\"]:focus-visible{outline:2px solid #DCA527;outline-offset:2px;}#programs.w369 .w347fo .w347lk{margin-left:auto;color:#B3402F;text-decoration:none;}#programs.w369 .w347lk{text-underline-offset:3px;}#programs.w369 .w347ft{position:sticky;bottom:12px;z-index:3;margin:16px -6px 0;padding:12px 14px;border:0;border-radius:14px;background:rgba(255,250,242,.88);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);box-shadow:0 0 0 1px rgba(16,63,57,.1),0 8px 24px rgba(16,32,29,.12);}#programs.w369 .w347b{min-height:42px;padding:0 18px;}@media (max-width:820px){#programs.w369 .w347ft{bottom:calc(76px + env(safe-area-inset-bottom));}}@media (max-width:640px){#programs.w369 .w347o::before{top:20px;margin-top:0;}#programs.w369 .w347c .w347o input[type=\"text\"]:nth-child(2),#programs.w369 .w347c .w347fh input[type=\"text\"]:nth-child(2){min-height:30px;margin-top:-4px;padding-top:2px;font-size:13px;font-weight:400;color:#585B57;}#programs.w369 .w347o{margin-bottom:8px;}}@media (max-width:640px){#programs.w369 .w347c{padding:16px 14px;}#programs.w369 .w347f{padding:14px 12px 10px;}#programs.w369 .w347fo .w347lk{margin-left:0;}}@media (prefers-reduced-motion:reduce){#programs.w369 .w347fo input[type=\"checkbox\"]::before,#programs.w369 .w365pill,#programs.w369 .w347f{transition:none;}}@media (prefers-reduced-transparency:reduce){#programs.w369 .w347ft{background:#FFFAF2;-webkit-backdrop-filter:none;backdrop-filter:none;}}@media print{#programs.w369 .w347ft{position:static;box-shadow:none;}}";
    document.head.appendChild(st);
  }
  function count(el, from, to, tail) {
    var t0 = 0, D = 600;
    function step(t) {
      if (!el.isConnected) retur$wi371_1$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '8e147b1724c2d6a8c750cd784a835c65' then raise notice 'index.html is already done, left as it is.'; return; end if;
  if v_md5 <> '75a15cee11bbb1e9034c09a01ca44586' then raise exception 'Nothing was changed: the live index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '8e147b1724c2d6a8c750cd784a835c65' or octet_length(v) <> 9542319 then raise exception 'Nothing was changed: the edited index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in index.html.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % of index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '8e147b1724c2d6a8c750cd784a835c65' then raise exception 'post-check failed for index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave371 release', '75a15cee11bbb1e9034c09a01ca44586', '8e147b1724c2d6a8c750cd784a835c65', 'Claude (for Steel, 07/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;
