/* =====================================================================
   WA v441 the Volunteer Manager on one design (19/12/26)
   =====================================================================
   Steel (19/12/26): "when I first click open an event it'll show me this screen and then load another old looking screen ... I don't
   want super long lists, oddly placed white space when expanding lists, different shaped buttons, older versions of the hub, tiny
   fonts ... remove redundancies ... harmonious from top to bottom for both Montreal and Toronto ... tips from Wayfinder".
   - One router. waVolRender is replaced, not wrapped again: Volunteers and New applicants are drawn here once; the pages the earlier
     waves still draw stay covered by a skeleton (or by what was on screen) until they are the page asked for, so no older layer shows.
   - Volunteers and New applicants: one list for both cities, 25 at a time, one filter sheet, a panel per person.
   - An event: Messages (one card) and Itinerary (what is missing, the route, who gets it) are drawn here from the data; the older
     cards stay in the page, hidden, only where one of their windows is still used.
   - Wayfinder's tips (volunteer_tips), the WhatsApp community (volunteer_community), what an event costs (wa441_event_money), the
     route edited by hand (wa441_run_manual).
   Nothing here sends a message without a person pressing Send. window.w441. */
(function () {
  'use strict';
  if (window.w441) return;
  var LEGACY = typeof waVolRender === 'function' ? waVolRender : null, PAINT = typeof waVolPaint === 'function' ? waVolPaint : null;
  var PER = 25;
  var ROLES = [['team_leader', 'Team leader', 'Team leaders'], ['cook', 'Cook', 'Cooks'], ['driver', 'Driver', 'Drivers'], ['server', 'Server', 'Servers'], ['dishwasher', 'Dishwasher', 'Dishwashers'], ['photographer', 'Photographer', 'Photographers'], ['videographer', 'Videographer', 'Videographers'], ['community_debrief', 'Community lead', 'Community leads'], ['data_coordinator', 'Program data coordinator', 'Program data coordinators']];
  var ST = { view: '', tok: 0, com: null, comAt: 0, facts: null, factsAt: 0, tips: null, hides: {}, url: '', cfgAt: 0, sel: {}, list: {}, ev: {}, tipI: {}, guide: null, lead: null };

  /* ---------- small things ---------- */
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function fold(s) { try { return low(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return low(s); } }
  function staff() { try { return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  function say(m) { try { toast(m); } catch (e) { /* fine */ } }
  function msgOf(e) { return String((e && (e.message || e.details)) || e || '').replace(/^.*?ERROR:\s*/, '').slice(0, 200); }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : (b || a + 's')); }
  function vol() { return document.getElementById('volunteering'); }
  function V() { try { return String(WA_VOL_VIEW || 'calendar'); } catch (e) { return 'calendar'; } }
  function roleKey(r) { var k = low(r); return k === 'community_talker' ? 'community_debrief' : k; }
  function role(k, many) { k = roleKey(k); var x = ROLES.filter(function (r) { return r[0] === k; })[0]; return x ? x[many ? 2 : 1] : k === 'volunteer' ? 'Any role' : k.replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function isRole(k) { k = roleKey(k); return ROLES.some(function (r) { return r[0] === k; }); }
  function today() { try { return window.w342.today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function dt(iso) { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); }
  function days(iso) { return Math.round((dt(iso) - dt(today())) / 864e5); }
  function day(iso, o) { if (!iso) return ''; try { return dt(iso).toLocaleDateString('en-CA', Object.assign({ timeZone: 'UTC', month: 'short', day: 'numeric' }, o || {})).replace(/\./g, ''); } catch (e) { return String(iso); } }
  function dayY(iso) { return day(iso, String(iso).slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }); }
  function hm(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return ''; var h = +m[1]; return (h % 12 || 12) + ':' + m[2] + (h < 12 ? ' am' : ' pm'); }
  function mins(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; }
  function toHM(n) { n = ((n % 1440) + 1440) % 1440; return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2); }
  function phone(s) { var d = String(s || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(s || ''); }
  function money(n) { if (n == null || n === '') return ''; n = Number(n); return isFinite(n) ? '$' + n.toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) : ''; }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || 'them'; }
  function initials(n) { return String(n || '?').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toUpperCase() || '?'; }
  async function rpc(fn, a) { var r = await db.rpc(fn, a || {}); if (r && r.error) throw r.error; return r ? r.data : null; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private window */ } return null; }
  async function copy(t, what) {
    try { await navigator.clipboard.writeText(t); say((what || 'Link') + ' copied'); }
    catch (e) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; } a.remove(); say(ok ? (what || 'Link') + ' copied' : 'Could not copy it'); }
  }
  var IC = { search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/>', sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', chev: '<path d="m9 6 6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4.500 7.500 7.500 6 7.500-6"/>', chat: '<path d="M4 5.500h16v10.500H10l-4.500 3.500V16H4z"/>', cal: '<rect x="3.500" y="5" width="17" height="15" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>', map: '<path d="m9 5-5 2v12l5-2 6 2 5-2V5l-5 2zM9 5v12M15 7v12"/>', pen: '<path d="M5 19h3.500L19 8.500 15.500 5 5 15.500z"/>', up: '<path d="m6 15 6-6 6 6"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>', eye: '<path d="M2.500 12s3.500-6 9.500-6 9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.500"/>', redo: '<path d="M19 12a7 7 0 1 1-2-5M19 4v4h-4"/>',
    way: '<path d="M12 21V3M6 5.500h9l2.500 2-2.500 2H6zM18 12H9l-2.500 2L9 16h9z"/>' };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || '') + '</svg>'; }
  function btn(label, act, o) { o = o || {}; return '<button type="button" class="vm-b' + (o.k ? ' ' + o.k : '') + '" data-vm="' + E(act) + '"' + (o.v != null ? ' data-v="' + E(o.v) + '"' : '') + (o.off ? ' disabled' : '') + (o.t ? ' title="' + E(o.t) + '"' : '') + (o.a ? ' ' + o.a : '') + '>' + (o.i ? ic(o.i) : '') + (o.only ? '<span class="vm-vh">' + E(label) + '</span>' : E(label)) + '</button>'; }
  function link(label, href, o) { o = o || {}; return '<a class="vm-b' + (o.k ? ' ' + o.k : '') + '" href="' + E(href) + '"' + (o.out ? ' target="_blank" rel="noopener"' : '') + (o.a ? ' ' + o.a : '') + '>' + (o.i ? ic(o.i) : '') + E(label) + '</a>'; }
  function chip(t, k) { return '<span class="vm-c' + (k ? ' ' + k : '') + '">' + E(t) + '</span>'; }
  function opts(list, cur) { return list.map(function (x) { return '<option value="' + E(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + E(x[1]) + '</option>'; }).join(''); }
  function put(el, html) { if (el && el.__h !== html) { el.__h = html; el.innerHTML = html; return true; } return false; }

  /* ---------- the panel (one at a time; Escape, the backdrop or Close leave it) ---------- */
  var P = { el: null, back: null, draw: null, done: null };
  function panel(draw, done, wide) {
    if (P.el) shut(true);
    var el = document.createElement('div'); el.className = 'vm-panel' + (wide ? ' wide' : ''); el.id = 'w441panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'w441pt');
    el.innerHTML = '<div class="bk" data-vm="shut"></div><div class="pn" tabindex="-1"></div>';
    P.back = document.activeElement; P.el = el; P.draw = draw; P.done = done || null;
    document.body.appendChild(el); redraw(true); void el.offsetWidth; el.classList.add('in');
  }
  function redraw(fresh) {
    if (!P.el) return; var v = P.draw() || {}, pn = P.el.querySelector('.pn'), bd = pn.querySelector('.bd'), top = bd ? bd.scrollTop : 0, a = document.activeElement, id = a && pn.contains(a) ? a.id : '';
    pn.innerHTML = '<header><div><h2 id="w441pt">' + E(v.title || '') + '</h2>' + (v.sub ? '<p>' + v.sub + '</p>' : '') + '</div>' + btn('Close', 'shut', { i: 'x', only: 1, k: 'ico' }) + '</header><div class="bd">' + (v.body || '') + (v.err ? '<p class="vm-err" role="alert">' + E(v.err) + '</p>' : '') + '</div>' + (v.foot ? '<footer>' + v.foot + '</footer>' : '');
    var n = id && document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) { /* not a text box */ } }
    bd = pn.querySelector('.bd'); if (bd) bd.scrollTop = fresh ? 0 : top; if (fresh) { try { pn.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
  }
  function shut(now) {
    var el = P.el; if (!el) return; var b = P.back, d = P.done; P.el = P.draw = P.done = null;
    el.classList.remove('in'); if (now) el.remove(); else setTimeout(function () { el.remove(); }, 200);
    if (b && document.contains(b)) { try { b.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
    if (d) d();
  }
  document.addEventListener('keydown', function (e) {
    if (!P.el) return; if (e.key === 'Escape') { e.stopPropagation(); shut(); return; } if (e.key !== 'Tab') return;
    var f = [].filter.call(P.el.querySelectorAll('button,a[href],input,select,textarea,summary'), function (x) { return !x.disabled && x.offsetParent; }); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }, true);

  /* ---------- shared data ---------- */
  async function loadCfg() {
    if (Date.now() - ST.cfgAt < 300000) return; ST.cfgAt = Date.now();
    try { var r = await Promise.all([db.from('app_config').select('key,value').eq('key', 'vol_whatsapp_community_url'), db.from('volunteer_tips').select('*').order('sort', { ascending: true }), db.from('volunteer_tip_hides').select('tip_key,scope'), db.rpc('is_wa_leader')]);
      ((r[0] && r[0].data) || []).forEach(function (x) { if (x.key === 'vol_whatsapp_community_url') ST.url = x.value || ''; });
      ST.tips = (r[1] && r[1].data) || []; ST.hides = {}; ((r[2] && r[2].data) || []).forEach(function (h) { ST.hides[h.tip_key + '|' + h.scope] = 1; }); ST.lead = !!(r[3] && r[3].data === true);
    } catch (e) { ST.tips = ST.tips || []; }
  }
  async function loadCom(force) { if (!force && ST.com && Date.now() - ST.comAt < 60000) return ST.com; var m = {}; try { var r = await db.from('volunteer_community').select('person_id,state,invited_at,joined_at').limit(5000); ((r && r.data) || []).forEach(function (x) { m[x.person_id] = x; }); } catch (e) { m = ST.com || {}; } ST.com = m; ST.comAt = Date.now(); return m; }
  async function loadFacts(force) { if (!force && ST.facts && Date.now() - ST.factsAt < 120000) return ST.facts; var m = {}; try { (await rpc('wa309_people_facts') || []).forEach(function (x) { m[x.id] = x; }); } catch (e) { m = ST.facts || {}; } ST.facts = m; ST.factsAt = Date.now(); return m; }
  function comOf(id) { return (ST.com && id != null && ST.com[id]) || null; }
  async function setCom(ids, s) {
    ids = ids.filter(function (x) { return x != null; }).map(Number); if (!ids.length) return 0;
    var n = await rpc('wa441_community_set', { p_people: ids, p_state: s }); await loadCom(true); return n;
  }
  function comLine() { return ST.url ? ' In the meantime, join our volunteers\u2019 WhatsApp community to hear about the next dates first: ' + ST.url : ''; }

  /* ---------- Wayfinder's tips: one at a time, only where they help ---------- */
  function tipOk(rule, c) {
    var m = Number(today().slice(5, 7)), em = c.date ? Number(String(c.date).slice(5, 7)) : m;
    switch (rule) {
      case 'always': return true; case 'overfull': return !!c.over; case 'few_cooks': return !!c.fewCooks; case 'many_servers': return !!c.manyServers;
      case 'soon': return c.days != null && c.days >= 0 && c.days <= 14; case 'kitchen': return c.format === 'community_kitchen'; case 'winter': return em >= 11 || em <= 3; case 'cold_season': return em >= 10 || em <= 4;
      case 'holiday': return (m === 12 && Number(today().slice(8)) >= 10) || (m === 1 && Number(today().slice(8)) <= 4); default: return false;
    }
  }
  function tipHtml(city, place, c, scope) {
    c = c || {}; scope = scope || ''; if (c.past && place !== 'wrap') return '';
    var list = (ST.tips || []).filter(function (t) { return t.active !== false && t.place === place && (!t.city || t.city === city) && tipOk(t.rule, c) && !ST.hides[t.key + '|' + scope]; });
    if (!list.length) return ''; var k = place + scope, i = (ST.tipI[k] || 0) % list.length, t = list[i];
    return '<aside class="vm-tip" aria-label="A tip from Wayfinder"><span class="w">' + ic('way') + '</span><div><b>' + E(t.title) + '</b><p>' + E(t.body) + '</p>' + (t.source ? '<small>From: ' + E(t.source) + '</small>' : '') + '</div><span class="a">' + (list.length > 1 ? btn('Next tip', 'tipnext', { v: k, k: 'txt', t: 'Tip ' + (i + 1) + ' of ' + list.length }) : '') + btn('Got it', 'tiphide', { v: t.key + '|' + scope, k: 'txt' }) + '</span></aside>';
  }

  /* ---------- the people list, the same for both cities ---------- */
  function L(id) { return ST.list[id] = ST.list[id] || { q: '', view: 'all', page: 0, sort: id === 'mtl' ? 'last' : 'new', f: {}, sel: {} }; }
  function ago6(iso) { return iso && days(iso) < -182; }
  function mtlPeople() {
    var F = ST.facts || {}, by = {}; try { by = window.w257.state().U.by || {}; } catch (e) { by = {}; }
    return ((typeof WA_VOL_PEOPLE !== 'undefined' && WA_VOL_PEOPLE) || []).map(function (p) {
      var f = F[p.id] || {}, rs = {}, tg = []; (p.roles || []).concat(p.tags || []).forEach(function (r) { if (isRole(r)) rs[roleKey(r)] = 1; else if (tg.indexOf(r) < 0) tg.push(r); });
      var em = (p.emails || [])[0] || '', ph = (p.phones || [])[0] || '', up = (by[p.id] || []).filter(function (x) { return low(x.status) !== 'unavailable'; });
      var bad = !p.full_name || /@/.test(p.full_name);
      return { id: p.id, vid: p.id, cid: p.contact_id, name: p.full_name || em || phone(ph) || 'No name', noName: bad || !p.full_name, email: em, phone: ph, roles: Object.keys(rs), tags: tg, org: f.org || p.organization || '', lang: f.language || '', served: f.served || 0, last: f.last_served || '', up: up, created: p.created_at || '', check: !!p.needs_review, why: p.review_note, notes: [p.notes, p.joined_note].filter(Boolean).join('\n'), address: p.address, car: p.car_type, raw: p };
    });
  }
  function toPeople() {
    var T = window.w274, s = T ? T.state() : {}; if (!s.pool) return null; var t = today();
    return s.pool.map(function (p) {
      var up = (p.evs || []).filter(function (x) { return String(x.ev.event_date) >= t && low(x.ev.status) !== 'cancelled'; }).map(function (x) { return { e: x.ev, role: x.row.role, status: x.row.status, cs: x.row.confirm_status, d: x.row.detail || {} }; });
      return { id: p.id, vid: p.c.volunteer_id, cid: p.id, name: p.name, noName: /@/.test(p.name), email: p.email, phone: p.phone, roles: [], tags: (p.c.tags || []).filter(function (x) { return !/^toronto/i.test(x); }), org: p.schoolName || p.school || '', kind: p.student ? 'Student' : 'General', area: p.area || '', days: p.days || [], lang: '', served: (p.evs || []).filter(function (x) { return String(x.ev.event_date) < t && low(x.ev.status) !== 'cancelled'; }).length, last: p.last || '', up: up, created: p.created || '', notes: '', raw: p };
    });
  }
  var VIEWS = [['all', 'Everyone', function () { return true; }], ['up', 'Coming up', function (p) { return p.up.length > 0; }], ['reg', 'Regulars', function (p) { return p.served >= 3 && !ago6(p.last); }], ['quiet', 'Quiet', function (p) { return p.served > 0 && ago6(p.last) && !p.up.length; }], ['new', 'Never came', function (p) { return !p.served; }]];
  var VSAY = { reg: 'Came 3 times or more, and in the last 6 months.', quiet: 'Served before, not in the last 6 months, and on no upcoming date.', up: 'On an upcoming date.', new: 'Signed up, and has not served yet.' };
  function people(id) { return id === 'mtl' ? mtlPeople() : toPeople(); }
  function match(p, l) {
    var f = l.f, q = fold(l.q), c = comOf(p.vid);
    if (q) { var dq = q.replace(/\D/g, ''), hay = fold([p.name, p.email, p.org, p.tags.join(' '), p.area].join(' ')); if (hay.indexOf(q) < 0 && !(dq.length > 2 && String(p.phone).replace(/\D/g, '').indexOf(dq) >= 0)) return false; }
    if (f.role && p.roles.indexOf(f.role) < 0) return false; if (f.tag && p.tags.indexOf(f.tag) < 0) return false; if (f.org && p.org !== f.org) return false; if (f.lang && p.lang !== f.lang) return false;
    if (f.kind && p.kind !== f.kind) return false; if (f.area && p.area !== f.area) return false; if (f.day && p.days.indexOf(Number(f.day)) < 0) return false;
    if (f.com === 'none' && c) return false; if ((f.com === 'invited' || f.com === 'joined') && (!c || c.state !== f.com)) return false;
    if (f.rec === 'check' && !p.check) return false; if (f.rec === 'noname' && !p.noName) return false; if (f.rec === 'reach' && (p.email || p.phone)) return false; return true;
  }
  function sorted(a, s) {
    var n = function (x, y) { return (x.noName ? 1 : 0) - (y.noName ? 1 : 0) || x.name.localeCompare(y.name, 'en', { sensitivity: 'base' }); };
    return a.sort(s === 'name' ? n : s === 'served' ? function (x, y) { return y.served - x.served || n(x, y); } : s === 'new' ? function (x, y) { return String(y.created).localeCompare(String(x.created)) || n(x, y); } : function (x, y) { return String(y.last).localeCompare(String(x.last)) || n(x, y); });
  }
  var FL = { role: 'Role', tag: 'Tag', org: 'From', lang: 'Language', kind: 'Who', area: 'Area', day: 'Day', com: 'WhatsApp', rec: 'Record' };
  var WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FV = { com: { none: 'not invited yet', invited: 'invited', joined: 'in the community' }, rec: { check: 'needs a check', noname: 'name missing', reach: 'no contact details' }, lang: { fr: 'French', en: 'English' } };
  function fword(k, v) { return k === 'role' ? role(v) : k === 'day' ? WD[v] : (FV[k] && FV[k][v]) || v; }
  function upLine(p) { var x = p.up[0]; if (!x) return ''; var st = ['wait', '']; try { st = window.w257.stateOf(x); } catch (e) { /* fine */ } var ok = st[0] === 'ok'; return '<span class="vm-next' + (ok ? ' ok' : '') + '">' + E(day(x.e.event_date, { weekday: 'short' })) + '<small>' + (ok ? 'Confirmed' : isRole(x.role) ? 'Not confirmed' : 'To place') + (p.up.length > 1 ? ' \u00b7 +' + (p.up.length - 1) : '') + '</small></span>'; }
  function pRow(p, id) {
    var l = L(id), c = comOf(p.vid), sub = id === 'mtl' ? (p.roles.length ? p.roles.slice(0, 3).map(function (r) { return role(r); }).join(', ') + (p.roles.length > 3 ? ' +' + (p.roles.length - 3) : '') : 'No role yet') : [p.org || p.kind, p.area].filter(Boolean).join(' \u00b7 ');
    return '<li class="vm-row' + (l.sel[p.id] ? ' on' : '') + '"><label class="ck"><input type="checkbox" data-vmsel="' + E(p.id) + '"' + (l.sel[p.id] ? ' checked' : '') + '><span class="vm-vh">Select ' + E(p.name) + '</span></label>'
      + '<button type="button" class="who" data-vm="person" data-v="' + E(p.id) + '"><span class="av" aria-hidden="true">' + E(initials(p.noName ? '?' : p.name)) + '</span><span class="tx"><b' + (p.noName ? ' class="nn"' : '') + ' data-w198skip>' + E(p.name) + '</b><small>' + E(sub) + (p.noName ? ' \u00b7 <em>name missing</em>' : p.check ? ' \u00b7 <em>needs a check</em>' : '') + '</small></span></button>'
      + '<span class="hist">' + (p.served ? '<b>' + pl(p.served, id === 'mtl' ? 'serving' : 'event') + '</b><small>last ' + E(dayY(p.last)) + '</small>' : '<small>Hasn\u2019t served yet</small>') + '</span>'
      + '<span class="nx">' + (upLine(p) || '<small>No date yet</small>') + '</span>'
      + '<span class="cm">' + (c ? chip(c.state === 'joined' ? 'In WhatsApp' : 'Invited', c.state === 'joined' ? 'ok' : '') : '') + '</span>'
      + '<span class="ac">' + (id === 'mtl' ? btn('Place', 'x', { a: 'data-w257assign="' + E(p.id) + '"', t: 'Put them on one or more dates' }) : '<button type="button" class="vm-b" data-w274to="' + E(p.id) + '">Place</button>') + '</span></li>';
  }
  function pager(n, l, key) {
    var pg = Math.max(1, Math.ceil(n / PER)); if (l.page >= pg) l.page = pg - 1; if (n <= PER) return '';
    return '<nav class="vm-pg" aria-label="Pages"><span>' + (l.page * PER + 1) + ' to ' + Math.min(n, (l.page + 1) * PER) + ' of ' + n + '</span>' + btn('Previous', 'page', { v: key + ':-1', off: !l.page }) + btn('Next', 'page', { v: key + ':1', off: l.page >= pg - 1 }) + '</nav>';
  }
  function tabsNav(on) {
    var nA = 0, nS = 0; try { nA = window.w209.state().n || 0; } catch (e) { nA = 0; } try { nS = window.w195.state ? window.w195.state().waiting || 0 : 0; } catch (e) { nS = 0; }
    return [['people', 'Volunteers', 0], ['applicants', 'New applicants', nA], ['signoffs', 'Sign-offs', nS]].map(function (t) { return '<a href="#volunteering/' + t[0] + '"' + (on === t[0] ? ' class="on" aria-current="page"' : '') + '>' + t[1] + (t[2] ? '<i>' + t[2] + '</i>' : '') + '</a>'; }).join('');
  }
  function toolbar(id, all, l) {
    var n = Object.keys(l.f).filter(function (k) { return l.f[k]; });
    return '<div class="vm-bar"><label class="vm-s">' + ic('search') + '<span class="vm-vh">Search</span><input type="search" id="w441q" data-vmq="' + id + '" placeholder="Name, email, phone or tag" value="' + E(l.q) + '" autocomplete="off"></label>'
      + btn('Filters' + (n.length ? ' (' + n.length + ')' : ''), 'filters', { v: id, i: 'sliders', k: n.length ? 'on' : '' })
      + '<label class="vm-sel"><span class="vm-vh">Sort by</span><select data-vmsort="' + id + '">' + opts([['last', 'Last served'], ['served', 'Most servings'], ['new', 'Newest'], ['name', 'Name']], l.sort) + '</select></label></div>'
      + '<div class="vm-seg" role="group" aria-label="Which volunteers">' + VIEWS.map(function (v) { return '<button type="button" data-vm="pview" data-v="' + id + ':' + v[0] + '" aria-pressed="' + (l.view === v[0]) + '">' + v[1] + '<i>' + all.filter(v[2]).length + '</i></button>'; }).join('') + '</div>'
      + (n.length ? '<div class="vm-on">' + n.map(function (k) { return '<button type="button" data-vm="unf" data-v="' + id + ':' + k + '" aria-label="Remove the filter ' + E(FL[k]) + '">' + E(FL[k] + ': ' + fword(k, l.f[k])) + ic('x') + '</button>'; }).join('') + btn('Clear all', 'clearf', { v: id, k: 'txt' }) + '</div>' : '')
      + (VSAY[l.view] ? '<p class="vm-say">' + VSAY[l.view] + '</p>' : '');
  }
  function bulkBar(id, l) {
    var n = Object.keys(l.sel).length; if (!n) return '';
    return '<div class="vm-bulk" role="status"><b>' + n + ' selected</b>' + btn('Email them', 'msg', { v: id, i: 'mail' }) + btn('Invite to WhatsApp', 'invite', { v: id, i: 'chat' }) + btn('Mark as in the community', 'joined', { v: id }) + btn('Clear', 'unsel', { v: id, k: 'txt' }) + '</div>';
  }
  function listHtml(id) {
    var all = people(id), l = L(id); if (!all) return skel(6);
    var v = VIEWS.filter(function (x) { return x[0] === l.view; })[0] || VIEWS[0], base = all.filter(function (p) { return match(p, l); }), list = sorted(base.filter(v[2]), l.sort);
    var pg = pager(list.length, l, id), rows = list.slice(l.page * PER, (l.page + 1) * PER);
    return (ls('w441off') ? '<p class="vm-q">Wayfinder\u2019s tips are off. ' + btn('Turn them on', 'helpon', { k: 'txt' }) + '</p>' : tipHtml(id === 'mtl' ? 'montreal' : 'toronto', 'people', {}, '')) + toolbar(id, base, l) + bulkBar(id, l)
      + (rows.length ? '<ul class="vm-list">' + rows.map(function (p) { return pRow(p, id); }).join('') + '</ul>' + pg : '<div class="vm-none"><b>No one matches</b><p>Try another group or clear the filters.</p>' + btn('Clear the filters', 'clearf', { v: id }) + '</div>');
  }
  function filterPanel(id) {
    var all = people(id) || [], l = L(id), n = function (k) { var m = {}; all.forEach(function (p) { [].concat(p[k] || []).forEach(function (x) { if (x) m[x] = (m[x] || 0) + 1; }); }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a] || a.localeCompare(b); }).map(function (x) { return [x, m[x]]; }); };
    var sel = function (k, any, list) { return list.length ? '<label class="vm-f"><span>' + FL[k] + '</span><select id="w441f' + k + '" data-vmf="' + id + ':' + k + '">' + opts([['', any]].concat(list), l.f[k] || '') + '</select></label>' : ''; };
    var cnt = function (k, w) { return n(k).map(function (x) { return [x[0], (w ? w(x[0]) : x[0]) + ' (' + x[1] + ')']; }); };
    return { title: 'Filters', sub: pl(all.filter(function (p) { return match(p, l); }).length, 'person matches', 'people match'), body: (id === 'mtl' ? sel('role', 'Any role', cnt('roles', role)) : sel('kind', 'Students and general', cnt('kind')) + sel('area', 'Any area', cnt('area')) + sel('day', 'Any day', WD.map(function (d, i) { return [i, d]; }))) + sel('com', 'Anyone', [['none', 'Not invited yet'], ['invited', 'Invited'], ['joined', 'In the community']]) + sel('org', 'Any organization or school', cnt('org')) + sel('tag', 'Any tag', cnt('tags')) + (id === 'mtl' ? sel('lang', 'Any language', cnt('lang', function (x) { return (FV.lang[x]) || x; })) + sel('rec', 'Any record', [['check', 'Needs a check'], ['noname', 'Name missing'], ['reach', 'No contact details']]) : ''), foot: btn('Clear all', 'clearf', { v: id }) + btn('Show them', 'shut', { k: 'pri' }) };
  }
  /* one person */
  function personPanel(id, pid) {
    var hist = null;
    panel(function () {
      var p = (people(id) || []).filter(function (x) { return String(x.id) === String(pid); })[0]; if (!p) return { title: 'Not found' };
      var c = comOf(p.vid), row = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
      return { title: p.name, sub: E([p.served ? pl(p.served, 'serving') : 'Hasn\u2019t served yet', p.last ? 'last ' + dayY(p.last) : ''].filter(Boolean).join(' \u00b7 ')),
        body: (p.check ? '<p class="vm-warn"><b>Needs a check.</b> ' + E(p.why || 'Open Edit to clear the flag.') + '</p>' : '')
          + '<div class="vm-acts">' + (id === 'mtl' ? btn('Place on a date', 'x', { k: 'pri', i: 'cal', a: 'data-w257assign="' + E(p.id) + '"' }) : '<button type="button" class="vm-b pri" data-w274to="' + E(p.id) + '">' + ic('cal') + 'Place on an event</button>') + (p.vid && p.email ? btn('Email', 'msg1', { v: id + ':' + p.id, i: 'mail' }) : '') + (id === 'mtl' ? btn('Edit', 'x', { i: 'pen', a: 'data-w26e="' + E(p.id) + '"' }) : '') + (p.cid ? link('Open in the CRM', '#crm/c/' + p.cid) : '') + '</div>'
          + '<h3>WhatsApp community</h3><div class="vm-line"><span>' + (c ? (c.state === 'joined' ? 'In the community' + (c.joined_at ? ' since ' + E(dayY(c.joined_at)) : '') : 'Invited ' + E(dayY(c.invited_at))) : 'Not invited yet') + '</span>' + (p.vid == null ? '<small>Place them once and the Hub can track it.</small>' : (c && c.state === 'joined' ? '' : (p.email ? btn(c ? 'Invite again' : 'Invite', 'invite1', { v: id + ':' + p.id }) : '') + btn('They\u2019re in', 'joined1', { v: p.vid })) + (c ? btn('Undo', 'com0', { v: p.vid, k: 'txt' }) : '')) + '</div>'
          + '<h3>Coming up</h3>' + (p.up.length ? '<ul class="vm-mini">' + p.up.map(function (x) { var s = ['wait', 'Waiting']; try { s = window.w257.stateOf(x); } catch (e) { /* fine */ } return '<li><a href="#' + (id === 'mtl' ? 'volunteering' : 'toronto') + '/e/' + x.e.id + '" data-vm="shut">' + E(day(x.e.event_date, { weekday: 'short' })) + '</a><span>' + E(role(x.role)) + '</span>' + chip(s[1], s[0] === 'ok' ? 'ok' : s[0] === 'no' ? 'no' : 'wait') + '</li>'; }).join('') + '</ul>' : '<p class="vm-q">On no date yet.</p>')
          + '<h3>Details</h3><dl class="vm-dl">' + row('Phone', p.phone ? '<a href="tel:' + E(String(p.phone).replace(/[^\d+]/g, '')) + '">' + E(phone(p.phone)) + '</a>' : '') + row('Email', p.email ? '<a href="mailto:' + E(p.email) + '">' + E(p.email) + '</a>' : '') + row('Roles', E(p.roles.map(function (r) { return role(r); }).join(', '))) + row('From', E(p.org)) + row('Language', E(FV.lang[p.lang] || p.lang)) + row('Area', E(p.area)) + row('Free on', E((p.days || []).map(function (d) { return WD[d]; }).join(', '))) + row('Address', E(p.address)) + row('Car', E(p.car)) + row('Tags', p.tags.map(function (t) { return chip(t); }).join(' ')) + row('Notes', E(p.notes).replace(/\n/g, '<br>')) + '</dl>'
          + (p.vid ? '<h3>Past servings</h3>' + (hist === null ? '<p class="vm-q">Loading\u2026</p>' : hist.length ? '<ul class="vm-mini">' + hist.slice(0, 8).map(function (h) { return '<li><span>' + E(dayY(h.d)) + '</span><span>' + E(role(h.r)) + '</span></li>'; }).join('') + '</ul>' + (hist.length > 8 ? '<p class="vm-q">and ' + (hist.length - 8) + ' more in the CRM.</p>' : '') : '<p class="vm-q">None yet.</p>') : '') };
    });
    var p0 = (people(id) || []).filter(function (x) { return String(x.id) === String(pid); })[0]; if (!p0 || !p0.vid) return;
    (async function () { try { var r = await db.from('event_roster').select('event_id,role,status').eq('person_id', p0.vid).eq('status', 'Confirmed').limit(200), ids = ((r && r.data) || []).map(function (x) { return x.event_id; }), ev = {}; if (ids.length) { var q = await db.from('volunteer_events').select('id,event_date,status').in('id', ids); ((q && q.data) || []).forEach(function (x) { ev[x.id] = x; }); }
      hist = ((r && r.data) || []).filter(function (x) { var e = ev[x.event_id]; return e && e.status !== 'cancelled' && String(e.event_date) < today(); }).map(function (x) { return { d: ev[x.event_id].event_date, r: x.role }; }).sort(function (a, b) { return String(a.d) < String(b.d) ? 1 : -1; }); } catch (e) { hist = []; } if (P.el) redraw(); })();
  }
  /* an email a person reviews, then sends (wa340_message_people: dry first) */
  function mailPanel(list, text, after) {
    var S = { t: text, pre: null, busy: false, err: '' }, ids = list.map(function (p) { return p.vid; }).filter(function (x) { return x != null; }).map(Number), no = list.length - ids.length;
    var go = async function (dry) {
      var ta = document.getElementById('w441mt'); if (ta) S.t = ta.value; if (S.busy) return; if (S.t.trim().length < 5) { S.err = 'Write the message first.'; redraw(); return; }
      S.busy = true; S.err = ''; redraw();
      try { var n = 0, pre = null; for (var i = 0; i < ids.length; i += 200) { var r = await rpc('wa340_message_people', { p_people: ids.slice(i, i + 200), p_message: S.t, p_event: null, p_event_date: null, p_role: null, p_dry: dry }) || {}; n += r.recipients || 0; if (!pre) pre = r; else pre.no_email = (pre.no_email || 0) + (r.no_email || 0); }
        S.busy = false; if (dry) { S.pre = Object.assign({}, pre, { recipients: n }); if (!n) S.err = 'Nobody here has an email on file.'; redraw(); } else { if (after) { try { await after(ids); } catch (e) { say('The emails went, but the list did not update: ' + msgOf(e)); } } shut(); say(pl(n, 'email') + ' on ' + (n === 1 ? 'its' : 'their') + ' way'); repaint(); } }
      catch (e) { S.busy = false; S.err = msgOf(e); redraw(); }
    };
    ST.mail = { go: go, edit: function () { S.pre = null; redraw(); } };
    panel(function () { return { title: 'Email ' + (list.length === 1 ? first(list[0].name) : pl(list.length, 'person', 'people')), sub: 'Nothing goes out until you press Send.', err: S.err,
      body: S.pre && S.pre.recipients ? '<p class="vm-q">Goes to <b>' + pl(S.pre.recipients, 'person', 'people') + '</b>' + (S.pre.no_email ? ', ' + S.pre.no_email + ' without an email' : '') + (no ? ', ' + no + ' not in the volunteer list yet' : '') + '.</p>' + ((S.pre.previews || []).slice(0, 2).map(function (x) { return '<blockquote class="vm-pre"><b data-w198skip>' + E(x.name) + '</b>' + E(x.text).replace(/\n/g, '<br>') + '</blockquote>'; }).join('')) : '<label class="vm-f"><span>The message</span><textarea id="w441mt" rows="16" maxlength="1200">' + E(S.t) + '</textarea><small>{{first_name}} becomes each person\u2019s first name.</small></label>',
      foot: S.pre && S.pre.recipients ? btn('Edit', 'mailedit') + btn(S.busy ? 'Sending\u2026' : 'Send ' + pl(S.pre.recipients, 'email'), 'mailsend', { k: 'pri', off: S.busy }) : btn('Copy the words', 'mailcopy') + btn(S.busy ? 'Checking\u2026' : 'Review', 'maildry', { k: 'pri', off: S.busy || !ids.length }) }; });
  }
  var INV = function () { return 'Hi {{first_name}}, thank you for wanting to volunteer with Welfare Avenue! Our volunteers\u2019 WhatsApp community is where we share the next dates and who we need. Join us here: ' + (ST.url || '[add the link in Settings]') + '\n\nSee you soon!'; };
  function invite(list) { if (!ST.url) { say('Add the community link in Settings first'); return; } mailPanel(list, INV(), function (ids) { return setCom(ids, 'invited'); }); }
  function picked(id) { var l = L(id); return (people(id) || []).filter(function (p) { return l.sel[p.id]; }); }
