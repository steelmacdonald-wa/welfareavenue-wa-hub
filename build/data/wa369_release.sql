-- 06/12/26 - wave369: Program Builder's look, the numbers, the milestone and the questions for Ask the Hub (release). A good run ends with index.html at 67fb2b58b94737f6d6431f807c533872.
-- It changes only site_files 'index.html', logs one change_log row and asks host-sync to publish. A failed check changes nothing.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$w369_0$      + (P.tab === 'library' || P.tab === 'forms' ? '' : filters()) + '<div id="pbBody">' + body + '</div>';
  }$w369_0$,
          $w369_1$      + (P.tab === 'library' || P.tab === 'forms' ? '' : filters()) + '<div id="pbBody">' + body + '</div>';
    if (window.w369 && w369.enhance) { try { w369.enhance(); } catch (e369) { console.warn('w369', e369); } }   /* WA v369: the look, the numbers and the milestone, in the same frame as the paint; never in the page's way */
  }$w369_1$],
    array[$w369_2$    var tiles = [[pe.total || 0, 'people counted on the tally'], [sv.length, 'servings held'], [meals || '–', 'meals served (team leaders)']$w369_2$,
          $w369_3$    var one369 = function (n, one, many) { return Number(n) === 1 ? one : many; };   /* WA v369: "1 serving held", never "1 servings" */
    var tiles = [[pe.total || 0, one369(pe.total, 'person counted on the tally', 'people counted on the tally')], [sv.length, one369(sv.length, 'serving held', 'servings held')], [meals || '–', one369(meals, 'meal served (team leaders)', 'meals served (team leaders)')]$w369_3$],
    array[$w369_4$      [v.responses || 0, 'volunteer survey answers']$w369_4$,
          $w369_5$      [v.responses || 0, one369(v.responses, 'volunteer survey answer', 'volunteer survey answers')]$w369_5$],
    array[$w369_6$[d.clothing || 0, 'clothing items given'], [d.conversations || 0, 'real conversations (community leads)']];$w369_6$,
          $w369_7$[d.clothing || 0, one369(d.clothing, 'clothing item given', 'clothing items given')], [d.conversations || 0, one369(d.conversations, 'real conversation (community leads)', 'real conversations (community leads)')]];$w369_7$],
    array[$w369_8$  window.w368 = { paint: paint, state: function () { return ST; }, formsOf: formsOf };
})();
</script>
</body>$w369_8$,
          $w369_9$  window.w368 = { paint: paint, state: function () { return ST; }, formsOf: formsOf };
})();
/* =====================================================================
   WA v369 (06/12/26): Program Builder, a calmer look, numbers that arrive, milestones, and questions for Ask the Hub.
   Steel (06/12/26): "make the program builder's UI look much better", "find opportunities on reaching milestones maybe in
   numbers", and Ask the Hub should "offer the program development team to ask questions on the data (no hallucinating,
   it must pull from the data)".
   - The look (styles only, over wave298's): the tabs as one segmented control, tiles and cards on soft surfaces, the
     people counted as the lead tile, numbers in tabular figures with separators, long labels that wrap instead of
     pushing the figures out, a table whose header stays put.
   - Motion, where it earns its place (a page opened now and then, never a shortcut): the tiles and cards arrive once per
     view (40 ms apart, 380 ms, strong ease-out); a tile's number counts from what it showed to what it shows (600 ms);
     a milestone (50, 100, 250, 500, 1,000... people counted, servings held or survey answers since we started) shows
     once per person as a gold card. Reduced motion: no movement, no counting. Nothing here moves on a repaint.
   - Ask the Hub about these numbers: four questions that open Ask the Hub and send themselves. The answers come from
     the hub_knowledge page program-data, which the database rebuilds from the count (pb_knowledge_refresh).
   Reads window.w298.state() and pb_dashboard (once, for the since-we-started totals). Writes nothing but localStorage.
   ===================================================================== */
