do $gate$
declare v_live text; v_new text; n int; r record;
begin
  select md5(string_agg(content, '' order by part)) into v_live from public.site_files where path = 'index.html';
  if v_live <> 'd19cedf732d019378bd7ed9282df818d' then raise exception 'the live page changed (%): rebuild on it first', v_live; end if;
  execute 'drop table if exists public.site_files_bak_wa465';
  execute 'create table public.site_files_bak_wa465 as select path, part, content, updated_at from public.site_files where path = ''index.html''';
  execute 'alter table public.site_files_bak_wa465 enable row level security';
  for r in select * from (values
    (1, $o0$  var REPLY_P = 0.55;
  var S = { owner: null, ownerAt: 0,$o0$, $n0$  var REPLY_P = 0.7;   /* wave465: fewer emails offered that are not the person's to answer (was 0.55) */
  var S = { multi: false, picked: {}, owner: null, ownerAt: 0,$n0$),
    (1, $o1$    var o = S.owner; if (!o) return '';
    var nr = toReply().length, nt = forTeam().length, ns = sortedToday().length;$o1$, $n1$    var o = S.owner; if (!o) return '';
    if (window.w465) return window.w465.card({ owner: o, reply: toReply(), team: forTeam().length, ago: ago });   /* wave465: Waiting on you */
    var nr = toReply().length, nt = forTeam().length, ns = sortedToday().length;$n1$),
    (1, $o2$openSheet(tab0); return; }$o2$, $n2$openSheet(tab0, el.getAttribute('data-w170gid') || null); return; }$n2$),
    (1, $o3$    return '<button type="button" class="w170it' + (S.sel === x.gmail_id ? ' on' : '') + (done ? ' dim' : '') + '" data-w170sel="' + E(x.gmail_id) + '">$o3$, $n3$    if (S.multi && !done) return '<button type="button" class="w170it w465pk' + (S.picked[x.gmail_id] ? ' on' : '') + '" data-w465pick="' + E(x.gmail_id) + '" aria-pressed="' + (S.picked[x.gmail_id] ? 'true' : 'false') + '"><span class="w465cb" aria-hidden="true"></span><span class="tx"><b>' + E(who) + '</b><span class="s">' + E(x.subject || '(no subject)') + '</span><span class="m"><span>' + E(ago(x.received_at)) + '</span>' + chips.join('') + '</span></span></button>';   /* wave465: picking several */
    return '<button type="button" class="w170it' + (S.sel === x.gmail_id ? ' on' : '') + (done ? ' dim' : '') + '" data-w170sel="' + E(x.gmail_id) + '">$n3$),
    (1, $o4$  function listHtml() {
    if (S.tab !== 'reply' && S.tab !== 'team') return '';$o4$, $n4$  /* wave465: several emails at once. The bar above the list: Select several, then Select all, how many, the action, Cancel */
  function open465(list) { return list.filter(function (x) { return S.tab === 'reply' ? !x.reply_state : !x.team_state; }); }
  function bar465(list) {
    var open = open465(list); if (open.length < 2) return '';
    var n = open.filter(function (x) { return S.picked[x.gmail_id]; }).length, act = S.tab === 'reply' ? 'No reply needed' : 'Keep with me';
    if (!S.multi) return '<div class="w465bar"><span>' + open.length + ' waiting</span><button type="button" class="w170lnk" data-w465multi="1">Select several</button></div>';
    return '<div class="w465bar on"><button type="button" class="w170lnk" data-w465all="1">' + (n === open.length ? 'Select none' : 'Select all') + '</button><span>' + n + ' selected</span><button type="button" class="w170btn sm" data-w465go="1"' + (n && !S.busy.bulk ? '' : ' disabled') + '>' + (S.busy.bulk ? 'Working\u2026' : act) + '</button><button type="button" class="w170lnk" data-w465multi="0">Cancel</button></div>';
  }
  function bulk465() {
    var tab = S.tab, what = tab === 'reply' ? 'reply_dismiss' : 'team_dismiss', patch = tab === 'reply' ? { reply_state: 'dismissed' } : { team_state: 'dismissed' };
    var ids = Object.keys(S.picked); if (!ids.length || S.busy.bulk) return;
    S.busy.bulk = true; render(); var ok = 0, bad = 0;
    var step = function (i) {
      if (i >= ids.length) { S.busy.bulk = false; S.multi = false; S.picked = {}; var l = listFor(S.tab); S.sel = !phone() && l.length ? l[0].gmail_id : null; T(ok + (tab === 'reply' ? ' marked no reply needed' : ' kept with you') + (bad ? ', ' + bad + ' not saved' : '')); render(); ensureDetail(); paintCard(); return; }
      fn({ action: 'done', gmail_id: ids[i], what: what }).then(function () { patchRow(ids[i], patch); ok++; }, function () { bad++; }).then(function () { step(i + 1); });
    };
    step(0);
  }
  function listHtml() {
    if (S.tab !== 'reply' && S.tab !== 'team') return '';$n4$),
    (1, $o5$">' + (S.rows === null ? '<div class="w170empty">Loading your inbox\u2026</div>' : (list.length ? list.map(itemHtml).join('') : empty))$o5$, $n5$">' + (S.rows === null ? '' : bar465(list)) + (S.rows === null ? '<div class="w170empty">Loading your inbox\u2026</div>' : (list.length ? list.map(itemHtml).join('') : empty))$n5$),
    (1, $o6$S.tab = el.getAttribute('data-w170tab'); S.showDone = false;$o6$, $n6$S.tab = el.getAttribute('data-w170tab'); S.showDone = false; S.multi = false; S.picked = {};$n6$),
    (1, $o7$    if ((el = t.closest('[data-w170done]'))) { e.preventDefault(); S.showDone = !S.showDone; render(); return; }$o7$, $n7$    if ((el = t.closest('[data-w465multi]'))) { e.preventDefault(); S.multi = el.getAttribute('data-w465multi') === '1'; S.picked = {}; render(); return; }
    if ((el = t.closest('[data-w465pick]'))) { e.preventDefault(); var g5 = el.getAttribute('data-w465pick'); if (S.picked[g5]) delete S.picked[g5]; else S.picked[g5] = true; var sc5 = document.querySelector('#w170sheet .w170list'), y5 = sc5 ? sc5.scrollTop : 0; render(); sc5 = document.querySelector('#w170sheet .w170list'); if (sc5) sc5.scrollTop = y5; return; }
    if ((el = t.closest('[data-w465all]'))) { e.preventDefault(); var o5 = open465(listFor(S.tab)), a5 = o5.length && o5.every(function (x) { return S.picked[x.gmail_id]; }); S.picked = {}; if (!a5) o5.forEach(function (x) { S.picked[x.gmail_id] = true; }); render(); return; }
    if ((el = t.closest('[data-w465go]'))) { e.preventDefault(); bulk465(); return; }
    if ((el = t.closest('[data-w170done]'))) { e.preventDefault(); S.showDone = !S.showDone; render(); return; }$n7$),
    (1, $o8$  function refreshCard(force) {
$o8$, $n8$  window.w170paint = function () { try { var el0 = document.getElementById('w170card'); if (el0) el0.__h = ''; paintCard(); } catch (e0) { /* fine */ } };   /* wave465: its block draws the card again once it has loaded */
  function refreshCard(force) {
$n8$),
    (1, $o9$</script>
</body>
</html>
$o9$, $n9$</script>
<!-- WA v465 (29/12/26, Steel: "make that home card really really good ... highlight the important emails that people should get to, and
     maybe put it above the apps card ... next to their tasks"; "click no reply needed on multiple ones at the same time"; the top two or
     three recent Drive files on Home): Home's inbox card becomes Waiting on you: the three emails that most need the person, each one
     opening the reply tool on that email, then their recent files. It sits beside Up next, above the apps. In the inbox, Select several
     marks many emails No reply needed (or Keep with me) at once. The card's words and the list's bar are drawn by wave170, which calls
     the helper here and falls back to its old card without it. Source: design/w465. -->
<style id="w465css">
#mypage.w272 #mpBody > #w170card{background:rgba(16,63,57,.05);border:0;box-shadow:none;border-radius:18px;padding:16px 18px 14px;margin:0;box-sizing:border-box;}
@media (min-width:901px){
#mypage.w272 #mpBody:has(> #w170card) > #w170card{order:7;grid-column:2;align-self:stretch;}
#mypage.w272 #mpBody:has(> #w170card) > #w272apps{order:8;}
#mypage.w272 #mpBody:has(> #w170card):has(> #w272apps) > #w272next{grid-row:span 2;}
#mypage.w272 #mpBody:has(> #w170card) > #w112wrap{order:9;}
#mypage.w272 #mpBody:has(> #w170card) > #w180card{order:10;}
#mypage.w272 #mpBody:has(> #w170card) > #w219card{order:11;}
#mypage.w272 #mpBody:has(> #w170card) > #w166lead{order:12;}
}
@media (max-width:900px){#mypage.w272 #mpBody > #w170card{order:7;}#mypage.w272 #mpBody:has(> #w170card) > #w272apps{order:8;}#mypage.w272 #mpBody:has(> #w170card) > #w112wrap{order:9;}#mypage.w272 #mpBody:has(> #w170card) > #w180card{order:10;}#mypage.w272 #mpBody:has(> #w170card) > #w219card{order:11;}#mypage.w272 #mpBody:has(> #w170card) > #w166lead{order:12;}}
#w170card .w465hd{display:flex;align-items:baseline;gap:10px;margin:0 0 10px;}
#w170card .w465hd h3{margin:0;font:500 22px/1.05 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.01em;text-transform:uppercase;color:#103F39;}
#w170card .w465hd .n{font:600 13px/1 "Space Grotesk",sans-serif;color:#8a6512;background:rgba(220,165,39,.18);border-radius:999px;padding:4px 9px;}
#w170card .w465hd .all{margin-left:auto;border:0;background:none;padding:6px 0;cursor:pointer;font:600 13px/1 "Space Grotesk",sans-serif;color:#103F39;}
#w170card .w465rows{list-style:none;margin:0;padding:0;display:grid;gap:6px;}
#w170card .w465row{width:100%;display:flex;align-items:center;gap:11px;border:0;background:#FFFAF2;border-radius:14px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;min-height:56px;box-shadow:0 1px 0 rgba(16,63,57,.06);transition:transform .16s cubic-bezier(.23,1,.32,1),background .16s cubic-bezier(.23,1,.32,1);}
#w170card .w465row:active{transform:scale(.985);}
#w170card .w465row:focus-visible,#w170card .w465hd .all:focus-visible,#w170card .w465ft button:focus-visible,#w170card .w465file:focus-visible{outline:2px solid #DCA527;outline-offset:2px;}
#w170card .w465row .av{flex:0 0 34px;height:34px;border-radius:50%;background:#103F39;color:#FFFAF2;display:grid;place-items:center;font:700 12px/1 "Space Grotesk",sans-serif;}
#w170card .w465row.top .av{background:#DCA527;color:#1F201E;}
#w170card .w465row .tx{min-width:0;flex:1;display:grid;gap:2px;}
#w170card .w465row .tx b{font-weight:600;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#w170card .w465row .tx .s{font-size:13px;color:rgba(31,32,30,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#w170card .w465row .t{flex:none;font-size:12px;color:rgba(31,32,30,.6);white-space:nowrap;}
#w170card .w465row .t.late{color:#B3402F;font-weight:600;}
#w170card .w465calm{margin:0;padding:14px 12px;border-radius:14px;background:#FFFAF2;font-size:14px;color:rgba(31,32,30,.72);}
#w170card .w465calm b{display:block;color:#103F39;font-weight:600;margin-bottom:2px;}
#w170card .w465ft{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;font-size:12px;color:rgba(31,32,30,.6);}
#w170card .w465ft button{border:0;background:rgba(16,63,57,.08);border-radius:999px;padding:7px 12px;cursor:pointer;font:600 12.5px/1 "Space Grotesk",sans-serif;color:#103F39;min-height:32px;}
#w170card .w465ft .when{margin-left:auto;}
#w170card .w465fh{margin:14px 0 8px;font:600 11px/1 "Space Grotesk",sans-serif;letter-spacing:.09em;text-transform:uppercase;color:rgba(31,32,30,.6);}
#w170card .w465files{display:grid;gap:4px;}
#w170card .w465file{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:12px;color:inherit;text-decoration:none;font-size:13.5px;min-width:0;}
#w170card .w465file img{width:16px;height:16px;flex:none;}
#w170card .w465file span{min-width:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#w170card .w465file small{flex:none;font-size:12px;color:rgba(31,32,30,.6);}
#w170sheet .w465bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 6px 10px;font-size:12.5px;color:rgba(31,32,30,.66);}
#w170sheet .w465bar > span{margin-right:auto;}
#w170sheet .w465bar.on{position:sticky;top:-10px;z-index:2;background:#F4F2EA;padding:10px 6px;margin:-10px 0 4px;border-bottom:1px solid #E7E2D6;}
#w170sheet .w465bar .w170btn[disabled]{opacity:.45;cursor:default;}
#w170sheet .w170it.w465pk .w465cb{flex:0 0 22px;height:22px;border-radius:50%;border:2px solid rgba(16,63,57,.35);box-sizing:border-box;align-self:center;margin:0 6px 0 2px;display:grid;place-items:center;transition:background .14s ease,border-color .14s ease;}
#w170sheet .w170it.w465pk.on .w465cb{background:#103F39;border-color:#103F39;}
#w170sheet .w170it.w465pk.on .w465cb::after{content:'';width:9px;height:5px;border-left:2px solid #FFFAF2;border-bottom:2px solid #FFFAF2;transform:rotate(-45deg) translateY(-1px);}
@media (hover:hover) and (pointer:fine){#w170card .w465row:hover{background:#fff;}#w170card .w465file:hover{background:rgba(16,63,57,.07);}#w170card .w465ft button:hover{background:rgba(16,63,57,.14);}}
@media (prefers-reduced-motion:reduce){#w170card .w465row{transition:none;}#w170card .w465row:active{transform:none;}}
</style>
<script>
(function () {
  if (window.w465) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ini(n, em) { var p = String(n || em || '?').replace(/[<>"]/g, '').trim().split(/[\s@._-]+/).filter(Boolean); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase(); }
  function outside(x) { return !/@welfareavenue\.com$/i.test(String(x.from_email || '')); }
  function days(iso) { var t = new Date(iso).getTime(); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 86400000); }
  var F = { at: 0, list: null, busy: false };
  function filesHtml() {
    if (!F.list || !F.list.length) return '';
    return '<h4 class="w465fh">Recent files</h4><div class="w465files">' + F.list.slice(0, 3).map(function (f) {
      return '<a class="w465file" href="' + esc(f.webViewLink || '#') + '" target="_blank" rel="noopener">' + (f.iconLink ? '<img src="' + esc(f.iconLink) + '" alt="">' : '') + '<span>' + esc(f.name) + '</span><small>' + esc(String(f.modifiedTime || '').slice(5, 10).replace('-', '/')) + '</small></a>'; }).join('') + '</div>';
  }
  function loadFiles() {
    if (F.busy || Date.now() - F.at < 600000) return; F.busy = true;
    try {
      Promise.resolve(db.functions.invoke('hub-connect', { body: { action: 'drive_recent', limit: 3 } })).then(function (r) {
        F.busy = false; F.at = Date.now(); F.list = (r && !r.error && r.data && r.data.files) || [];
        if (window.w170paint) window.w170paint(); else { var box = document.getElementById('w465files'); if (box) box.innerHTML = filesHtml(); }
      }, function () { F.busy = false; F.at = Date.now(); F.list = []; });
    } catch (e) { F.busy = false; F.at = Date.now(); }
  }
  /* Home's card: c = { owner, reply: [rows], team: n, ago: fn } */
  function card(c) {
    var rows = (c.reply || []).slice().sort(function (a, b) {
      var sa = (outside(a) ? 2 : 0) + Number(a.reply_p || 0), sb = (outside(b) ? 2 : 0) + Number(b.reply_p || 0);
      return sb - sa || String(b.received_at || '').localeCompare(String(a.received_at || '')); });
    var n = rows.length, top = rows.slice(0, 3);
    var h = '<div class="w465hd"><h3>Waiting on you</h3>' + (n ? '<span class="n">' + n + '</span><button type="button" class="all" data-w170open="reply">See all</button>' : '') + '</div>';
    if (n) h += '<ul class="w465rows">' + top.map(function (x) {
      var d = days(x.received_at), who = x.from_name || x.from_email || 'Someone';
      return '<li><button type="button" class="w465row' + (outside(x) ? ' top' : '') + '" data-w170open="reply" data-w170gid="' + esc(x.gmail_id) + '" title="Open and reply"><span class="av" aria-hidden="true">' + esc(ini(x.from_name, x.from_email)) + '</span><span class="tx"><b>' + esc(who) + '</b><span class="s">' + esc(x.subject || '(no subject)') + '</span></span><span class="t' + (d >= 3 ? ' late' : '') + '">' + esc(d >= 3 ? 'waiting ' + d + ' days' : c.ago(x.received_at)) + '</span></button></li>'; }).join('') + '</ul>';
    else h += '<p class="w465calm"><b>You\u2019re all caught up</b>Nobody is waiting on a reply from you.</p>';
    h += '<div class="w465ft">' + (c.team ? '<button type="button" data-w170open="team">' + c.team + ' for a team</button>' : '') + '<button type="button" data-w170open="' + (n ? 'reply' : 'sorted') + '">Open your inbox</button>'
      + (c.owner && c.owner.last_error ? '<span class="when" style="color:#B3402F">the last check stopped</span>' : (c.owner && c.owner.last_sort_at ? '<span class="when">checked ' + esc(c.ago(c.owner.last_sort_at)) + '</span>' : '')) + '</div>';
    h += '<div id="w465files">' + filesHtml() + '</div>';
    loadFiles();
    return h;
  }
  window.w465 = { v: 465, card: card };
  /* a card drawn before this block ran is drawn again as Waiting on you */
  try { if (window.w170paint && document.getElementById('w170card') && !document.querySelector('#w170card .w465hd')) window.w170paint(); } catch (e) { /* fine */ }
})();
</script>
</body>
</html>
$n9$)
  ) as t(cnt, old, new) loop
    select coalesce(sum((length(content) - length(replace(content, r.old, ''))) / length(r.old)), 0) into n from public.site_files where path = 'index.html';
    if n <> r.cnt then raise exception 'an edit was found % times, expected %: %', n, r.cnt, left(r.old, 40); end if;
    update public.site_files set content = replace(content, r.old, r.new), updated_at = now() where path = 'index.html' and position(r.old in content) > 0;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> '8ac0fe697ba117ab6cd6aea67787f897' then raise exception 'the patched page is % and not the tested build', v_new; end if;
  perform public.call_edge('host-sync', '{}'::jsonb);
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'wave465', 'index.html', 'd19cedf732d019378bd7ed9282df818d', '8ac0fe697ba117ab6cd6aea67787f897 wave465: Waiting on you on Home, several emails at once in the inbox, recent files', 'Claude (Steel, 29/12/26)');
end $gate$;
