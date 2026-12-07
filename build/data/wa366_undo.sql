-- 06/12/26 - wave366: the fundraising event page (UNDO, only if needed). Puts the page back as it was before the release; a good run ends with live_md5 e11ae5763ad0d5b2d36236a04862dec1.
-- Run the whole file once in the Supabase SQL editor. It changes only site_files 'index.html', logs one change_log row
-- and asks host-sync to publish. It stops with "Nothing was changed" if the live page is not the one it expects.
do $rel$
declare
  v text; v_md5 text; e text[]; n int; i int; chunk int; pos int := 1; len int;
  edits text[][] := array[
    array[$w366_0$    mast('fundevents', tabOk('fundraising') ? 'Fundraising' : 'Home', 'Events calendar', 'The year\u2019s fundraising events. Open one for its money, forms, volunteers and tasks in one place.');$w366_0$,
          $w366_1$    mast('fundevents', tabOk('fundraising') ? 'Fundraising' : 'Home', 'Events calendar', 'The year\u2019s fundraising events, season by season: partners, targets, and where each one stands.');$w366_1$],
    array[$w366_2$    var h = fundHost(); if (!h) return;
    /* wave366: the events as cards and each event's own page (#fundevents/<id>); this painter stays as the fallback */
    if (window.w366 && window.w366.paint && window.w366.paint(h)) return;
    var edit = canEditFund();$w366_2$,
          $w366_3$    var h = fundHost(); if (!h) return;
    var edit = canEditFund();$w366_3$],
    array[$w366_4$    if (sub && /^\d+$/.test(sub) && !(window.w366 && window.w366.paint)) { var f = fundById(sub); if (f) openFund(f); }   /* wave366: the event has a page of its own */$w366_4$,
          $w366_5$    if (sub && /^\d+$/.test(sub)) { var f = fundById(sub); if (f) openFund(f); }$w366_5$],
    array[$w366_6$        S('#fundevents > .w118mast', 'Events calendar', 'The year\u2019s fundraising events. Each one keeps its money, forms, volunteers and tasks together.'),$w366_6$,
          $w366_7$        S('#fundevents > .w118mast', 'Events calendar', 'The year\u2019s fundraising events, season by season, from the 2026-27 plan.'),$w366_7$],
    array[$w366_8$        S('#w124fund .w366bar', 'Now, done and ideas', 'Switch between the events that are on or coming up, the ones that are done, and the ideas parked for later.', OPT),
        S('#w124fund .w124evs', 'One card per event', 'Each card shows what the event has raised from the gifts on record, its forms, the volunteers who signed up and its open tasks. Open a card for the event\u2019s page: Money (tick the campaigns that count), Forms, Volunteers, Links and Tasks. Each thing still lives in its own app; the page shows them together and links out.', OPT),
        S('#w124fund [data-w124fadd]', 'Add and update', 'Leaders and the fundraising team add events, edit them (a cover photo from the Photo library, the photos shown and past fundraisers like it) and record how each one went once it is done.', OPT)$w366_8$,
          $w366_9$        S('#w124fund .w124evs', 'Season by season', 'Each card shows its photo, the partners, the target, where it stands and links to its project board and SOP. Open one for its page: the photos, past fundraisers like it (their posters open full size) and the details.', OPT),
        S('#w124fund .w124ideas', 'Ideas', 'Ideas parked for later. Open one to give it a season and a date.', OPT),
        S('#w124fund [data-w124fadd]', 'Add and update', 'Leaders and the fundraising team add events, edit them (a cover photo from the Photo library, the photos shown and past fundraisers like it) and record what each one raised once it is done.', OPT)$w366_9$],
    array[$w366_10$    if ((el = t.closest('[data-w124fund]'))) { if (inFund && !inSheet && window.w366 && window.w366.paint) go('#fundevents/' + el.getAttribute('data-w124fund')); else openFund(fundById(el.getAttribute('data-w124fund'))); return; }   /* wave366 */$w366_10$,
          $w366_11$    if ((el = t.closest('[data-w124fund]'))) { openFund(fundById(el.getAttribute('data-w124fund'))); return; }$w366_11$],
    array[$w366_12$  window.w124 = { state: function () { return C; }, items: items, bands: bands, load: loadBase, range: loadRange, cal: calPaint, fund: fundPaint, openFund: openFund, openItem: openItem, bday: openBdayForm, close: closeSheet,
    /* wave366: what the event page borrows */ byId: fundById, when: fundWhen, canEdit: canEditFund, cover: cardCover, target: targetText, stTag: stTag, pastDue: pastDue, icon: I, goals: goalsHtml, strip: stripHtml, me: me };$w366_12$,
          $w366_13$  window.w124 = { state: function () { return C; }, items: items, bands: bands, load: loadBase, range: loadRange, cal: calPaint, fund: fundPaint, openFund: openFund, openItem: openItem, bday: openBdayForm, close: closeSheet };$w366_13$],
    array[$w366_14$  window.w320 = { suggest: suggest, paint: paint, peek: peek, coach: coach, mine: mine, blocked: blocked, state: function () { return S; },
    ask: ask   /* wave366: the event page's questions open Ask the Hub the way the cards here do */ };$w366_14$,
          $w366_15$  window.w320 = { suggest: suggest, paint: paint, peek: peek, coach: coach, mine: mine, blocked: blocked, state: function () { return S; } };$w366_15$],
    array[$w366_16$/* =====================================================================
   WA v366 The fundraising event page: one event, everything in one place (06/12/26)
   =====================================================================
   Steel (06/12/26): "Fundraising events are pretty hard to manage currently: volunteers are on volunteer manager,
   forms are in the CRM, and events are in the Fundraising App [and] payments that go towards an event ... doesn't
   show up in the event page". His choices the same day: the page lives in the Fundraising app; the events are cards
   and a click opens everything about one; each event can link its volunteer events, its forms from the CRM, the
   campaign funds that count toward it and its link pages with their traffic; a form's answers at a glance or in the
   CRM; Ask the Hub offers questions for the person's role; designed with Emil Kowalski's rules.

   One home for each thing: the event in fund_events (wave124's sheet still edits it), gifts in the CRM, forms in the
   CRM, shifts and people in the Volunteer Manager, tasks in Projects, link pages in the Content Studio. This page
   reads them and links out; the only writes are the links themselves (wa366_link).

   - #fundevents: the goals and the year at a glance (wave124's), then the events as cards behind three filters
     (On now and coming up, Done, Ideas). A card shows what was raised (the gifts on its ticked campaigns; the typed
     figure for an older event with no gift records), its forms, volunteers and open tasks.
   - #fundevents/<id>: the event page. Overview (what needs attention, the details, Ask the Hub for your role),
     Money (tick the campaigns that count; how it came in; the latest gifts, no names), Forms (answers at a glance,
     link or unlink), Volunteers (roles, shifts, people by stage; link a volunteer event), Links (link pages with
     30 days of views, visitors, clicks and sources), Tasks (the project's open tasks; they open in the drawer).
     Board viewers see the Overview and the Money totals.
   - Motion: cards and buttons press to .97 in 160 ms; the cards rise 8 px with a 40 ms stagger, once, when the list
     opens or the filter changes; tabs switch at once; a hover lift only where a pointer hovers; fades only under
     reduced motion.
   Hooks: wave124 calls w366.paint(host) from fundPaint and sends an event's clicks here; wave320 publishes ask().
   Reads: wa366_list, wa366_event, wa366_form_peek, DB_TASKS. Writes: wa366_link. Data: build/data/wa366_event_page.sql.
   window.w366 = { paint, state }. ASCII only.
   ===================================================================== */
(function () {
  if (window.__wa366) return; window.__wa366 = true;
  var GREEN = '#103F39', GOLD = '#DCA527', CREAM = '#FFFAF2', INK = '#1F201E', PURPLE = '#6F64AB', MUTED = '#585B57';
  var BODY = "'Space Grotesk','Helvetica Neue',Arial,sans-serif", HEAD = "'Barlow Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif";
  var OUT = 'cubic-bezier(.23,1,.32,1)';
  var S = { filter: 'up', tab: 'overview', id: null, d: null, list: null, listAt: 0, busy: false, err: '', peek: {}, rise: true, saving: '' };

  function E(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function K() { return window.w124 || {}; }
  function money(n) { n = Number(n || 0); return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function n1(n, one, many) { return n === 1 ? one : many.replace('N', String(n)); }
  function day(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); if (!m) return ''; var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return M[Number(m[2]) - 1] + ' ' + Number(m[3]) + (m[1] !== String(new Date().getFullYear()) ? ', ' + m[1] : ''); }
  function localDay(iso) { var d = new Date(iso); if (isNaN(d)) return ''; return day(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
  function todayYmd() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hashId() { var p = decodeURIComponent(location.hash || '').replace(/^#/, '').split('/'); return p[0] === 'fundevents' && /^\d+$/.test(p[1] || '') ? p[1] : null; }
  function staff() { try { return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  function canEdit() { try { return !!(K().canEdit && K().canEdit()); } catch (e) { return false; } }
  function tasksOf(pid) {
    var out = [];
    try { if (pid && typeof DB_TASKS !== 'undefined' && Array.isArray(DB_TASKS)) out = DB_TASKS.filter(function (t) { return String(t.project_id) === String(pid) && !t.banked_at; }); } catch (e) { out = []; }
    return out;
  }
  function openTasks(list) { return list.filter(function (t) { return !t.done && String(t.status || '').toLowerCase() !== 'discarded'; }); }
  function rpc(name, args) {
    return Promise.resolve(db.rpc(name, args || {})).then(function (r) { if (r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; });
  }

  /* ---------- style ---------- */
  var css = document.createElement('style'); css.id = 'w366css';
  css.textContent = ''
    + '#w124fund .w366bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:26px 0 14px;}'
    + '#w124fund .w366bar .sp{flex:1;}'
    + '#w124fund .w366f{min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid ' + GREEN + ';background:transparent;color:' + GREEN + ';font:700 15px ' + BODY + ';cursor:pointer;transition:transform 160ms ' + OUT + ';}'
    + '#w124fund .w366f span{font-weight:400;margin-left:4px;}'
    + '#w124fund .w366f[aria-pressed="true"]{background:' + GREEN + ';color:' + CREAM + ';}'
    + '#w124fund .w366f:active,#w124fund .w366btn:active,#w124fund .w366ask:active{transform:scale(.97);}'
    + '#w124fund .w366grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px;}'
    + '#w124fund .w366card{display:flex;flex-direction:column;gap:12px;text-align:left;background:var(--wa-card,#FFFAF2);border:1px solid rgba(16,63,57,.2);border-radius:16px;padding:0 0 18px;overflow:hidden;cursor:pointer;color:' + INK + ';font:400 14px/1.5 ' + BODY + ';transition:transform 200ms ' + OUT + ',box-shadow 200ms ease;}'
    + '#w124fund .w366card > *:not(.w168cv){margin-left:20px;margin-right:20px;}'
    + '#w124fund .w366card .w168cv{border-radius:0;margin:0;}'
    + '#w124fund .w366card:not(:has(.w168cv)){padding-top:18px;}'
    + '#w124fund .w366card:active{transform:scale(.98);}'
    + '#w124fund .w366card:focus-visible,#w124fund .w366f:focus-visible,#w124fund .w366btn:focus-visible,#w124fund .w366tab:focus-visible,#w124fund .w366ask:focus-visible,#w124fund .w366row:focus-visible{outline:3px solid ' + PURPLE + ';outline-offset:2px;}'
    + '#w124fund .w366rise .w366card{animation:w366rise 300ms ' + OUT + ' both;}'
    + '#w124fund .w366rise .w366card:nth-child(2){animation-delay:40ms;}#w124fund .w366rise .w366card:nth-child(3){animation-delay:80ms;}#w124fund .w366rise .w366card:nth-child(4){animation-delay:120ms;}#w124fund .w366rise .w366card:nth-child(5){animation-delay:160ms;}#w124fund .w366rise .w366card:nth-child(n+6){animation-delay:200ms;}'
    + '@keyframes w366rise{from{opacity:0;transform:translateY(8px);}}@keyframes w366fade{from{opacity:0;}}'
    + '@media (hover:hover) and (pointer:fine){#w124fund .w366card:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(16,63,57,.12);}}'
    + '#w124fund .w366hd{display:flex;justify-content:space-between;align-items:center;gap:10px;}'
    + '#w124fund .w366card .st,#w124fund .w366sub .st{font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:5px 10px;border-radius:999px;white-space:nowrap;}'
    + '#w124fund .w366hd .when{font-size:13.5px;color:' + MUTED + ';}'
    + '#w124fund .w366card h4{margin:0;font:500 28px/1.05 ' + HEAD + ';text-transform:uppercase;color:' + GREEN + ';}'
    + '#w124fund .w366mny{display:flex;justify-content:space-between;align-items:baseline;font-size:14.5px;}#w124fund .w366mny span{color:' + MUTED + ';}'
    + '#w124fund .w366pb{height:8px;border-radius:999px;background:rgba(16,63,57,.12);overflow:hidden;}#w124fund .w366pb i{display:block;height:100%;background:' + GOLD + ';border-radius:999px;}'
    + '#w124fund .w366pb.pu i{background:' + PURPLE + ';}#w124fund .w366pb.gr i{background:' + GREEN + ';}#w124fund .w366pb.dk{background:rgba(255,250,242,.22);}'
    + '#w124fund .w366meta{margin-top:auto;font-size:13.5px;color:' + MUTED + ';}'
    + '#w124fund .w366warn{font-size:13px;font-weight:700;color:#8a2f22;}'
    /* the event page */
    + '#w124fund .w366pg{display:flex;flex-direction:column;gap:22px;font:400 15px/1.5 ' + BODY + ';color:' + INK + ';}'
    + '#w124fund .w366back{align-self:flex-start;min-height:44px;display:inline-flex;align-items:center;font-weight:700;color:' + GREEN + ';cursor:pointer;background:none;border:0;font-family:inherit;font-size:15px;padding:0;}'
    + '#w124fund .w366top{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;justify-content:space-between;}'
    + '#w124fund .w366top h2{margin:8px 0 6px;font:500 52px/1 ' + HEAD + ';text-transform:uppercase;color:' + GREEN + ';}'
    + '#w124fund .w366sub{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:14.5px;color:' + MUTED + ';}'
    + '#w124fund .w366acts{display:flex;flex-wrap:wrap;gap:10px;}'
    + '#w124fund .w366btn{min-height:44px;padding:0 18px;border-radius:12px;border:1.5px solid ' + GREEN + ';background:transparent;color:' + GREEN + ';font:700 15px ' + BODY + ';cursor:pointer;display:inline-flex;align-items:center;gap:8px;text-decoration:none;transition:transform 160ms ' + OUT + ';}'
    + '#w124fund .w366btn.go{background:' + GREEN + ';color:' + CREAM + ';}#w124fund .w366btn.sm{min-height:44px;padding:0 14px;font-size:14px;}'
    + '#w124fund .w366btn[disabled]{opacity:.55;cursor:default;}'
    + '#w124fund .w366stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;}'
    + '#w124fund .w366st{background:var(--wa-card,#FFFAF2);border:1px solid rgba(16,63,57,.2);border-radius:16px;padding:18px 20px;display:flex;flex-direction:column;gap:7px;}'
    + '#w124fund .w366st.dk{background:' + GREEN + ';color:' + CREAM + ';border-color:' + GREEN + ';}'
    + '#w124fund .w366st .lb{font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:' + MUTED + ';}#w124fund .w366st.dk .lb{color:' + GOLD + ';}'
    + '#w124fund .w366st .nb{font:500 42px/1 ' + HEAD + ';color:' + GREEN + ';}#w124fund .w366st.dk .nb{color:' + CREAM + ';}'
    + '#w124fund .w366st .sm{font-size:13.5px;color:' + MUTED + ';}#w124fund .w366st.dk .sm{color:' + CREAM + ';}'
    + '#w124fund .w366tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1.5px solid rgba(16,63,57,.2);}'
    + '#w124fund .w366tab{min-height:46px;padding:0 15px;border:0;border-bottom:3px solid transparent;margin-bottom:-1.5px;background:transparent;color:' + MUTED + ';font:700 15.5px ' + BODY + ';cursor:pointer;}'
    + '#w124fund .w366tab[aria-selected="true"]{border-bottom-color:' + GOLD + ';color:' + GREEN + ';}'
    + '#w124fund .w366cols{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;}'
    + '#w124fund .w366cols > .main{flex:999 1 500px;min-width:0;}#w124fund .w366cols > .side{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:16px;}'
    + '#w124fund .w366box{background:var(--wa-card,#FFFAF2);border:1px solid rgba(16,63,57,.2);border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:4px;}'
    + '#w124fund .w366box h3{margin:0 0 6px;font:500 26px/1.1 ' + HEAD + ';text-transform:uppercase;color:' + GREEN + ';letter-spacing:0;}'
    + '#w124fund .w366box h3 small{font:400 14px ' + BODY + ';text-transform:none;color:' + MUTED + ';margin-left:8px;}'
    + '#w124fund .w366box p{margin:0 0 6px;color:' + MUTED + ';font-size:14px;}'
    + '#w124fund .w366row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;justify-content:space-between;min-height:54px;padding:9px 2px;border-top:1px solid rgba(16,63,57,.12);background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left;font:inherit;color:inherit;}'
    + '#w124fund button.w366row{cursor:pointer;}'
    + '#w124fund .w366row .tt{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1 1 220px;}#w124fund .w366row .tt b{font-size:15.5px;}#w124fund .w366row .tt span{font-size:13.5px;color:' + MUTED + ';}'
    + '#w124fund .w366row .rt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}'
    + '#w124fund .w366row .go{font-size:14px;font-weight:700;color:' + GREEN + ';white-space:nowrap;}'
    + '#w124fund .w366row input[type=checkbox]{width:22px;height:22px;accent-color:' + GREEN + ';flex:none;}'
    + '#w124fund label.w366row{cursor:pointer;flex-wrap:nowrap;}'
    + '#w124fund .w366lnk{font-size:14.5px;font-weight:700;color:' + GREEN + ';min-height:44px;display:inline-flex;align-items:center;cursor:pointer;text-decoration:underline;text-underline-offset:3px;background:none;border:0;font-family:inherit;padding:0;}'
    + '#w124fund .w366kv{display:flex;justify-content:space-between;gap:12px;font-size:14.5px;padding:4px 0;}'
    + '#w124fund .w366askb{background:' + GREEN + ';color:' + CREAM + ';border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:10px;}'
    + '#w124fund .w366askb .lb{font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:' + GOLD + ';}'
    + '#w124fund .w366askb h3{margin:0;font:500 26px/1.05 ' + HEAD + ';text-transform:uppercase;color:' + CREAM + ';}'
    + '#w124fund .w366askb p{margin:0;font-size:13.5px;color:' + CREAM + ';}'
    + '#w124fund .w366ask{min-height:44px;padding:9px 14px;text-align:left;border:1.5px solid rgba(255,250,242,.5);border-radius:12px;background:transparent;color:' + CREAM + ';font:400 14.5px/1.35 ' + BODY + ';cursor:pointer;transition:transform 160ms ' + OUT + ';}'
    + '#w124fund .w366note{background:rgba(111,100,171,.14);border-radius:16px;padding:18px 20px;display:flex;flex-direction:column;gap:8px;font-size:14px;}#w124fund .w366note b{color:#3F3873;font-size:15.5px;}'
    + '#w124fund .w366peek{flex-basis:100%;background:' + CREAM + ';border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;font-size:14px;animation:w366fade 180ms ease both;}'
    + '#w124fund .w366pick{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;}'
    + '#w124fund .w366pick select{min-height:44px;max-width:100%;padding:0 12px;border:1.5px solid rgba(16,63,57,.4);border-radius:12px;background:var(--wa-card,#FFFAF2);font:400 15px ' + BODY + ';color:' + INK + ';}'
    + '#w124fund .w366chip{font-size:13.5px;padding:6px 11px;border-radius:999px;background:' + CREAM + ';border:1px solid rgba(16,63,57,.2);}'
    + '#w124fund .w366chips{display:flex;flex-wrap:wrap;gap:8px;}'
    + '#w124fund .w366err{color:#8a2f22;font-weight:700;font-size:14px;}'
    + '#w124fund .w366tbl{width:100%;min-width:400px;border-collapse:collapse;font-size:14.5px;}#w124fund .w366tbl td{padding:11px 4px;border-top:1px solid rgba(16,63,57,.12);}#w124fund .w366tbl td:last-child{text-align:right;font-weight:700;}'
    + '@media (max-width:700px){#w124fund .w366top h2{font-size:40px;}#w124fund .w366btn{flex:1 1 auto;justify-content:center;}}'
    + '@media (prefers-reduced-motion:reduce){#w124fund .w366rise .w366card{animation:w366fade 200ms ease both;animation-delay:0ms !important;}#w124fund .w366card,#w124fund .w366f,#w124fund .w366btn,#w124fund .w366ask{transition:none;}#w124fund .w366card:hover{transform:none;}}';
  document.head.appendChild(css);

  /* ---------- the list ---------- */
  function groupOf(f) { return f.status === 'idea' ? 'idea' : (f.status === 'done' || f.status === 'cancelled') ? 'past' : 'up'; }
  function onNow(f) { var t = todayYmd(); return f.status !== 'idea' && f.status !== 'done' && f.status !== 'cancelled' && f.precision !== 'none' && f.start_date && f.start_date <= t && (f.end_date || f.start_date) >= t; }
  function raisedOf(f) {
    var x = (S.list || {})[String(f.id)] || {};
    if (Number(x.raised) > 0) return { n: Number(x.raised), from: 'gifts', gifts: x.gifts };
    if (f.raised != null && f.raised !== '') return { n: Number(f.raised), from: 'typed' };
    return { n: Number(x.raised || 0), from: 'gifts', gifts: x.gifts || 0 };
  }
  function card(f) {
    var k = K(), x = (S.list || {})[String(f.id)] || {}, r = raisedOf(f), goal = Number(f.target_max || f.target_min || 0);
    var st = onNow(f) ? '<span class="st" style="background:' + GREEN + ';color:' + CREAM + '">On now</span>' : (k.stTag ? k.stTag(f.status) : '');
    var showMoney = goal > 0 || r.n > 0;
    var meta = [];
    if (x.forms) meta.push(n1(x.forms, '1 form', 'N forms'));
    if (x.applied) meta.push(n1(x.applied, '1 volunteer signed up', 'N volunteers signed up'));
    var open = openTasks(tasksOf(f.project_id)).length; if (open) meta.push(n1(open, '1 task open', 'N tasks open'));
    if (!f.lead && f.status !== 'idea' && f.status !== 'done' && f.status !== 'cancelled') meta.push('no lead yet');
    if (!meta.length && f.partners) meta.push('With ' + f.partners);
    var due = k.pastDue && k.pastDue(f);
    return '<div class="w366card w124fe2" data-w366ev="' + E(f.id) + '" tabindex="0" role="link" aria-label="' + E(f.title) + '">' + (k.cover ? k.cover(f) : '')
      + '<div class="w366hd">' + st + '<span class="when">' + E(k.when ? k.when(f) : '') + '</span></div>'
      + '<h4 data-w198skip>' + E(f.title) + '</h4>'
      + (showMoney ? '<div><div class="w366mny"><b>' + E(money(r.n)) + ' raised</b>' + (goal ? '<span>of ' + E(money(goal)) + '</span>' : '') + '</div>'
        + (goal ? '<div class="w366pb" role="img" aria-label="' + E(money(r.n) + ' of ' + money(goal)) + '"><i style="width:' + Math.min(100, r.n / goal * 100).toFixed(1) + '%"></i></div>' : '') + '</div>' : '')
      + (due ? '<div class="w366warn">The date has passed: record how it went.</div>' : '')
      + '<div class="w366meta">' + E(meta.join(' \u00b7 ')) + '</div></div>';
  }
  function listHtml() {
    var k = K(), C = k.state ? k.state() : { fund: [] }, all = (C.fund || []).slice(), edit = canEdit();
    var by = { up: [], past: [], idea: [] };
    all.forEach(function (f) { by[groupOf(f)].push(f); });
    var key = function (f) { return (onNow(f) ? '0' : '1') + (f.start_date || '9999') + String(f.sort || 0).padStart(5, '0'); };
    by.up.sort(function (a, b) { return key(a) < key(b) ? -1 : 1; });
    by.past.sort(function (a, b) { return String(b.start_date || '').localeCompare(String(a.start_date || '')); });
    by.idea.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var F = [['up', 'On now and coming up'], ['past', 'Done'], ['idea', 'Ideas']];
    var list = by[S.filter] || [];
    var html = (k.goals ? k.goals() : '') + (k.strip ? k.strip() : '')
      + '<div class="w366bar" role="group" aria-label="Show events">' + F.map(function (x) { return '<button type="button" class="w366f" data-w366f="' + x[0] + '" aria-pressed="' + (S.filter === x[0]) + '">' + E(x[1]) + '<span>' + by[x[0]].length + '</span></button>'; }).join('')
      + '<span class="sp"></span>' + (edit ? '<a class="w124btn" data-w124fadd="' + (S.filter === 'idea' ? 'backlog' : 'fall-2026') + '">' + (k.icon ? k.icon('plus') : '') + (S.filter === 'idea' ? 'Add an idea' : 'Add an event') + '</a>' : '') + '</div>'
      + (list.length ? '<div class="w366grid w124evs' + (S.rise ? ' w366rise' : '') + '">' + list.map(card).join('') + '</div>' : '<p class="w124empty">' + (S.filter === 'idea' ? 'No ideas parked yet.' : S.filter === 'past' ? 'No finished events yet.' : 'Nothing on the calendar yet.') + '</p>');
    var g = C.goals || {};
    if ((g.planning || []).length) html += '<div class="w124card" style="margin-top:22px"><h3>Planning notes</h3><ul class="w124gnotes">' + g.planning.map(function (n) { return '<li>' + E(n) + '</li>'; }).join('') + '</ul>' + (g.source ? '<p class="w124empty" style="margin-top:6px">From ' + E(g.source) + '.</p>' : '') + '</div>';
    return html;
  }
  function loadList(force) {
    if (!force && S.list && Date.now() - S.listAt < 60000) return Promise.resolve(S.list);
    if (S.listBusy) return S.listBusy;
    S.listBusy = rpc('wa366_list').then(function (d) { S.list = d || {}; S.listAt = Date.now(); S.listBusy = null; return S.list; }, function (e) { S.listBusy = null; S.list = S.list || {}; console.warn('wave366 list', e); return S.list; });
    return S.listBusy;
  }

  /* ---------- the event page ---------- */
  function ev() { var k = K(); return S.id && k.byId ? k.byId(S.id) : null; }
  function loadEvent(force) {
    if (!S.id) return Promise.resolve(null);
    if (!force && S.d && S.dId === S.id && Date.now() - S.dAt < 30000) return Promise.resolve(S.d);
    var id = S.id; S.busy = true; S.err = '';
    return rpc('wa366_event', { p_id: Number(id) }).then(function (d) { if (S.id !== id) return null; S.d = d; S.dId = id; S.dAt = Date.now(); S.busy = false; return d; },
      function (e) { S.busy = false; S.err = 'This event\u2019s details could not be loaded: ' + String(e.message || e); return null; });
  }
  var HOW = { online: 'Card, online', card: 'Card', etransfer: 'Interac e-Transfer', cash: 'Cash', cheque: 'Cheque', other: 'Other' };
  var KIND = { donation: 'Gift', registration: 'Sign-up fee', ticket: 'Ticket', sponsorship: 'Sponsorship', other: 'Other' };
  var STAGE = [['received', 'New, not contacted'], ['contacted', 'Reached out'], ['welcomed', 'Joined'], ['closed', 'Closed']];
  function tabsFor(d) { return d && d.staff ? [['overview', 'Overview'], ['money', 'Money'], ['forms', 'Forms'], ['vols', 'Volunteers'], ['links', 'Links'], ['tasks', 'Tasks']] : [['overview', 'Overview'], ['money', 'Money']]; }
  function askSet(f) {
    var dept = ''; try { dept = (K().me && K().me().dept) || ''; } catch (e) { dept = ''; }
    var board = false; try { board = typeof MODE !== 'undefined' && MODE === 'board'; } catch (e) { board = false; }
    var t = f.title, goal = Number(f.target_max || f.target_min || 0);
    if (board) return ['the board', ['Where does ' + t + ' stand against its goals?', 'How does ' + t + ' compare with last year?', 'What does the team need help with on ' + t + '?']];
    if (dept === 'operations' || dept === 'toronto') return ['volunteer coordination', ['Who signed up for ' + t + ' and has not been contacted?', 'Which roles are short for ' + t + '?', 'Draft a message for the people waiting on dates for ' + t + '.']];
    if (dept === 'marketing') return ['marketing', ['What have we posted about ' + t + ' so far?', 'Give me three facts I can use in a post about ' + t + '.', 'Which form or link should a post about ' + t + ' point to?']];
    return ['fundraising', [goal ? 'How far is ' + t + ' from its ' + money(goal) + ' goal?' : 'How much has ' + t + ' raised so far?', 'Which tasks are overdue on ' + t + ', and who has them?', 'Who gave to ' + t + ' this week, and have they been thanked?', 'Draft a short update on ' + t + ' for the team.']];
  }
  function attention(f, d, tasks) {
    var a = [], v = d.volunteers || {}, wait = Number((v.by_status || {}).received || 0), open = openTasks(tasks), t = todayYmd();
    var late = open.filter(function (x) { return x.due_date && x.due_date < t; }).length;
    if (d.staff) {
      if (wait) a.push([n1(wait, '1 volunteer is waiting to hear back', 'N volunteers are waiting to hear back'), 'They signed up and nobody has reached out yet.', 'vols', 'Volunteers']);
      if (v.applied && !(v.shifts || []).length) a.push(['No shifts yet', 'Add or link a date so the people who signed up can be placed.', 'vols', 'Volunteers']);
      if (!f.lead) a.push(['No lead on this event', 'Choose who owns it so questions have a home.', 'edit', 'Edit']);
      if (!(d.campaigns || []).some(function (c) { return c.on; })) a.push(['No donation link counts toward this event yet', 'Tick the campaigns whose gifts belong to it.', 'money', 'Money']);
      if (late) a.push([n1(late, '1 task is past its date', 'N tasks are past their date'), 'Open them and set a date that holds.', 'tasks', 'Tasks']);
      else if (open.length) a.push([n1(open.length, '1 task still open', 'N tasks still open'), 'Of ' + tasks.length + ' in the project.', 'tasks', 'Tasks']);
      if (!f.project_id) a.push(['No project yet', 'Link a project so the event\u2019s tasks live in one place.', 'edit', 'Edit']);
    }
    if (K().pastDue && K().pastDue(f)) a.unshift(['The date has passed', 'Record how it went, so the year\u2019s total stays right.', 'done', 'Record']);
    return a;
  }
  function overviewHtml(f, d, tasks) {
    var att = attention(f, d, tasks), k = K();
    var det = [];
    if (f.partners) det.push(['Partners', f.partners]);
    var tg = k.target ? k.target(f) : ''; if (tg || f.target_note) det.push(['Target', (tg || '') + (f.target_note ? (tg ? '. ' : '') + f.target_note : '')]);
    if (f.result_note) det.push(['How it went', f.result_note]);
    if (f.notes) det.push(['Notes', f.notes]);
    var as = askSet(f), canAsk = !!(window.w320 && typeof window.w320.ask === 'function');
    return '<div class="w366cols"><div class="main" style="display:flex;flex-direction:column;gap:16px">'
      + '<div class="w366box"><h3>Needs attention</h3>' + (att.length ? att.map(function (x) { return '<button type="button" class="w366row" data-w366do="' + x[2] + '"><span class="tt"><b>' + E(x[0]) + '</b><span>' + E(x[1]) + '</span></span><span class="go">' + E(x[3]) + ' \u2192</span></button>'; }).join('') : '<p>Nothing is waiting on this event right now.</p>') + '</div>'
      + '<div class="w366box"><h3>Details</h3>' + (det.length ? det.map(function (x) { return '<div class="w366row"><span class="tt"><span>' + E(x[0]) + '</span><b style="font-weight:400" data-w198skip>' + E(x[1]) + '</b></span></div>'; }).join('') : '<p>No notes on this event yet.</p>')
      + '<div><button type="button" class="w366lnk" data-w366sheet="1">Photos, past editions and the full card</button></div></div>'
      + '</div><div class="side">'
      + (canAsk ? '<div class="w366askb"><span class="lb">Ask the Hub</span><h3>Questions for ' + E(as[0]) + '</h3><p>The Hub suggests these because of your role. Pick one, or ask your own.</p>' + as[1].map(function (q) { return '<button type="button" class="w366ask" data-w366ask="' + E(q) + '">' + E(q) + '</button>'; }).join('') + '</div>' : '')
      + '</div></div>';
  }
  function moneyHtml(f, d) {
    var m = d.money || {}, ik = d.in_kind || {}, edit = canEdit() && d.staff;
    var camps = (d.campaigns || []), shown = camps.filter(function (c) { return c.on || c.status !== 'done'; }), hidden = camps.length - shown.length;
    var typed = f.raised != null && f.raised !== '' && Number(f.raised) !== Number(m.raised || 0);
    var main = '<div class="w366box"><h3>What counts toward this event</h3>';
    if (d.staff) {
      main += '<p>Tick the campaigns whose gifts count. Raised is the sum of those gifts, however each one arrived.</p>'
        + (shown.length ? shown.map(function (c) {
          var note = c.other_event ? 'Counts toward ' + c.other_event : (c.donate_key ? 'hub.welfareavenue.com/give/?c=' + c.donate_key : (c.type || 'campaign')) + ' \u00b7 ' + n1(c.gifts, '1 gift', 'N gifts');
          return '<label class="w366row"><input type="checkbox" data-w366camp="' + c.id + '"' + (c.on ? ' checked' : '') + (edit && !c.other_event ? '' : ' disabled') + '><span class="tt"><b data-w198skip>' + E(c.name) + '</b><span>' + E(note) + '</span></span><b>' + E(money(c.raised)) + '</b></label>';
        }).join('') : '<p>No campaigns yet. Make one in the CRM, then tick it here.</p>')
        + (hidden ? '<p style="margin-top:8px">' + n1(hidden, '1 finished campaign is', 'N finished campaigns are') + ' not shown.</p>' : '')
        + '<div><a class="w366lnk" data-w124go="#crm/campaigns">Campaigns in the CRM</a></div>';
    } else main += '<p>The gifts on the campaigns the team ticked for this event.</p>';
    main += '<h3 style="margin-top:14px">Latest gifts</h3>' + ((m.latest || []).length ? '<div style="overflow-x:auto"><table class="w366tbl">' + m.latest.map(function (g) { return '<tr><td>' + E(localDay(g.at)) + '</td><td>' + E((KIND[g.kind] || 'Gift') + ' \u00b7 ' + (HOW[g.how] || g.how)) + '</td><td>' + E(money(g.amount)) + '</td></tr>'; }).join('') + '</table></div>' : '<p>No gifts recorded yet.</p>')
      + (d.staff && d.crm ? '<div><a class="w366lnk" data-w124go="#crm/gifts">Every gift, with its donor, in the CRM</a></div>' : '') + '</div>';
    var side = '<div class="w366box"><h3>How it came in</h3>' + ((m.by_method || []).length ? m.by_method.map(function (x) { return '<div class="w366kv"><span>' + E(HOW[x.how] || x.how) + ' <span style="color:' + MUTED + '">(' + x.n + ')</span></span><b>' + E(money(x.total)) + '</b></div>'; }).join('') : '<p>Nothing yet.</p>')
      + (typed ? '<div class="w366kv" style="border-top:1px solid rgba(16,63,57,.12);margin-top:6px;padding-top:10px"><span>Typed on the event</span><b>' + E(money(f.raised)) + '</b></div><p>The typed figure differs from the gifts on record. Record the missing gifts in the CRM so the total is real.</p>' : '')
      + (Number(ik.items_all) ? '<div class="w366kv" style="border-top:1px solid rgba(16,63,57,.12);margin-top:6px;padding-top:10px"><span>Items given in kind</span><b>' + Number(ik.items_in).toLocaleString('en-CA') + ' counted</b></div>' : '') + '</div>'
      + (d.staff && d.crm ? '<div class="w366note"><b>Got an e-Transfer, cash or a cheque?</b><span>Record it in the CRM with this event\u2019s campaign and it joins the total here. No card fee, and the receipt comes from the same place.</span><div><a class="w366btn go sm" data-w124go="#crm/gifts">Record a gift in the CRM</a></div></div>' : '');
    return '<div class="w366cols"><div class="main">' + main + '</div><div class="side">' + side + '</div></div>';
  }
  function pickHtml(kind, list, label, name) {
    if (!canEdit() || !list || !list.length) return '';
    return '<div class="w366pick"><label for="w366p' + kind + '" style="font-weight:700;font-size:14px">' + E(label) + '</label><select id="w366p' + kind + '"><option value="">Choose\u2026</option>' + list.map(function (x) { return '<option value="' + E(x.id) + '">' + E(name(x)) + '</option>'; }).join('') + '</select><button type="button" class="w366btn sm" data-w366link="' + kind + '">Link it</button></div>';
  }
  function formsHtml(f, d) {
    var fs = (d.forms || {}).linked || [], total = fs.reduce(function (a, x) { return a + Number(x.n || 0); }, 0), edit = canEdit();
    return '<div class="w366box"><h3>' + n1(fs.length, '1 form', 'N forms') + ' \u00b7 ' + n1(total, '1 answer', 'N answers') + '<small>Forms live in the CRM. This is their view for this event.</small></h3>'
      + (fs.length ? fs.map(function (x) {
        var open = !!S.peek[x.id], pk = S.peek[x.id];
        var peek = !open ? '' : '<div class="w366peek">' + (pk === 'busy' ? 'Loading the latest answers\u2026' : pk === 'err' ? 'The answers open in the CRM.' : !pk.length ? 'No answers yet.' : pk.map(function (a) { return '<div><b data-w198skip>' + E(a.name) + '</b> \u00b7 ' + E(localDay(a.at)) + (a.picked ? ' \u00b7 <span data-w198skip>' + E(a.picked) + '</span>' : '') + '</div>'; }).join('')) + '</div>';
        return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(x.title) + '</b><span>' + E((x.lang === 'fr' ? 'French' : 'English') + ' \u00b7 ' + (x.status === 'published' ? 'live' : x.status) + (x.week ? ' \u00b7 ' + x.week + ' this week' : '')) + '</span></span>'
          + '<span class="rt"><b>' + E(n1(Number(x.n), '1 answer', 'N answers')) + '</b>'
          + (d.crm ? '<button type="button" class="w366btn sm" data-w366peek="' + x.id + '" aria-expanded="' + open + '">' + (open ? 'Hide' : 'Peek') + '</button><a class="w366lnk" data-w124go="#crm/forms/' + x.id + '">Open in the CRM</a>' : '')
          + (edit ? '<button type="button" class="w366lnk" data-w366unlink="form:' + x.id + '">Unlink</button>' : '') + '</span>' + peek + '</div>';
      }).join('') : '<p>No form is linked to this event yet.</p>')
      + pickHtml('form', (d.forms || {}).other, 'Link a form from the CRM', function (x) { return x.title + ' (' + (x.lang === 'fr' ? 'French' : 'English') + (x.status === 'draft' ? ', draft' : '') + ')'; })
      + (d.crm ? '<div><a class="w366lnk" data-w124go="#crm/forms">Make a new form in the CRM</a></div>' : '') + '</div>';
  }
  function volsHtml(f, d) {
    var v = d.volunteers || {}, bs = v.by_status || {}, edit = canEdit();
    var main = '<div class="w366box"><h3>Shifts and volunteer events</h3>'
      + ((v.shifts || []).length ? v.shifts.map(function (s) {
        return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(s.title || 'Shift') + '</b><span>' + E([day(s.event_date), s.start_time ? String(s.start_time).slice(0, 5) : '', s.location].filter(Boolean).join(' \u00b7 ')) + '</span></span><span class="rt"><b>' + E(n1(Number(s.people), '1 person', 'N people')) + '</b>'
          + (edit ? '<button type="button" class="w366lnk" data-w366unlink="shift:' + s.id + '">Unlink</button>' : '') + '</span></div>';
      }).join('') : '<p>No shifts yet.' + (v.applied ? ' The ' + n1(Number(v.applied), 'person', 'N people') + ' who signed up wait here until a date is added.' : '') + '</p>')
      + pickHtml('shift', v.other_shifts, 'Link a volunteer event', function (x) { return x.title + ' (' + day(x.event_date) + ')'; })
      + '<h3 style="margin-top:16px">Roles</h3>' + ((v.roles || []).length ? v.roles.map(function (r) { return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(r.name) + '</b></span><span style="color:' + MUTED + ';font-size:14px">' + (r.spots ? E(n1(Number(r.spots), '1 spot', 'N spots')) : 'spots not set') + '</span></div>'; }).join('') : '<p>No roles yet. The fundraising team sets them in the Volunteer Manager.</p>') + '</div>';
    var known = STAGE.map(function (x) { return x[0]; }), other = Object.keys(bs).filter(function (k) { return known.indexOf(k) < 0; }).reduce(function (a, k) { return a + Number(bs[k]); }, 0);
    var side = '<div class="w366box"><h3>People<small>' + Number(v.applied || 0) + ' signed up</small></h3>' + STAGE.filter(function (x) { return bs[x[0]]; }).map(function (x) { return '<div class="w366kv"><span>' + E(x[1]) + '</span><b>' + Number(bs[x[0]]) + '</b></div>'; }).join('') + (other ? '<div class="w366kv"><span>Other</span><b>' + other + '</b></div>' : '') + (!v.applied ? '<p>Nobody has signed up yet.</p>' : '')
      + '<div style="margin-top:8px"><a class="w366btn go sm" data-w124go="#volunteering/fundraisers/' + E(f.id) + '">Open in the Volunteer Manager</a></div><p style="margin-top:8px">Roles, shifts, the roster and hours are edited there. Nobody is messaged until a person presses Send.</p></div>';
    return '<div class="w366cols"><div class="main">' + main + '</div><div class="side">' + side + '</div></div>';
  }
  function linksHtml(f, d) {
    var L = d.links || {}, ps = L.linked || [], edit = canEdit();
    return '<div class="w366box"><h3>Link pages<small>Views, visitors and clicks over the last 30 days</small></h3>'
      + (ps.length ? ps.map(function (p) {
        var src = (p.sources || []).map(function (s) { return '<span class="w366chip"><b>' + Number(s.n) + '</b> ' + E(s.src) + '</span>'; }).join('');
        return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(p.title || p.slug) + '</b><span>hub.welfareavenue.com/links/' + E(p.slug) + ' \u00b7 ' + E(p.status) + '</span></span>'
          + '<span class="rt"><span class="w366chip"><b>' + Number(p.views) + '</b> views</span><span class="w366chip"><b>' + Number(p.visitors) + '</b> visitors</span><span class="w366chip"><b>' + Number(p.clicks) + '</b> clicks</span>'
          + (edit ? '<button type="button" class="w366lnk" data-w366unlink="linkpage:' + p.id + '">Unlink</button>' : '') + '</span>'
          + (src ? '<div class="w366chips" style="flex-basis:100%"><span style="font-size:13.5px;color:' + MUTED + ';align-self:center">Where they came from:</span>' + src + '</div>' : '') + '</div>';
      }).join('') : '<p>No link page is linked to this event yet. Link pages are the Hub\u2019s link-in-bio pages, made in the Content Studio.</p>')
      + pickHtml('linkpage', L.other, 'Link a link page', function (x) { return (x.title || x.slug) + ' (/links/' + x.slug + ')'; })
      + '<div><a class="w366lnk" data-w124go="#studio/pages">Link pages in the Content Studio</a></div></div>';
  }
  function tasksHtml(f, tasks) {
    if (!f.project_id) return '<div class="w366box"><h3>Tasks</h3><p>This event has no project yet. Link one from Edit event, and its tasks show here.</p>' + (canEdit() ? '<div><button type="button" class="w366btn sm" data-w124fedit="' + E(f.id) + '">Edit event</button></div>' : '') + '</div>';
    var open = openTasks(tasks), done = tasks.filter(function (t) { return t.done && String(t.status || '').toLowerCase() !== 'discarded'; }).length, t0 = todayYmd();
    open.sort(function (a, b) { return String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')); });
    var total = open.length + done;
    return '<div class="w366box"><h3>Tasks<small>' + open.length + ' open \u00b7 ' + done + ' done</small></h3>'
      + (total ? '<div class="w366pb gr" role="img" aria-label="' + done + ' of ' + total + ' tasks done"><i style="width:' + (done / total * 100).toFixed(1) + '%"></i></div>' : '')
      + (open.length ? open.slice(0, 8).map(function (t) { var late = t.due_date && t.due_date < t0; return '<button type="button" class="w366row" data-w366task="' + E(t.id) + '"><span class="tt"><b data-w198skip>' + E(t.title) + '</b><span>' + E((t.owner || 'No owner') + (t.due_date ? ' \u00b7 due ' + day(t.due_date) : ' \u00b7 no date')) + (late ? ' \u00b7 <b style="color:#8a2f22">past its date</b>' : '') + '</span></span><span class="go">Open \u2192</span></button>'; }).join('') : '<p>No open tasks you can see on this project.</p>')
      + (open.length > 8 ? '<p style="margin-top:8px">' + (open.length - 8) + ' more on the project board.</p>' : '')
      + '<div><a class="w366btn go sm" data-w124go="#project/' + E(f.project_id) + '">Open the project board</a></div></div>';
  }
  function pageHtml(f) {
    var k = K(), d = S.d && S.dId === S.id ? S.d : null, tasks = tasksOf(f.project_id), edit = canEdit();
    var st = onNow(f) ? '<span class="st" style="background:' + GREEN + ';color:' + CREAM + ';font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:5px 10px;border-radius:999px">On now</span>' : (k.stTag ? k.stTag(f.status) : '');
    var acts = '';
    if (edit) { acts += '<button type="button" class="w366btn go" data-w124fedit="' + E(f.id) + '">Edit event</button>'; if (f.status !== 'done' && f.status !== 'idea' && f.precision !== 'none') acts += '<button type="button" class="w366btn" data-w124fdone="' + E(f.id) + '">Record the result</button>'; }
    if (f.sop_training_id) acts += '<a class="w366btn" data-w124go="#training/t/' + E(f.sop_training_id) + '">Playbook</a>';
    var html = '<div class="w366pg"><button type="button" class="w366back" data-w124go="#fundevents">\u2190 All events</button>'
      + '<div class="w366top"><div style="min-width:0"><div class="w366sub">' + st + '<span>' + E(k.when ? k.when(f) : '') + '</span></div><h2 data-w198skip>' + E(f.title) + '</h2><div class="w366sub">' + (f.lead ? 'Lead: <b style="color:' + INK + '" data-w198skip>' + E(f.lead) + '</b>' : 'No lead yet') + (f.partners ? '<span>\u00b7 With <span data-w198skip>' + E(f.partners) + '</span></span>' : '') + '</div></div><div class="w366acts">' + acts + '</div></div>';
    if (S.err) return html + '<p class="w366err">' + E(S.err) + '</p></div>';
    if (!d) return html + '<div class="w366box"><p>Loading this event\u2026</p></div></div>';
    var m = d.money || {}, ik = d.in_kind || {}, v = d.volunteers || {}, goal = Number(f.target_max || f.target_min || 0), open = openTasks(tasks);
    var raised = Number(m.raised || 0) || (f.raised != null && f.raised !== '' ? Number(f.raised) : 0);
    html += '<div class="w366stats">'
      + '<div class="w366st dk"><span class="lb">Raised</span><span class="nb">' + E(money(raised)) + '</span>' + (goal ? '<div class="w366pb dk" role="img" aria-label="' + E(money(raised) + ' of ' + money(goal)) + '"><i style="width:' + Math.min(100, raised / goal * 100).toFixed(1) + '%"></i></div>' : '') + '<span class="sm">' + (goal ? 'of ' + E(money(goal)) + ' \u00b7 ' : '') + (Number(m.gifts) ? E(n1(Number(m.gifts), '1 gift', 'N gifts')) : (raised ? 'typed on the event' : 'no gifts yet')) + '</span></div>'
      + (Number(ik.items_all) ? '<div class="w366st"><span class="lb">Items collected</span><span class="nb">' + Number(ik.items_in).toLocaleString('en-CA') + '</span><span class="sm">counted, of ' + Number(ik.items_all).toLocaleString('en-CA') + ' pledged or received</span></div>' : '')
      + (d.staff ? '<div class="w366st"><span class="lb">Volunteers</span><span class="nb">' + Number(v.applied || 0) + '</span><span class="sm">signed up' + (Number((v.by_status || {}).received) ? '. ' + Number(v.by_status.received) + ' waiting to hear back.' : '') + '</span></div>'
        + '<div class="w366st"><span class="lb">Tasks</span><span class="nb">' + open.length + '</span><span class="sm">' + (f.project_id ? 'open of ' + tasks.length : 'no project yet') + '</span></div>' : '')
      + '</div>';
    var tabs = tabsFor(d); if (!tabs.some(function (t) { return t[0] === S.tab; })) S.tab = 'overview';
    html += '<div class="w366tabs" role="tablist" aria-label="Event sections">' + tabs.map(function (t) { return '<button type="button" role="tab" class="w366tab" data-w366tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + E(t[1]) + '</button>'; }).join('') + '</div>';
    if (S.saving) html += '<p class="w366err" role="status">' + E(S.saving) + '</p>';
    html += '<div data-w366body="' + S.tab + '">' + (S.tab === 'money' ? moneyHtml(f, d) : S.tab === 'forms' ? formsHtml(f, d) : S.tab === 'vols' ? volsHtml(f, d) : S.tab === 'links' ? linksHtml(f, d) : S.tab === 'tasks' ? tasksHtml(f, tasks) : overviewHtml(f, d, tasks)) + '</div>';
    return html + '</div>';
  }

  /* ---------- painting (called by wave124's fundPaint) ---------- */
  function paint(h) {
    try {
      var k = K(); if (!k.state || !k.byId) return false;
      var id = hashId();
      if (id && k.byId(id)) {
        if (S.id !== id) { S.id = id; S.tab = 'overview'; S.peek = {}; S.d = null; S.err = ''; S.saving = ''; }
        h.innerHTML = pageHtml(k.byId(id));
        if (!S.d || S.dId !== id || Date.now() - S.dAt > 30000) loadEvent(false).then(function () { if (hashId() === id) repaint(); });
        try { document.title = k.byId(id).title + ' \u00b7 Welfare Avenue Hub'; } catch (e) { console.warn('wave366 title', e); }
        return true;
      }
      S.id = null;
      h.innerHTML = listHtml(); S.rise = false;
      if (!S.list || Date.now() - S.listAt > 60000) loadList(false).then(function () { if (!hashId()) repaint(); });
      return true;
    } catch (e) { console.warn('wave366 paint', e); return false; }
  }
  function host() { return document.getElementById('w124fund'); }
  function repaint() { var h = host(); if (h && document.querySelector('.panel.active#fundevents')) paint(h); }
  function link(kind, ref, on) {
    if (!S.id || S.saving) return;
    S.saving = on ? 'Linking\u2026' : 'Unlinking\u2026'; repaint();
    rpc('wa366_link', { p_event: Number(S.id), p_kind: kind, p_ref: Number(ref), p_on: !!on }).then(function () { S.saving = ''; S.listAt = 0; return loadEvent(true); }, function (e) { S.saving = 'That did not save: ' + String(e.message || e); return loadEvent(true); }).then(repaint);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#w124fund')) return;
    var el;
    if ((el = t.closest('[data-w366f]'))) { S.filter = el.getAttribute('data-w366f'); S.rise = true; repaint(); return; }
    if ((el = t.closest('[data-w366ev]'))) { if (t.closest('a,button')) return; location.hash = '#fundevents/' + el.getAttribute('data-w366ev'); return; }
    if ((el = t.closest('[data-w366tab]'))) { S.tab = el.getAttribute('data-w366tab'); repaint(); var nb = host() && host().querySelector('[data-w366tab="' + S.tab + '"]'); if (nb) nb.focus(); return; }
    if ((el = t.closest('[data-w366do]'))) {
      var what = el.getAttribute('data-w366do'), f = ev();
      if (what === 'edit' || what === 'done') { var b = host().querySelector(what === 'edit' ? '[data-w124fedit]' : '[data-w124fdone]'); if (b) b.click(); else if (f && K().openFund) K().openFund(f); }
      else { S.tab = what; repaint(); }
      return;
    }
    if ((el = t.closest('[data-w366sheet]'))) { var f2 = ev(); if (f2 && K().openFund) K().openFund(f2); return; }
    if ((el = t.closest('[data-w366ask]'))) { if (window.w320 && window.w320.ask) window.w320.ask(el.getAttribute('data-w366ask'), true); return; }
    if ((el = t.closest('[data-w366peek]'))) {
      var fid = el.getAttribute('data-w366peek');
      if (S.peek[fid]) { delete S.peek[fid]; repaint(); return; }
      S.peek[fid] = 'busy'; repaint();
      rpc('wa366_form_peek', { p_form: Number(fid) }).then(function (rows) { if (S.peek[fid]) S.peek[fid] = rows || []; }, function () { if (S.peek[fid]) S.peek[fid] = 'err'; }).then(repaint);
      return;
    }
    if ((el = t.closest('[data-w366link]'))) { var kind = el.getAttribute('data-w366link'), sel = document.getElementById('w366p' + kind); if (sel && sel.value) link(kind, sel.value, true); return; }
    if ((el = t.closest('[data-w366unlink]'))) { var p = el.getAttribute('data-w366unlink').split(':'); if (el.getAttribute('data-sure') === '1') link(p[0], p[1], false); else { el.setAttribute('data-sure', '1'); el.textContent = 'Unlink it?'; } return; }
    if ((el = t.closest('[data-w366task]'))) { try { if (window.w116Board && window.w116Board.open) window.w116Board.open(Number(el.getAttribute('data-w366task'))); } catch (x) { console.warn('wave366 task', x); } return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.matches || !t.matches('#w124fund [data-w366camp]')) return;
    link('campaign', t.getAttribute('data-w366camp'), t.checked);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.matches && t.matches('#w124fund .w366card')) { e.preventDefault(); location.hash = '#fundevents/' + t.getAttribute('data-w366ev'); }
  });

  window.w366 = { paint: paint, repaint: repaint, state: function () { return S; }, load: loadEvent, list: loadList };
})();
/* =====================================================================
   WA v110 boot veil + self-provisioning + access requests (08/08/26)$w366_16$,
          $w366_17$/* =====================================================================
   WA v110 boot veil + self-provisioning + access requests (08/08/26)$w366_17$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = 'e11ae5763ad0d5b2d36236a04862dec1' then raise exception 'Nothing was changed: this has already been run.'; end if;
  if v_md5 <> '428b7aeeed264971385f92c846888c73' then raise exception 'Nothing was changed: the live page is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    n := (length(v) - length(replace(v, edits[i][1], ''))) / length(edits[i][1]);
    if n <> 1 then raise exception 'Nothing was changed: edit % matches % places.', i, n; end if;
    v := replace(v, edits[i][1], edits[i][2]);
  end loop;
  if md5(v) <> 'e11ae5763ad0d5b2d36236a04862dec1' or octet_length(v) <> 9458008 then raise exception 'Nothing was changed: the edited page does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> 'e11ae5763ad0d5b2d36236a04862dec1' then raise exception 'post-check failed: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave366 undo', '428b7aeeed264971385f92c846888c73', 'e11ae5763ad0d5b2d36236a04862dec1', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, md5(string_agg(content, '' order by part)) as live_md5 from public.site_files where path = 'index.html';