(function () {
  if (window.w369) return;
  var GREEN = '#103F39', GOLD = '#DCA527', CREAM = '#FFFAF2', MUT = '#585B57';
  var EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
  var STEPS = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  var QS = ['On average, are we serving more men now than in October?', 'How many people did we count at the last serving, and how many were seniors?', 'Which month had the most people per serving?', 'What needs came up most in conversations?'];
  var S = { prev: {}, sig: '', life: null, lifeBusy: false, ms: null, msIn: false, gone: false };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function fmt(n) { return Number(n).toLocaleString('en-CA'); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { return; } }
  function host() { var s = document.getElementById('programs'); return s && s.offsetParent !== null ? s : null; }
  function css() {
    if (document.getElementById('w369css')) return;
    var T = '#programs.w369', st = document.createElement('style'); st.id = 'w369css';
    st.textContent = ''
      /* the tabs: one segmented control */
      + T + ' .pb-tabs{display:inline-flex;flex-wrap:nowrap;gap:2px;max-width:100%;overflow-x:auto;scrollbar-width:none;padding:3px;margin:0 0 18px;border-radius:12px;background:#eef0ea;box-shadow:0 0 0 1px rgba(16,63,57,.05);}'
      + T + ' .pb-tabs::-webkit-scrollbar{display:none;}'
      + T + ' .pb-tabs button{flex:0 0 auto;border:0;background:transparent;color:' + GREEN + ';border-radius:9px;padding:8px 14px;white-space:nowrap;transition:background-color 160ms ease,transform 120ms ' + EASE + ';}'
      + T + ' .pb-tabs button.on{background:' + CREAM + ';color:' + GREEN + ';box-shadow:0 1px 2px rgba(16,32,29,.14),0 0 0 1px rgba(16,63,57,.06);}'
      + T + ' .pb-tabs button:active{transform:scale(.97);}'
      + T + ' .pb-bar select,' + T + ' .pb-in{border:0;box-shadow:0 0 0 1px rgba(16,63,57,.14);border-radius:10px;padding:8px 10px;max-width:100%;}'
      + T + ' .pb-btn{transition:transform 120ms ' + EASE + ';}'
      + T + ' .pb-note{max-width:78ch;line-height:1.5;}'
      /* tiles */
      + T + ' .pb-tiles{grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px;margin:0 0 22px;}'
      + T + ' .pb-tile{min-width:0;border:0;border-radius:16px;padding:16px 18px;box-shadow:0 0 0 1px rgba(16,63,57,.07),0 1px 2px rgba(16,32,29,.05);}'
      + T + ' .pb-tile b{font-size:clamp(30px,3.1vw,40px);line-height:1.02;letter-spacing:-.01em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;margin:0 0 6px;}'
      + T + ' .pb-tile span{display:block;font-size:12.5px;line-height:1.35;color:' + MUT + ';}'
      + T + ' .pb-tile:first-child{background:' + GREEN + ';box-shadow:none;}' + T + ' .pb-tile:first-child b{color:' + CREAM + ';}' + T + ' .pb-tile:first-child span{color:rgba(255,250,242,.8);}'
      + '@media (min-width:760px){' + T + ' .pb-tile:first-child{grid-column:span 2;}' + T + ' .pb-tile:first-child b{font-size:clamp(40px,4.4vw,56px);}}'
      /* cards and bars */
      + T + ' .pb-grid{gap:14px;margin:0 0 22px;}'
      + T + ' .pb-card{min-width:0;border:0;border-radius:16px;padding:18px 20px;box-shadow:0 0 0 1px rgba(16,63,57,.07),0 1px 2px rgba(16,32,29,.05);}'
      + T + ' .pb-card h3{font-size:18px;letter-spacing:.2px;margin:0 0 12px;}'
      + T + ' .pb-row{grid-template-columns:minmax(0,38%) minmax(0,1fr) auto;gap:10px;margin:8px 0;}'
      + T + ' .pb-row > span{min-width:0;overflow-wrap:anywhere;line-height:1.3;}'
      + T + ' .pb-track{height:8px;}' + T + ' .pb-row em{white-space:nowrap;}'
      /* the table */
      + T + ' table.pb-t th{position:sticky;top:0;background:' + CREAM + ';font-size:12px;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;padding:8px;}'
      + T + ' .pb-t td{padding:9px 8px;}' + T + ' .pb-t td:first-child{white-space:nowrap;}'
      + '@media (hover:hover) and (pointer:fine){' + T + ' .pb-t tbody tr:hover{background:rgba(16,63,57,.035);}' + T + ' .pb-tabs button:not(.on):hover{background:rgba(16,63,57,.06);}}'
      + T + ' .pb-q{overflow-wrap:anywhere;}'
      /* the arrival, once per view */
      + '@keyframes w369up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}'
      + T + ' .w369in .pb-tile,' + T + ' .w369in .pb-card{animation:w369up 380ms ' + EASE + ' both;}'
      /* Ask the Hub about these numbers */
      + T + ' .w369ask{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:-8px 0 22px;padding:14px 18px;border-radius:16px;background:rgba(16,63,57,.045);}'
      + T + ' .w369ask > div:first-child{flex:1 1 230px;min-width:0;}' + T + ' .w369ask b{display:block;font-size:14.5px;color:' + GREEN + ';}' + T + ' .w369ask span{display:block;font-size:12.5px;line-height:1.4;color:' + MUT + ';}'
      + T + ' .w369chips{flex:3 1 380px;display:flex;flex-wrap:wrap;gap:6px;min-width:0;}'
      + T + ' .w369chips button{max-width:100%;text-align:left;border:0;border-radius:999px;padding:8px 14px;background:' + CREAM + ';box-shadow:0 0 0 1px rgba(16,63,57,.14);font:600 13px "Space Grotesk",Arial,sans-serif;color:' + GREEN + ';cursor:pointer;transition:transform 120ms ' + EASE + ';}'
      + T + ' .w369chips button:active{transform:scale(.97);}'
      /* the milestone */
      + T + ' .w369ms{position:relative;overflow:hidden;display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;margin:0 0 18px;padding:16px 46px 16px 20px;border-radius:16px;background:rgba(220,165,39,.16);box-shadow:0 0 0 1px rgba(220,165,39,.5);opacity:0;transform:scale(.97);transition:opacity 400ms ' + EASE + ',transform 400ms ' + EASE + ';}'
      + T + ' .w369ms.in{opacity:1;transform:scale(1);}' + T + ' .w369ms.still{transition:none;}'
      + T + ' .w369ms .k{flex:0 0 100%;font-size:11.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#6d5410;}'
      + T + ' .w369ms b{font:500 clamp(36px,4.6vw,54px)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;color:' + GREEN + ';font-variant-numeric:tabular-nums;}'
      + T + ' .w369ms p{flex:1 1 240px;min-width:0;margin:0;font-size:14px;line-height:1.45;color:#1F201E;}'
      + T + ' .w369ms button{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;font-size:18px;line-height:1;color:#6d5410;cursor:pointer;}'
      + T + ' .w369ms::after{content:"";position:absolute;top:0;bottom:0;left:0;width:40%;background:linear-gradient(100deg,rgba(255,250,242,0),rgba(255,250,242,.55),rgba(255,250,242,0));transform:translateX(-120%);pointer-events:none;}'
      + '@keyframes w369sweep{from{transform:translateX(-120%)}to{transform:translateX(320%)}}'
      + T + ' .w369ms.in:not(.still)::after{animation:w369sweep 900ms ease-out 250ms 1 both;}'
      + '@media (prefers-reduced-motion:reduce){' + T + ' .w369in .pb-tile,' + T + ' .w369in .pb-card{animation:none;}' + T + ' .w369ms{transform:none;transition:opacity 200ms ease;}' + T + ' .w369ms.in:not(.still)::after{animation:none;}' + T + ' .pb-tabs button,' + T + ' .pb-btn,' + T + ' .w369chips button{transition:none;}}'
      + '@media print{' + T + ' .w369ms,' + T + ' .w369ask{display:none;}' + T + ' .pb-tile:first-child{background:none;box-shadow:0 0 0 1px rgba(16,63,57,.2);}' + T + ' .pb-tile:first-child b{color:' + GREEN + ';}' + T + ' .pb-tile:first-child span{color:' + MUT + ';}}';
    document.head.appendChild(st);
  }
  function count(el, from, to, tail) {
    var t0 = 0, D = 600;
    function step(t) {
      if (!el.isConnected) return;
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e)) + tail;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function askHtml() {
    return '<div class="w369ask pb-noprint"><div><b>Ask the Hub about these numbers</b><span>It answers from the count and the conversations. If a month was not counted, it says so.</span></div>'
      + '<div class="w369chips">' + QS.map(function (q, i) { return '<button type="button" data-w369q="' + i + '">' + E(q) + '</button>'; }).join('') + '</div></div>';
  }
  function milestone(d) {
    var pe = (d && d.people) || {}, v = (d && d.volunteers) || {}, sv = (d && d.servings) || [];
    var M = [['people', Number(pe.total) || 0, 'people counted since the count began'], ['servings', sv.length, 'servings held since we started'], ['answers', Number(v.responses) || 0, 'volunteer survey answers since we started']];
    var pick = null;
    M.forEach(function (m) {
      var top = 0; STEPS.forEach(function (s) { if (m[1] >= s) top = s; });
      var seen = Number(lsGet('wa369.ms.' + m[0]) || 0);
      if (top > seen) { lsSet('wa369.ms.' + m[0], String(top)); if (!pick) pick = { n: top, now: m[1], what: m[2] }; }
    });
    return pick;
  }
  function msHtml() {
    var m = S.ms;
    return '<div class="w369ms pb-noprint' + (S.msIn ? ' in still' : '') + '" id="w369ms" role="status"><span class="k">Milestone</span><b>' + fmt(S.msIn || reduced() ? m.n : 0) + '</b>'
      + '<p><strong>' + E(m.what) + '.</strong> ' + (m.now > m.n ? 'You are at ' + fmt(m.now) + ' today. ' : '') + 'Thank you to everyone who counted, served and answered.</p><button type="button" data-w369x="1" aria-label="Dismiss">&times;</button></div>';
  }
  function life() {
    if (S.life !== null || S.lifeBusy) return;
    S.lifeBusy = true;
    var done = function (d) { S.lifeBusy = false; S.life = d || false; if (d) { S.ms = milestone(d); enhance(true); } };
    db.rpc('pb_dashboard', { p_from: '2019-01-01', p_to: new Date().toISOString().slice(0, 10), p_city: null }).then(function (r) { done(r && !r.error ? r.data : null); }, function () { done(null); });
  }
  function enhance(again) {
    var sec = host(); if (!sec || !window.w298 || !w298.state) return;
    css(); if (!sec.classList.contains('w369')) sec.classList.add('w369');
    var P = w298.state(); if (P.tab !== 'dash') { S.sig = ''; return; }
    var body = sec.querySelector('#pbBody'), tiles = body ? body.querySelectorAll('.pb-tile') : []; if (!tiles.length) return;
    if (!body.getAttribute('data-w369')) {
      body.setAttribute('data-w369', '1');
      var sig = P.range + '|' + P.city, fresh = sig !== S.sig; S.sig = sig;
      if (fresh && !reduced()) {
        body.classList.add('w369in');
        Array.prototype.forEach.call(body.querySelectorAll('.pb-tile,.pb-card'), function (el, i) { el.style.animationDelay = Math.min(i, 9) * 40 + 'ms'; });
      }
      Array.prototype.forEach.call(tiles, function (tile) {
        var b = tile.querySelector('b'), sp = tile.querySelector('span'); if (!b) return;
        var m = /^(\d+)(%?)$/.exec(String(b.textContent || '').trim()); if (!m) return;
        var key = sig + '|' + (sp ? sp.textContent : ''), to = Number(m[1]), from = S.prev[key]; S.prev[key] = to;
        if (from === undefined) from = fresh ? 0 : to;
        if (reduced() || from === to) b.textContent = fmt(to) + m[2]; else count(b, from, to, m[2]);
      });
      var first = body.querySelector('.pb-tiles');
      if (first && !body.querySelector('.w369ask')) first.insertAdjacentHTML('afterend', askHtml());   /* the numbers first, then the questions */
      life();
    }
    if (S.ms && !S.gone && !body.querySelector('#w369ms')) {
      body.insertAdjacentHTML('afterbegin', msHtml());
      if (!S.msIn) {
        S.msIn = true;
        var el = body.querySelector('#w369ms'), n = el.querySelector('b');
        requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); if (!reduced()) count(n, 0, S.ms.n, ''); }); });
      }
    }
  }
  function ask(q) {
    if (typeof window.w75Open === 'function') window.w75Open(); else { var b = document.getElementById('waChatBtn'); if (b) b.click(); }
    setTimeout(function () {
      var inp = document.getElementById('w38in') || document.getElementById('wacInput'); if (!inp) return;
      inp.value = q; inp.focus();
      var s = document.getElementById('w38send') || document.getElementById('wacSend'); if (s) s.click();
    }, 120);
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#programs [data-w369q],#programs [data-w369x]') : null; if (!b) return;
    e.preventDefault();
    if (b.hasAttribute('data-w369x')) { S.gone = true; var el = document.getElementById('w369ms'); if (el) el.remove(); return; }
    ask(QS[Number(b.getAttribute('data-w369q'))] || QS[0]);
  });
  setInterval(enhance, 600);
  window.w369 = { enhance: enhance, state: function () { return S; }, milestone: milestone };
})();
</script>
</body>$w369_9$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '67fb2b58b94737f6d6431f807c533872' then raise exception 'Nothing was changed: this has already been run.'; end if;
  if v_md5 <> '0f7dff3ae3182af4dbba4768b26fea81' then raise exception 'Nothing was changed: the live page is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    -- a paste on Windows turns line ends into CR LF; the page holds LF only
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '67fb2b58b94737f6d6431f807c533872' or octet_length(v) <> 9536480 then raise exception 'Nothing was changed: the edited page does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '67fb2b58b94737f6d6431f807c533872' then raise exception 'post-check failed: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave369 release', '0f7dff3ae3182af4dbba4768b26fea81', '67fb2b58b94737f6d6431f807c533872', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, md5(string_agg(content, '' order by part)) as live_md5 from public.site_files where path = 'index.html';
