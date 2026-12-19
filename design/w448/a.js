/* wave448 (19/12/26, Steel: "Plan ... should be the first thing someone does", Messages, Wrap up, Recipes, Inventory and Settings on the one design).
   An event reads Plan, Team, Messages, Itinerary, Wrap up, Checklist. Plan holds the basics the messages need; Messages is one list of rounds plus
   who has answered; Wrap up is seven things in order. Recipes is one library for Montreal and Toronto. Inventory keeps Ibrahim's storage app as its
   engine (its dialogs, scanner, labels and safe saves) under Hub pages, with restock orders that go to Finance. Nothing here sends without a person
   pressing Send. The older cards stay in the page, hidden, only where one of their windows is still used. ASCII only once built. */
(function () {
  'use strict';
  if (window.w448) return;
  var ROLES = [['team_leader', 'Team leader', 'Team leaders'], ['cook', 'Cook', 'Cooks'], ['driver', 'Driver', 'Drivers'], ['server', 'Server', 'Servers'], ['dishwasher', 'Dishwasher', 'Dishwashers'], ['photographer', 'Photographer', 'Photographers'], ['videographer', 'Videographer', 'Videographers'], ['community_debrief', 'Community lead', 'Community leads'], ['data_coordinator', 'Data coordinator', 'Data coordinators']];
  var X = {}, SPOT = '';
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function low(s) { try { return String(s == null ? '' : s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return String(s || '').toLowerCase(); } }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b || a + 's'); }
  function say(m) { try { toast(m); } catch (e) { /* fine */ } }
  function msgOf(e) { return String((e && (e.message || e.details)) || e || 'Something went wrong').replace(/^.*?ERROR:\s*/, '').slice(0, 220); }
  function staff() { try { return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  async function rpc(f, a) { var r = await db.rpc(f, a || {}); if (r && r.error) throw r.error; return r ? r.data : null; }
  async function q(p) { var r = await p; if (r && r.error) throw r.error; return (r && r.data) || []; }
  function rk(r) { var k = low(r); return k === 'community_talker' ? 'community_debrief' : k; }
  function role(k, many) { k = rk(k); var x = ROLES.filter(function (r) { return r[0] === k; })[0]; return x ? x[many ? 2 : 1] : 'Volunteer' + (many ? 's' : ''); }
  function today() { try { return window.w342.today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function dt(iso) { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); }
  function days(iso) { return Math.round((dt(iso) - dt(today())) / 864e5); }
  function day(iso, o) { if (!iso) return ''; return dt(iso).toLocaleDateString('en-CA', Object.assign({ timeZone: 'UTC', month: 'short', day: 'numeric' }, o || {})).replace(/\./g, ''); }
  function wday(iso) { return day(iso, { weekday: 'short' }); }
  function money(n) { if (n == null || n === '') return ''; n = Number(n); return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || 'them'; }
  function put(el, h) { if (el && el.__h !== h) { el.__h = h; el.innerHTML = h; return true; } return false; }
  function copy(t, w) { try { navigator.clipboard.writeText(t).then(function () { say(w + ' copied'); }, function () { say('Select the text and copy it'); }); } catch (e) { say('Select the text and copy it'); } }
  var IC = { search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', chev: '<path d="m9 6 6 6-6 6"/>', out: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.500A1.500 1.500 0 0 0 5 7.500v10A1.500 1.500 0 0 0 6.500 19h10a1.500 1.500 0 0 0 1.500-1.500V14"/>', gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', way: '<path d="M12 21V3M6 5.500h9l2.500 2-2.500 2H6zM18 12H9l-2.500 2L9 16h9z"/>', scan: '<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M7 12h10"/>', dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', pen: '<path d="m4 20 1-4L16 5l3 3L8 19z"/>', cart: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16" cy="19" r="1.300"/>' };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  function btn(t, act, o) { o = o || {}; return '<button type="button" class="vm-b' + (o.k ? ' ' + o.k : '') + '" data-vb="' + act + '"' + (o.v != null ? ' data-v="' + E(o.v) + '"' : '') + (o.off ? ' disabled' : '') + '>' + (o.i ? ic(o.i) : '') + (o.only ? '<span class="vm-vh">' + E(t) + '</span>' : E(t)) + '</button>'; }
  function link(t, h, o) { o = o || {}; return '<a class="vm-b' + (o.k ? ' ' + o.k : '') + '" href="' + E(h) + '"' + (/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '') + '>' + (o.i ? ic(o.i) : '') + E(t) + '</a>'; }
  function opts(l, c) { return l.map(function (x) { return '<option value="' + E(x[0]) + '"' + (String(c == null ? '' : c) === String(x[0]) ? ' selected' : '') + '>' + E(x[1]) + '</option>'; }).join(''); }
  function seg(l, cur, act, label) { return '<div class="vm-seg" role="group" aria-label="' + E(label) + '">' + l.map(function (c) { return '<button type="button" data-vb="' + act + '" data-v="' + E(c[0]) + '" aria-pressed="' + (String(cur) === String(c[0])) + '">' + E(c[1]) + (c[2] != null ? '<i>' + c[2] + '</i>' : '') + '</button>'; }).join('') + '</div>'; }
  function fld(l, html, hint) { return '<label class="vm-f"><span>' + E(l) + '</span>' + html + (hint ? '<small>' + E(hint) + '</small>' : '') + '</label>'; }
  function fold(id, t, h, open) { return '<details class="vm-fold" data-vbd="' + id + '"' + (open ? ' open' : '') + '><summary>' + ic('chev') + t + '</summary>' + h + '</details>'; }
  function chip(t, k) { return '<span class="vm-c' + (k ? ' ' + k : '') + '">' + E(t) + '</span>'; }
  function skel(n) { var s = ''; while (n--) s += '<i></i>'; return '<div class="vm-sk" role="status" aria-label="Loading">' + s + '</div>'; }
  function val(id) { var el = document.getElementById(id); return el ? String(el.value).trim() : ''; }

  /* ---------- the panel ---------- */
  var P = { el: null };
  function panel(draw, wide) {
    if (P.el) shut(true);
    var el = document.createElement('div'); el.className = 'vm-panel' + (wide ? ' wide' : ''); el.id = 'w448panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'w448pt');
    el.innerHTML = '<div class="bk" data-vb="shut"></div><div class="pn" tabindex="-1"></div>'; P = { el: el, draw: draw, back: document.activeElement };
    document.body.appendChild(el); redraw(true); void el.offsetWidth; el.classList.add('in');
  }
  function redraw(fresh) {
    if (!P.el) return; var keep = {}; if (!fresh) [].forEach.call(P.el.querySelectorAll('.bd [id]'), function (e) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) keep[e.id] = e.type === 'checkbox' ? e.checked : e.value; });
    var v = P.draw(), pn = P.el.querySelector('.pn'), bd = pn.querySelector('.bd'), top = bd ? bd.scrollTop : 0, a = document.activeElement, id = a && pn.contains(a) ? a.id : '';
    pn.innerHTML = '<header><div><h2 id="w448pt" data-w198skip>' + E(v.title) + '</h2>' + (v.sub ? '<p>' + v.sub + '</p>' : '') + '</div>' + btn('Close', 'shut', { i: 'x', only: 1, k: 'ico' }) + '</header><div class="bd">' + v.body + (v.err ? '<p class="vm-err" role="alert">' + E(v.err) + '</p>' : '') + '</div>' + (v.foot ? '<footer>' + v.foot + '</footer>' : '');
    if (!v.clean) Object.keys(keep).forEach(function (k) { var e = document.getElementById(k); if (e && pn.contains(e)) { if (e.type === 'checkbox') e.checked = keep[k]; else e.value = keep[k]; } });
    var n = id && document.getElementById(id); if (n) n.focus();
    pn.querySelector('.bd').scrollTop = fresh ? 0 : top; if (fresh) try { pn.focus({ preventScroll: true }); } catch (e) { /* fine */ }
  }
  function shut(now) { var el = P.el, b = P.back; if (!el) return; P = { el: null }; el.classList.remove('in'); if (now === true) el.remove(); else setTimeout(function () { el.remove(); }, 200); if (b && document.contains(b)) try { b.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
  document.addEventListener('keydown', function (e) {
    if (!P.el) return; if (e.key === 'Escape') { e.stopPropagation(); shut(); return; } if (e.key !== 'Tab') return;
    var f = [].filter.call(P.el.querySelectorAll('button,a[href],input,select,textarea,summary'), function (x) { return !x.disabled && x.offsetParent; }); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }, true);
  var ACT = {};   /* what the open panel's own buttons do */

  /* ---------- the event ---------- */
  function ev() { var e = null; try { WA_VOL_EVENTS.forEach(function (x) { if (x.id === WA_VOL_EVENT) e = x; }); } catch (x) { /* fine */ } return e; }
  function det() { try { return WA_VOL_DETAIL && WA_VOL_DETAIL.id === WA_VOL_EVENT ? WA_VOL_DETAIL : null; } catch (e) { return null; } }
  function EV(id) { return X[id] = X[id] || { at: {}, open: {} }; }
  function need(k, fn, ms) { var e = ev(); if (!e) return; var S = EV(e.id); if (S['b_' + k] || Date.now() - (S.at[k] || 0) < (ms || 60000)) return; S['b_' + k] = 1; Promise.resolve().then(function () { return fn(e.id); }).then(function (v) { S[k] = v; S['e_' + k] = ''; }, function (x) { S['e_' + k] = msgOf(x); }).then(function () { S['b_' + k] = 0; S.at[k] = Date.now(); pulse(); }); }
  function stale(id) { [].slice.call(arguments, 1).forEach(function (k) { EV(id).at[k] = 0; }); pulse(); }
  function pulse() { var r = document.querySelector('#w119.w307'); if (r) onEvent(r, r.getAttribute('data-w307tab') || 'team'); }
  function pane(r, id) { var p = r.querySelector(':scope > #' + id); if (!p) { p = document.createElement('section'); p.id = id; p.className = 'vm-pane'; r.appendChild(p); } return p; }
  function busyIn(p) { var a = document.activeElement; return a && p.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName); }
  function go(t) { try { w342.tabTo(t); } catch (e) { /* fine */ } }
  function gone(r) { var s = low(r.status); return s === 'cancelled' || s === 'unavailable' || r.confirm_status === 'declined'; }
  function conf(r) { return low(r.status) === 'confirmed' || r.confirm_status === 'confirmed'; }
  function placed() { var D = det(); return ((D && D.roster) || []).filter(function (r) { return !gone(r) && !(window.w342 && w342.toPlace(r)); }); }
  function rowOf(e) { var S = EV(e.id); return S.row || null; }
  var COLS = 'id,code,event_date,start_time,location,format,kitchen_place,kitchen_contact,kitchen_shift,ingredients_note,planned_meals,plan_note,budget,status,kind,photos_album_url,content_brief,photos_folder_id';
  function missing(w) { var m = []; if (!w) return m; if (!w.start_time) m.push('the start time'); if (!w.format) m.push('how the food is made'); else if (w.format === 'community_kitchen' && !w.kitchen_place) m.push('the kitchen'); if (!w.planned_meals) m.push('how many meals'); return m; }
  function listed(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function firstTab(id) { var e = null; try { WA_VOL_EVENTS.forEach(function (x) { if (x.id === Number(id)) e = x; }); } catch (x) { /* fine */ } if (!e) return 'plan'; if (days(e.event_date) < 0) return 'wrap'; return missing(Object.assign({}, e, rowOf(e) || {})).length ? 'plan' : 'team'; }

  function onEvent(r, tab) {
    var e = ev(); if (!e || !staff()) return; var S = EV(e.id);
    need('row', async function (id) { return (await q(db.from('volunteer_events').select(COLS).eq('id', id)))[0] || e; });
    badge(r, S, e); if (S.tab !== tab) { S.tab = tab; var tb = r.querySelector('#w307tabs'), tl = tb && tb.querySelector('[aria-selected="true"]'); if (tl && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = tl.offsetLeft - (tb.clientWidth - tl.offsetWidth) / 2; }
    if (tab === 'plan') {
      need('recipes', loadRecipes, 120000); if (!SPOT) { SPOT = ' '; q(db.from('app_config').select('value').eq('key', 'cook_dropoff_place')).then(function (a) { SPOT = (a[0] && a[0].value) || ' '; pulse(); }, function () { /* the hint stays short */ }); }
      var p = pane(r, 'w448plan'); if (!busyIn(p) && !(S.draft && p.__h)) put(p, planHtml(e, S));
    } else if (tab === 'messages') { need('rounds', function (id) { return rpc('wa448_rounds', { p_event: id }); }, 45000); need('log', function (id) { return w258v.log(id, true); }, 45000); put(pane(r, 'w448msg'), msgHtml(e, S)); }
    else if (tab === 'wrap') {
      need('rounds', function (id) { return rpc('wa448_rounds', { p_event: id }); }, 45000); need('log', function (id) { return w258v.log(id, true); }, 45000);
      need('meals', function (id) { return rpc('wa448_meals', { p_event: id }); }); need('photos', function (id) { return rpc('wa346_photos', { p_event: id, p_on: null }); });
      need('stock', async function (id) { return (await q(db.from('volunteer_inventory_checks').select('*').eq('event_id', id)))[0] || null; }); need('money', function (id) { return rpc('wa441_event_money', { p_event: id }); }, 300000);
      var w = pane(r, 'w448wrap'); if (!busyIn(w)) put(w, wrapHtml(e, S));
    }
  }
  function badge(r, S, e) { var b = r.querySelector('#w307tabs [data-w307tab="plan"]'); if (!b || !S.row) return; var n = days(e.event_date) < 0 ? 0 : missing(S.row).length, t = b.querySelector('.n'); if (!n) { if (t) t.remove(); return; } if (!t) { t = document.createElement('span'); t.className = 'n warn'; b.appendChild(t); } if (t.textContent !== n + ' to set') t.textContent = n + ' to set'; }

  /* ---------- Plan ---------- */
  function planHtml(e, S) {
    var w = S.row; if (!w) return S.e_row ? '<div class="vm-none"><b>The plan did not load</b><p>' + E(S.e_row) + '</p>' + btn('Try again', 'again', { v: 'row' }) + '</div>' : skel(5);
    var d = Object.assign({}, w, S.draft || {}), m = missing(w), past = days(e.event_date) < 0, ck = d.format === 'community_kitchen', place = low(d.location) === 'montreal' ? '' : d.location || '';
    var why = document.querySelector('#w191stages .w191ctx > span'), tip = why && !past ? String(why.textContent || '').trim() : '';
    var h = '<section class="vm-card"><div class="vm-ch"><h3>The basics</h3>' + (past ? '' : m.length ? chip('Still to set: ' + listed(m), 'wait') : '<span class="vm-okline">' + ic('check') + 'Ready for the team</span>') + '</div>'
      + '<div class="vb-form"><div class="vb-3">' + fld('Date', '<input type="date" id="vp_event_date" data-vp="event_date" value="' + E(d.event_date) + '">') + fld('Serving starts', '<input type="time" id="vp_start_time" data-vp="start_time" value="' + E(String(d.start_time || '').slice(0, 5)) + '">') + fld('Meals planned', '<input type="number" inputmode="numeric" min="0" max="2000" id="vp_planned_meals" data-vp="planned_meals" value="' + E(d.planned_meals) + '" placeholder="80">') + '</div>'
      + '<div class="vm-f"><span id="vpf">How the food is made</span>' + seg([['home_cooked', 'At each cook’s home'], ['community_kitchen', 'In one kitchen']], d.format, 'pfmt', 'How the food is made') + '</div>'
      + (ck ? '<div class="vb-3">' + fld('Kitchen, name and address', '<input id="vp_kitchen_place" data-vp="kitchen_place" value="' + E(d.kitchen_place) + '">') + fld('Cooking hours', '<input id="vp_kitchen_shift" data-vp="kitchen_shift" value="' + E(d.kitchen_shift) + '" placeholder="9:00 to 12:30">') + fld('Who opens it', '<input id="vp_kitchen_contact" data-vp="kitchen_contact" value="' + E(d.kitchen_contact) + '">') + '</div>' + fld('Ingredients: when and where they arrive', '<input id="vp_ingredients_note" data-vp="ingredients_note" value="' + E(d.ingredients_note) + '">') : '')
      + '<div class="vb-2">' + fld('Where we serve', '<input id="vp_location" data-vp="location" value="' + E(place) + '" placeholder="The usual spot' + (SPOT.trim() ? ', ' + E(SPOT) : '') + '">') + fld('Menu and notes', '<input id="vp_plan_note" data-vp="plan_note" value="' + E(d.plan_note) + '" placeholder="Chili, rice and fruit">') + '</div></div>'
      + '<div class="vb-save' + (S.draft ? ' on' : '') + '"><span>' + (S.draft && S.draft.event_date && S.draft.event_date !== w.event_date ? 'The checklist dates move with it. Nobody is told by the Hub, so message the team after.' : 'Not saved yet') + '</span>' + btn('Undo', 'pundo', { k: 'txt' }) + btn(S.saving ? 'Saving…' : 'Save the plan', 'psave', { k: 'pri', off: S.saving }) + '</div></section>';
    if (tip) h += '<div class="vm-tip"><span class="w">' + ic('way') + '</span><div><b>About this date</b><p>' + E(tip) + '</p></div><span class="a"></span></div>';
    /* the food */
    var cooks = placed().filter(function (r) { return rk(r.role) === 'cook'; }), by = {}; (S.recipes || []).forEach(function (x) { by[x.id] = x; });
    var got = cooks.filter(function (c) { return by[c.recipe_id]; }), sum = got.reduce(function (a, c) { return a + (by[c.recipe_id].portions || 0); }, 0), noP = got.filter(function (c) { return !by[c.recipe_id].portions; }).length;
    var line = !cooks.length ? 'Place cooks on the team, then choose what each one makes.' : !got.length ? 'Choose what each cook makes. They see it on their page.' : sum ? 'About ' + sum + ' portions' + (w.planned_meals ? ' for the ' + w.planned_meals + ' meals planned' : '') + (noP ? ', plus ' + pl(noP, 'recipe') + ' with no portion count' : '') + '.' : 'These recipes have no portion count yet.';
    h += '<section class="vm-card"><div class="vm-ch"><h3>The food</h3><span class="vm-acts">' + (got.length ? btn('Shopping list', 'shop', { i: 'cart' }) : '') + link('Recipes', '#volunteering/recipes') + '</span></div><p class="vm-q' + (sum && w.planned_meals && sum < w.planned_meals && !noP ? ' vb-low' : '') + '">' + E(line) + '</p>'
      + (cooks.length ? '<ul class="vb-cooks">' + cooks.map(function (c) { var R = by[c.recipe_id]; return '<li><div><b data-w198skip>' + E(c.person_name || 'Unnamed') + '</b><small>' + (conf(c) ? 'Confirmed' : 'Not confirmed yet') + (R && R.portions ? ', about ' + R.portions + ' portions' : '') + '</small></div><select aria-label="What ' + E(first(c.person_name)) + ' makes" data-vrec="' + c.id + '">' + recOpts(S.recipes, c.recipe_id) + '</select></li>'; }).join('') + '</ul>' : '<div class="vb-mt">' + btn('Go to the team', 'tab', { v: 'team' }) + '</div>') + '</section>';
    /* photos and the partner */
    var ph = placed().filter(function (r) { return /photographer|videographer/.test(rk(r.role)); }), br = w.content_brief || {}, hasB = br.linkedin || br.social || br.notes, pn = null; try { pn = window.w191 && w191.partnerOf ? w191.partnerOf(e.id) : null; } catch (x) { pn = null; }
    h += '<section class="vm-card"><div class="vm-ch"><h3>Photos and partners</h3></div><ul class="vm-checks">'
      + '<li class="' + (ph.some(conf) ? 'ok' : '') + '"><i></i><div><b>' + (ph.length ? E(ph.map(function (r) { return r.person_name; }).join(', ')) : 'No photographer yet') + '</b><small>' + (ph.length ? (ph.some(conf) ? 'Confirmed' : 'Not confirmed yet') : 'Find one on the team page.') + '</small></div>' + (ph.length ? '' : btn('Go to the team', 'tab', { v: 'team' })) + '</li>'
      + '<li class="' + (hasB || w.photos_album_url ? 'ok' : '') + '"><i></i><div><b>' + (hasB ? 'The photo brief is set' : 'No photo brief yet') + '</b><small>' + (w.photos_album_url ? 'With its own album.' : 'Photos go to the shared album.') + ' Photographers read the brief on their page.</small></div>' + btn(hasB ? 'Edit' : 'Write it', 'brief') + '</li>'
      + '<li class="' + (pn && pn.partner_name ? 'ok' : 'na') + '"><i></i><div><b>' + E(pn && pn.partner_name ? 'With ' + pn.partner_name : 'No partner organization') + '</b><small>' + (pn && pn.partner_name ? 'Their people count toward the spots they cover.' : 'Add one when a company or a group serves with us.') + '</small></div>' + btn(pn && pn.partner_name ? 'Edit' : 'Add one', 'partner') + '</li></ul></section>';
    return h;
  }
  function recOpts(L, cur) { var K = [['main', 'Mains'], ['side', 'Sides'], ['snack', 'Snacks and dessert']]; return '<option value="">Choose a recipe</option>' + K.map(function (k) { var l = (L || []).filter(function (x) { return x.active !== false && (x.kind || 'main') === k[0]; }); return l.length ? '<optgroup label="' + k[1] + '">' + l.map(function (x) { return '<option value="' + x.id + '"' + (String(cur) === String(x.id) ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</optgroup>' : ''; }).join(''); }
  async function planSave() {
    var e = ev(), S = EV(e.id), w = S.row, d = S.draft; if (!d || S.saving) return; var p = {}, was = w.event_date;
    Object.keys(d).forEach(function (k) { var v = d[k] === '' ? null : d[k]; if (k === 'planned_meals' && v != null) v = Math.round(Number(v)); if (k === 'location' && !v) v = /toronto/i.test(w.location || '') ? w.location : 'Montreal'; if (k === 'start_time' && v && String(w.start_time || '').slice(0, 5) === v) return; if (String(v == null ? '' : v) !== String(w[k] == null ? '' : w[k])) p[k] = v; });
    if ('event_date' in p && !/^\d{4}-\d\d-\d\d$/.test(p.event_date || '')) { say('The event needs a date'); return; }
    if (p.planned_meals != null && !(p.planned_meals >= 0 && p.planned_meals <= 2000)) { say('Meals planned: a number from 0 to 2,000'); return; }
    if (!Object.keys(p).length) { S.draft = null; repaintPlan(); return; }
    S.saving = 1; repaintPlan(true);
    try {
      var r = await db.from('volunteer_events').update(p).eq('id', e.id); if (r && r.error) throw r.error;
      Object.keys(p).forEach(function (k) { try { if (typeof logChange === 'function') logChange('volunteer_event', e.id, k, w[k], p[k]); } catch (x) { /* audit only */ } });
      Object.assign(w, p); Object.assign(e, p); try { if (w191.S.ev && w191.S.ev.id === e.id) Object.assign(w191.S.ev, p); } catch (x) { /* fine */ }
      S.draft = null; S.saving = 0; S.at.rounds = S.at.money = 0; say('The plan is saved');
      if (p.event_date && p.event_date !== was) { WA_VOL_LOADED = false; WA_VOL_DETAIL = null; await waVolRender(); } else { try { w191.refresh(); } catch (x) { /* fine */ } repaintPlan(true); }
    } catch (x) { S.saving = 0; repaintPlan(true); say('Could not save: ' + msgOf(x)); }
  }
  function repaintPlan() { var p = document.getElementById('w448plan'), e = ev(); if (p && e) { p.__h = null; put(p, planHtml(e, EV(e.id))); } }
  function shopList() {
    var e = ev(), S = EV(e.id), by = {}, n = {}; (S.recipes || []).forEach(function (x) { by[x.id] = x; }); placed().forEach(function (c) { if (rk(c.role) === 'cook' && by[c.recipe_id]) (n[c.recipe_id] = n[c.recipe_id] || []).push(c.person_name); });
    var L = Object.keys(n).map(function (k) { return { r: by[k], who: n[k] }; }), cost = L.reduce(function (a, x) { return a + (Number(x.r.cost) || 0) * x.who.length; }, 0), un = L.filter(function (x) { return !x.r.cost; }).length;
    var txt = L.map(function (x) { return x.r.name + (x.who.length > 1 ? ' (x' + x.who.length + ')' : '') + ' - ' + x.who.join(', ') + '\n' + lines(x.r).map(function (i) { return i.g ? i.g + ':' : '- ' + i.n + (i.b ? ' [' + i.b + ']' : ''); }).join('\n'); }).join('\n\n');
    ACT = { copy: function () { copy(txt, 'Shopping list'); } };
    panel(function () { return { title: 'Shopping list', sub: E(day(e.event_date, { weekday: 'long', month: 'long' })) + (cost ? '. About ' + money(Math.round(cost)) + ' at 2024 prices' + (un ? ', not counting ' + pl(un, 'recipe') + ' with no price' : '') : ''), body: L.map(function (x) { return '<h3>' + E(x.r.name) + (x.who.length > 1 ? ' <span class="vm-n">make it ' + x.who.length + ' times</span>' : '') + '</h3><p class="vm-q">' + E(x.who.join(', ')) + '</p>' + ingHtml(x.r); }).join(''), foot: link('Ask Finance to pay for it', '#requests/new/finance/purchase-order') + btn('Copy the list', 'x:copy', { k: 'pri' }) }; }, true);
  }
  function briefPanel() {
    var e = ev(), S = EV(e.id), w = S.row, b = w.content_brief || {}, err = '', busy = 0;
    ACT = { save: async function () { var a = val('vb_al'); if (a && !/^https:\/\/\S+$/.test(a)) { err = 'The album link starts with https://'; redraw(); return; } var br = { linkedin: val('vb_li'), social: val('vb_so'), notes: val('vb_no') }; busy = 1; err = ''; redraw(); try { await rpc('wa240_event_content_set', { p_event: e.id, p: { album_url: a, brief: br } }); w.photos_album_url = a || null; w.content_brief = br; shut(); repaintPlan(); say('Saved. The photographers see it on their page.'); } catch (x) { busy = 0; err = msgOf(x); redraw(); } } };
    panel(function () { return { title: 'Photo brief', sub: 'Photographers and videographers read this on their page.', err: err, body: fld('Shots to get', '<textarea id="vb_no" rows="3">' + E(b.notes) + '</textarea>') + fld('One question for Instagram and TikTok', '<textarea id="vb_so" rows="2">' + E(b.social) + '</textarea>', 'Short answers, on video.') + fld('Questions for LinkedIn', '<textarea id="vb_li" rows="3">' + E(b.linkedin) + '</textarea>', 'Longer answers, for the article.') + fld('Google Photos album', '<input type="url" id="vb_al" value="' + E(w.photos_album_url) + '" placeholder="https://photos.app.goo.gl/...">', 'Leave it empty to use the shared album.'), foot: btn('Cancel', 'shut') + btn(busy ? 'Saving…' : 'Save', 'x:save', { k: 'pri', off: busy }) }; });
  }

  /* ---------- Messages ---------- */
  var KIND = { confirm: 'Can you come?', reminder: 'Reminder', checkin: 'See you soon', survey: 'Thank you and survey', itinerary: 'Itinerary', deadline: 'Last day to cancel' };
  var SAYS = { confirm: 'Asks for a yes, with the link to their page.', reminder: 'Confirmed: if anything changes, tell us. Not answered: we still need your answer.', checkin: 'Confirmed: here are your details. Not answered: can you still come?', survey: 'To everyone who confirmed, the same evening.', itinerary: 'Where to be, when, and the route for drivers.' };
  function sentN(L, k) { var n = 0; ((L && L.rows) || []).forEach(function (r) { if ((r.texts || []).some(function (t) { return t.kind === k && (t.status === 'sent' || t.status === 'queued'); })) n++; }); return n; }
  function canSend(e, S, k) { var d = days(e.event_date); if (k === 'survey') return d <= 0; return d > 0; }
  function held(e, S, k) { return k !== 'survey' && k !== 'itinerary' && days(e.event_date) > 3 ? missing(S.row) : []; }
  function msgHtml(e, S) {
    var R = S.rounds, L = S.log; if (!R || !L || !S.row) return S.e_rounds || S.e_log ? '<div class="vm-none"><b>The messages did not load</b><p>' + E(S.e_rounds || S.e_log) + '</p>' + btn('Try again', 'again', { v: 'rounds' }) + '</div>' : skel(6);
    var auto = R.auto && R.auto !== 'none', hold = days(e.event_date) > 3 ? missing(S.row) : [], nextK = null;
    var rows = (L.schedule || []).map(function (s) { var k = s.kind, rd = R.rounds[k === 'survey' ? 'thanks' : k], n = rd ? rd.people.length : 0, d = String(s.at).slice(0, 10), sent = sentN(L, k); return { k: k, d: d, n: n, sent: sent, off: !s.on && k !== 'itinerary' }; });
    rows.forEach(function (x) { if (!nextK && x.k !== 'deadline' && x.n && canSend(e, S, x.k) && !x.off) nextK = x.k; });
    var h = '';
    if (hold.length && R.can) h += '<section class="vm-card vb-hold"><div><h3>Finish the plan first</h3><p>The messages tell people when and where to come. Still to set: ' + E(listed(hold)) + '.</p></div>' + btn('Go to the plan', 'tab', { v: 'plan', k: 'pri' }) + '</section>';
    h += '<section class="vm-card"><div class="vm-ch"><h3>The messages</h3><span class="vm-acts">' + btn('Settings', 'mset', { i: 'gear', k: 'txt' }) + '</span></div><p class="vm-q">' + (auto ? 'These go by themselves on their date, ' + (R.auto === 'both' ? 'by email and text' : R.auto === 'email' ? 'by email' : 'by text') + '. You can send one early.' : 'Nothing goes out by itself. You see who gets it and what it says before you send.') + '</p><ol class="vb-rounds">'
      + rows.map(function (x) {
        if (x.k === 'deadline') return '<li class="dl"><time>' + E(wday(x.d)) + '</time><div><b>' + KIND.deadline + '</b></div></li>';
        var late = x.n && days(x.d) < 0 && canSend(e, S, x.k), st = x.k === 'itinerary' ? (x.sent ? 'Sent to ' + x.sent : 'Goes from the Itinerary tab') : x.n ? 'Goes to ' + pl(x.n, 'person', 'people') + (x.sent ? ', ' + x.sent + ' already have it' : '') : x.sent ? 'Sent to ' + x.sent : x.k === 'survey' && days(e.event_date) > 0 ? 'After the event' : 'Nobody to send it to yet';
        var b = x.k === 'itinerary' ? btn('Open', 'tab', { v: 'day' }) : x.n && R.can && canSend(e, S, x.k) ? btn('Review and send', 'round', { v: x.k, k: x.k === nextK && !hold.length ? 'pri' : '', off: hold.length > 0 && x.k !== 'survey' }) : '';
        return '<li class="' + (x.sent && !x.n ? 'done' : x.k === nextK ? 'now' : '') + '"><time>' + E(wday(x.d)) + '</time><div><b>' + E(KIND[x.k] || x.k) + (late ? ' <em>due</em>' : '') + (x.off ? ' ' + chip('Off in Settings') : '') + '</b><small>' + E(SAYS[x.k] || '') + '</small><span class="st">' + E(st) + '</span></div>' + b + '</li>';
      }).join('') + '</ol>' + (R.can ? '' : '<p class="vm-q">Only the team that runs these volunteers can send messages.</p>') + '</section>';
    /* who has answered */
    var G = { wait: [], no: [], yes: [] }; var un = {}; ((det() || {}).roster || []).forEach(function (r) { if (window.w342 && w342.toPlace(r)) un[r.id] = 1; }); (L.rows || []).forEach(function (r) { if (un[r.id]) return; G[low(r.status) === 'confirmed' || r.cs === 'confirmed' ? 'yes' : low(r.status) === 'unavailable' || r.cs === 'declined' ? 'no' : 'wait'].push(r); });
    var line = function (r) { var t = (r.texts || []).filter(function (x) { return x.status !== 'skipped'; }), l = t[t.length - 1]; return '<li><b data-w198skip>' + E(r.name || 'Unnamed') + '</b><small>' + E(role(r.role)) + ' · ' + (l ? (KIND[l.kind] || 'Message') + ', ' + (l.status === 'queued' ? 'waiting to go' : /fail|undeliv/.test(l.delivery || '') || l.status === 'failed' ? 'did not arrive' : (l.ch === 'email' ? 'emailed ' : 'texted ') + E(day(l.at))) : 'Nothing sent yet') + (!r.phone && !r.email ? ' · no phone or email' : '') + (r.replies ? ' · ' + pl(r.replies, 'reply', 'replies') : '') + '</small>' + btn('Open', 'who', { v: r.id, k: 'txt' }) + '</li>'; };
    var group = function (k, t, l) { return l.length ? fold('g_' + k, '<b>' + t + '</b><span class="vm-n">' + l.length + '</span>', '<ul class="vm-ppl vb-ppl">' + l.slice(0, S.open['all_' + k] ? 999 : 10).map(line).join('') + '</ul>' + (l.length > 10 && !S.open['all_' + k] ? btn('Show all ' + l.length, 'all', { v: k }) : ''), S.open['g_' + k]) : ''; };
    h += '<section class="vm-card"><div class="vm-ch"><h3>Who has answered</h3><span class="vm-acts">' + btn('Every message and link', 'log') + '</span></div><dl class="vm-nums"><div><dt>Coming</dt><dd>' + G.yes.length + '</dd></div><div><dt>Waiting</dt><dd>' + G.wait.length + '</dd></div><div><dt>Can’t make it</dt><dd>' + G.no.length + '</dd></div></dl>' + group('wait', 'Waiting for an answer', G.wait) + group('no', 'Can’t make it', G.no) + group('yes', 'Coming', G.yes) + '</section>';
    return h;
  }
  function roundPanel(k) {
    var e = ev(), S = EV(e.id), kk = k === 'survey' ? 'thanks' : k, R = S.rounds.rounds[kk], ch = 'email', busy = 0, err = '', done = null, A = S.rounds.auto; if (A === 'text' || A === 'both') ch = A;
    var can = function (p) { return ch === 'email' ? p.email : ch === 'text' ? p.phone : p.email || p.phone; };
    /* confirmations by text still fall back to email when there is no phone (the sender's own rule) */
    var gets = function () { return R.people.filter(function (p) { return can(p) || (kk === 'confirm' && p.email); }); };
    ACT = { ch: function (v) { ch = v; redraw(); }, send: async function () {
      var n = gets().length; if (busy || !n) return; busy = 1; err = ''; redraw();
      try { var r = await rpc('wa297_send_now', { p_event: e.id, p_kind: kk, p_channel: ch }), got = kk === 'confirm' ? (r.queued || 0) + (r.emailed || 0) : kk === 'thanks' ? r.queued || 0 : (r[kk] && r[kk].queued) || 0; shut(); S.at.rounds = S.at.log = 0; try { w441.state().ev[e.id].at.jobs = 0; } catch (x) { /* fine */ } pulse(); say(got ? pl(got, 'person', 'people') + (ch === 'email' ? ' will have it within a minute' : ' will have it. Texts go between 9 am and 7 pm') : 'Nobody new: everyone has it already'); } catch (x) { busy = 0; err = msgOf(x); redraw(); }
    } };
    panel(function () { var g = gets(), no = R.people.filter(function (p) { return g.indexOf(p) < 0; }), by = {}; g.forEach(function (p) { var r = rk(p.role); (by[r] = by[r] || []).push(p); });
      return { title: KIND[k], sub: E(SAYS[k]) + ' Nothing goes out until you press Send.', err: err, body: seg([['email', 'Email'], ['text', 'Text'], ['both', 'Email and text']], ch, 'x:ch', 'How it goes')
        + '<h3>What ' + E(first(R.sample_name)) + ' reads</h3><blockquote class="vm-pre">' + (R.sample ? E(R.sample).replace(/\n/g, '<br>') : 'The words appear once someone on the list has a page of their own.') + '</blockquote><p class="vm-q">Each person gets their own name, role, language and link.</p>'
        + '<h3>Who gets it <span class="vm-n">' + g.length + '</span></h3>' + Object.keys(by).map(function (r) { return '<p class="vb-names"><b>' + E(role(r, by[r].length > 1)) + '</b> <span data-w198skip>' + E(by[r].map(function (p) { return p.name; }).join(', ')) + '</span></p>'; }).join('')
        + (no.length ? '<p class="vm-warn">' + E(pl(no.length, 'person', 'people') + (ch === 'email' ? ' with no email: ' : ch === 'text' ? ' with no phone: ' : ' we can’t reach: ') + no.map(function (p) { return p.name; }).join(', ')) + '</p>' : ''), foot: btn('Cancel', 'shut') + btn(busy ? 'Sending…' : 'Send to ' + pl(g.length, 'person', 'people'), 'x:send', { k: 'pri', off: busy || !g.length }) }; });
  }
  function msetPanel() {
    var e = ev(), S = EV(e.id), cur = null, err = '', can = S.rounds && S.rounds.can;
    q(db.from('volunteer_events').select('confirm_channels').eq('id', e.id)).then(function (a) { cur = (a[0] && a[0].confirm_channels) || ''; if (P.el) redraw(); }, function () { cur = ''; if (P.el) redraw(); });
    ACT = { save: async function () { try { await rpc('wa345_event_channels', { p_event: e.id, p_value: val('vb_auto') }); shut(); stale(e.id, 'rounds'); say('Saved for this event'); } catch (x) { err = msgOf(x); redraw(); } }, test: function () { var b = document.querySelector('#w119 [data-w171test]'); shut(true); if (b) b.click(); else say('Only admins can send themselves a test'); } };
    panel(function () { return { title: 'Messages for this event', err: err, clean: cur !== null && !document.getElementById('vb_auto'), body: cur === null ? skel(2) : fld('Do they go by themselves?', '<select id="vb_auto"' + (can ? '' : ' disabled') + '>' + opts([['', 'Same as every event'], ['none', 'No, a person sends each one'], ['email', 'Yes, by email'], ['text', 'Yes, by text'], ['both', 'Yes, by email and text']], cur) + '</select>', 'The dates and the usual choice for every event are in Settings.') + '<div class="vm-acts">' + btn('Send me a test', 'x:test') + '<a class="vm-b" href="#volunteering/setup/messages">Open Settings</a></div>', foot: btn('Cancel', 'shut') + (can ? btn('Save', 'x:save', { k: 'pri' }) : '') }; });
  }

  /* ---------- Wrap up ---------- */
  function jobsOf(id) { try { return w441.state().ev[id].jobs.jobs; } catch (e) { return []; } }
  function wrapHtml(e, S) {
    var w = S.row, d = days(e.event_date), off = d > 0, R = S.rounds, M = S.meals; if (!w || !R || !M) return S.e_rounds || S.e_meals ? '<div class="vm-none"><b>Wrap up did not load</b><p>' + E(S.e_rounds || S.e_meals) + '</p>' + btn('Try again', 'again', { v: 'rounds' }) + '</div>' : skel(6);
    var th = R.rounds.thanks.people.length, sent = sentN(S.log, 'survey'), ph = S.photos || {}, ck = S.stock, mo = S.money || {}, closed = e.status === 'completed', drv = placed().filter(function (r) { return rk(r.role) === 'driver' && conf(r); }), J = jobsOf(e.id), dj = J.filter(function (j) { return j.key === 'driver'; })[0];
    var rest = ck ? (ck.items || []).filter(function (x) { return x.state !== 'ok'; }) : [];
    var L = [
      { ok: sent && !th, na: !sent && !th, t: 'Thank everyone', s: sent && !th ? 'Sent to ' + sent : th ? pl(th, 'person', 'people') + ' to thank, with a two-minute survey' : 'Nobody confirmed on this event', b: th && R.can ? btn('Review and send', 'round', { v: 'survey' }) : '' },
      { ok: M.meals != null, t: 'Meals served', s: M.live ? pl(M.meals, 'meal') + ', counted live in Program Builder' : M.meals != null ? pl(M.meals, 'meal') + (w.planned_meals ? ' of ' + w.planned_meals + ' planned' : '') : 'The number we report to partners and funders', b: M.live || !M.can ? '' : S.mEdit || M.meals == null ? '<span class="vb-num"><input type="number" inputmode="numeric" min="0" max="2000" id="vb_meals" aria-label="Meals served" value="' + E(M.meals) + '" placeholder="' + E(w.planned_meals || 80) + '">' + btn('Save', 'meals') + '</span>' : btn('Change', 'mealsedit', { k: 'txt' }) },
      { ok: !!ph.in_at, t: 'Photos are in', s: ph.in_at ? 'Marked' + (ph.by ? ' by ' + ph.by : '') + (ph.when ? ', ' + ph.when : '') : (ph.people || []).length ? 'From ' + ph.people.map(function (x) { return x.name; }).join(', ') : 'No photographer on this event', b: (ph.album ? link('Album', ph.album, { k: 'txt' }) : '') + (ph.in_at ? btn('Not in yet', 'photos', { v: 0, k: 'txt' }) : btn('They’re in', 'photos', { v: 1 })) },
      { ok: !!ck, t: 'Storage check', s: ck ? (ck.by_name || 'The team leader') + ' checked it: ' + (rest.length ? rest.length + ' to restock' : 'nothing to restock') + (ck.in_place ? '' : ', not everything back in its place') : 'The team leader does it on their page, up to three days after', b: rest.length ? btn('Order what’s missing', 'orderev') : link('Inventory', '#volunteering/inventory', { k: 'txt' }), x: rest.length || (ck && ck.note) ? '<p class="vb-x">' + E(rest.map(function (x) { return x.item + (x.state === 'missing' ? ' (missing)' : ''); }).join(', ')) + (ck.note ? (rest.length ? '. ' : '') + '“' + E(ck.note) + '”' : '') + '</p>' : '' },
      { ok: !!(dj && dj.done) || !drv.length, t: 'Pay the driver back', s: drv.length ? drv.map(function (r) { return r.person_name; }).join(', ') + ': gas and parking, with the receipt' : 'No driver to pay back', b: drv.length ? (dj && !dj.done ? btn('Done', 'jobdone', { v: 'driver', k: 'txt' }) : '') + link('Ask Finance', '#requests/new/finance/reimbursement') : '' },
      { ok: false, na: 1, t: 'Share a recap', s: 'You read it before it goes to Slack' + (mo.lines ? '. Spent so far: ' + money(mo.spent) + (mo.budget != null ? ' of ' + money(mo.budget) : '') : ''), b: btn('Write the recap', 'recap') },
      { ok: closed, t: closed ? 'This event is closed' : 'Close the event', s: closed ? 'It is in the history with its numbers.' : 'It moves to the past events. You can reopen it.', b: closed ? btn('Reopen', 'settle', { v: 'planned', k: 'txt' }) : btn('Close it', 'settle', { v: 'completed' }) }
    ], can = L.filter(function (x) { return !x.na; }), n = can.filter(function (x) { return x.ok; }).length;
    var h = '<header class="vm-h"><div><h3>' + (off ? 'After the event' : n === can.length ? 'All wrapped up' : 'Wrap up') + '</h3><p>' + (off ? 'This opens on ' + E(day(e.event_date, { weekday: 'long', month: 'long' })) + '. Here is what will need doing.' : 'Best done within two days, while it is fresh.') + '</p></div>' + (off ? '' : '<div class="vm-prog" role="img" aria-label="' + n + ' of ' + can.length + ' done"><b>' + n + '<i> of ' + can.length + '</i></b><span><u style="transform:scaleX(' + n / can.length + ')"></u></span></div>') + '</header><ul class="vm-jobs vb-wrap' + (off ? ' off' : '') + '">'
      + L.map(function (x, i) { var ok = x.ok && !off; return '<li class="vm-job' + (ok ? ' done' : '') + '"><span class="dot">' + (ok ? ic('check') : i + 1) + '</span><div class="tx"><b>' + E(x.t) + '</b><small>' + E(off ? ({ 'Nobody confirmed on this event': 'A thank-you and a two-minute survey', 'No driver to pay back': 'Gas and parking, with the receipt', 'No photographer on this event': 'From the photographer, for marketing' })[x.s] || x.s : x.s) + '</small>' + (x.x || '') + '</div><div class="vm-acts">' + (off ? '' : x.b) + '</div></li>'; }).join('') + '</ul>';
    if (!off) h += saidHtml();
    return h;
  }
  /* the survey: read from the card the older waves keep up to date, shown once here */
  function saidHtml() {
    var c = document.getElementById('w174survey'), g = document.getElementById('w145fb'), old = g && g.querySelector('.q') ? g.innerHTML : '', num = c ? [].map.call(c.querySelectorAll('.w171nums > div'), function (d) { return [d.querySelector('b').textContent, d.querySelector('span').textContent]; }) : [], bars = c ? [].map.call(c.querySelectorAll('.w174bars'), function (b) { return '<h4>' + E(String(b.previousElementSibling ? b.previousElementSibling.textContent : '').replace(/\s*\(\d+ answered\)/, '')) + '</h4><div class="vb-bars">' + b.innerHTML + '</div>'; }).join('') : '';
    var n = num[0] ? parseInt(num[0][0], 10) || 0 : 0;
    return '<section class="vm-card"><div class="vm-ch"><h3>What volunteers said</h3>' + (n ? '<span class="vm-acts">' + btn('Read every answer', 'said') + '</span>' : '') + '</div>' + (n ? '<dl class="vm-nums"><div><dt>Answered</dt><dd>' + n + ' ' + E(num[0][1].replace(/^answered /, '').replace(/ confirmed$/, '')) + '</dd></div>' + (num[1] && num[1][0] !== '–' ? '<div><dt>The meal</dt><dd>' + E(num[1][0]) + ' of 5</dd></div>' : '') + '</dl>' + bars : '<p class="vm-q">No answers yet. The survey goes out with the thank-you.</p>') + (old ? fold('oldform', 'From the Google form', '<div class="vb-old">' + old + '</div>') : '') + '</section>';
  }
  async function saveMeals() { var e = ev(), S = EV(e.id), v = val('vb_meals'); if (!/^\d{1,4}$/.test(v) || +v > 2000) { say('Enter a number from 0 to 2,000'); return; } try { S.meals = await rpc('wa448_meals', { p_event: e.id, p_meals: +v }); S.mEdit = 0; S.at.money = 0; var w = document.getElementById('w448wrap'); if (document.activeElement) document.activeElement.blur(); if (w) w.__h = null; pulse(); say('Recorded. Thank you.'); } catch (x) { say('Could not save: ' + msgOf(x)); } }
  function settlePanel(to) {
    var e = ev(), err = '', busy = 0, left = [].filter.call(document.querySelectorAll('#w448wrap .vm-job:not(.done) .tx > b'), function (b) { return !/recap|Close/.test(b.textContent); }).map(function (b) { return b.textContent; });
    ACT = { ok: async function () { busy = 1; redraw(); try { await rpc('wa191_settle', { p_event: e.id, p_status: to }); e.status = to; shut(); try { WA_VOL_LOADED = false; w191.refresh(); } catch (x) { /* fine */ } pulse(); say(to === 'completed' ? 'The event is closed' : 'The event is open again'); } catch (x) { busy = 0; err = msgOf(x); redraw(); } } };
    if (to !== 'completed') { panel(function () { return { title: 'Reopen this event?', sub: 'It goes back to the open events.', err: err, body: '', foot: btn('Cancel', 'shut') + btn('Reopen', 'x:ok', { k: 'pri', off: busy }) }; }); return; }
    panel(function () { return { title: 'Close this event?', sub: 'You can reopen it.', err: err, body: left.length ? '<p class="vm-warn">Not done yet: ' + E(left.join(', ').toLowerCase()) + '.</p><p>You can still do these after it is closed.</p>' : '<p class="vm-okline">' + ic('check') + 'Everything is done.</p>', foot: btn('Cancel', 'shut') + btn(busy ? 'Closing…' : 'Close the event', 'x:ok', { k: 'pri', off: busy }) }; });
  }
@@B@@
})();
