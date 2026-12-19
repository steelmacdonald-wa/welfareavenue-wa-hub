/* wave444 (19/12/26, Steel: "I don't want super long lists", "this isn't the nicest view to organize and filter", "place volunteers and
   communicate with them even if we can't sign them up"): New applicants on the wave441 design. One short list (25 a page, waiting longest
   first), one panel per person, and one reply to several people at once, read before it goes. Takes over w309.appPage; the data, the stages
   and the functions are wave209's, wave273's, wave309's and wave340's. Nothing here sends without a person pressing Send. ASCII only. */
(function () {
  'use strict';
  if (window.w444 || !window.w309 || !window.w309.appPage) return;
  var PER = 25, S = { stage: 'new', q: '', f: {}, page: 0, sort: 'old', sel: {}, facts: null, factsAt: 0, url: null, orgs: null, fund: null, foc: 0 }, CTX = null, HASH = '#volunteering/applicants';
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function low(s) { try { return String(s == null ? '' : s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return String(s || '').toLowerCase(); } }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b || a + 's'); }
  function say(m) { try { toast(m); } catch (e) { /* fine */ } }
  function msgOf(e) { return String((e && (e.message || e.details)) || e || 'Something went wrong'); }
  async function rpc(f, a) { var r = await db.rpc(f, a || {}); if (r && r.error) throw r.error; return r ? r.data : null; }
  function VV() { try { return window.w209.state(); } catch (e) { return {}; } }
  function all() { return VV().list || null; }
  function get(id) { return (all() || []).filter(function (a) { return String(a.id) === String(id); })[0] || null; }
  function ago(iso) { return iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5)) : 0; }
  function day(iso, o, lg) { return iso ? new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(lg || 'en-CA', o || { month: 'short', day: 'numeric' }) : ''; }
  function name(a) { return a.name || 'No name'; }
  function first(a) { return String(name(a)).trim().split(/\s+/)[0]; }
  function ini(a) { return name(a).trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toUpperCase(); }
  function phone(s) { var d = String(s || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : s; }
  function word(list, k) { var x = (list || []).filter(function (r) { return r[0] === k; })[0]; return x ? x[1] : k || ''; }
  function role(k) { var w = word(CTX && CTX.ROLES, k); return w.charAt(0).toUpperCase() + w.slice(1); }
  function src(a) { return word(CTX && CTX.SOURCES, a.source); }
  function fact(a) { return (S.facts && S.facts[a.id]) || {}; }
  var IC = { search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.500 7.500 7.500 6 7.500-6"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.500 10h17M8 3v4M16 3v4"/>', plus: '<path d="M12 5v14M5 12h14"/>', way: '<path d="M12 21V3M6 5.500h9l2.500 2-2.500 2H6zM18 12H9l-2.500 2L9 16h9z"/>', back: '<path d="m15 6-6 6 6 6"/>' };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  function btn(t, act, o) { o = o || {}; return '<button type="button" class="vm-b' + (o.k ? ' ' + o.k : '') + '"' + (act ? ' data-va="' + act + '"' : '') + (o.v != null ? ' data-v="' + E(o.v) + '"' : '') + (o.off ? ' disabled' : '') + (o.a ? ' ' + o.a : '') + '>' + (o.i ? ic(o.i) : '') + (o.only ? '<span class="vm-vh">' + E(t) + '</span>' : E(t)) + '</button>'; }
  function opts(l, c) { return l.map(function (x) { return '<option value="' + E(x[0]) + '"' + (String(c == null ? '' : c) === String(x[0]) ? ' selected' : '') + '>' + E(x[1]) + '</option>'; }).join(''); }

  /* ---------- the panel ---------- */
  var P = { el: null };
  function panel(draw) {
    if (P.el) shut(true);
    var el = document.createElement('div'); el.className = 'vm-panel'; el.id = 'w444panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'w444pt');
    el.innerHTML = '<div class="bk" data-va="shut"></div><div class="pn" tabindex="-1"></div>'; P = { el: el, draw: draw, back: document.activeElement };
    document.body.appendChild(el); redraw(true); void el.offsetWidth; el.classList.add('in');
  }
  function redraw(fresh) {
    if (!P.el) return; var v = P.draw(), pn = P.el.querySelector('.pn'), bd = pn.querySelector('.bd'), top = bd ? bd.scrollTop : 0, a = document.activeElement, id = a && pn.contains(a) ? a.id : '', at = id && a.selectionStart;
    pn.innerHTML = '<header><div><h2 id="w444pt" data-w198skip>' + E(v.title) + '</h2>' + (v.sub ? '<p>' + v.sub + '</p>' : '') + '</div>' + btn('Close', 'shut', { i: 'x', only: 1, k: 'ico' }) + '</header><div class="bd">' + v.body + (v.err ? '<p class="vm-err" role="alert">' + E(v.err) + '</p>' : '') + '</div>' + (v.foot ? '<footer>' + v.foot + '</footer>' : '');
    var n = id && document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch (e) { /* not a text box */ } }
    pn.querySelector('.bd').scrollTop = fresh ? 0 : top; if (fresh) try { pn.focus({ preventScroll: true }); } catch (e) { /* fine */ }
  }
  function shut(now) { var el = P.el, b = P.back; if (!el) return; P = { el: null }; el.classList.remove('in'); if (now) el.remove(); else setTimeout(function () { el.remove(); }, 200); if (b && document.contains(b)) try { b.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
  document.addEventListener('keydown', function (e) {
    if (!P.el) return; if (e.key === 'Escape') { if (R && R.busy) return; e.stopPropagation(); shut(); return; } if (e.key !== 'Tab') return;
    var f = [].filter.call(P.el.querySelectorAll('button,a[href],input,select,textarea'), function (x) { return !x.disabled && x.offsetParent; }); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }, true);

  /* ---------- who is where ---------- */
  var STAGES = [['new', 'New'], ['back', 'Wrote back'], ['out', 'Reached out'], ['joined', 'Joined'], ['closed', 'Closed'], ['all', 'All']];
  var SAY = { back: 'They answered one of our messages and are not on a date yet. Read what they wrote, then place them.', out: 'We wrote to them. No answer after 60 days closes them by itself.', joined: 'On a serving or a fundraiser shift.', closed: 'Not a fit, no longer interested, or no reply in 60 days.' };
  function stage(a) { return a.status === 'received' ? 'new' : a.status === 'contacted' ? (fact(a).replied && !fact(a).placed ? 'back' : 'out') : a.status === 'welcomed' ? 'joined' : 'closed'; }
  function needsForm(a) { return (a.source === 'cabm' || a.source === 'fcabq') && !/Asked to sign up/.test(a.status_note || '') && !fact(a).known; }
  function nextDates(lg) {
    var t = new Date().toISOString().slice(0, 10), l = S.evs || [];
    return l.filter(function (x) { return x.kind === 'service' && x.status === 'planned' && low(x.location) === 'montreal' && x.event_date > t; }).sort(function (a, b) { return a.event_date < b.event_date ? -1 : 1; }).slice(0, 3).map(function (x) { return day(x.event_date, { weekday: 'long', month: 'long', day: 'numeric' }, lg); });
  }
  function nextStep(a) {
    var s = stage(a);
    if (s === 'back') return '<b>Wrote back</b><small>Place them or answer</small>';
    if (s === 'new') return needsForm(a) ? '<b>Ask for our form</b><small>Applied on ' + E(a.source === 'cabm' ? 'CABM' : 'Je B\u00e9n\u00e9vole') + '</small>' : '<b>Offer a date</b><small>' + E(src(a)) + '</small>';
    if (s === 'out') { var lo = fact(a).last_out || a.handled_at; return '<b>Wrote ' + E(day(lo)) + '</b><small>No answer yet</small>'; }
    return '<b>' + (s === 'joined' ? 'Joined' : a.status === 'not_fit' ? 'Not a fit' : a.status === 'withdrawn' ? 'No longer interested' : 'No reply') + '</b><small>' + E(day(a.handled_at)) + '</small>';
  }
  function match(a) {
    var f = S.f, q = low(S.q);
    if (f.role && (a.roles || []).indexOf(f.role) < 0) return false; if (f.src && a.source !== f.src) return false;
    if (f.lang && (a.language || 'none') !== f.lang) return false; if (f.org && String(a.org_id) !== f.org) return false;
    if (f.branch && low(a.chapter) !== f.branch) return false; if (f.form && !needsForm(a)) return false;
    if (f.kind && (f.kind === 'fund') !== !!a.fund_event_id) return false;
    if (f.when === 'week' && ago(a.applied_at) > 7) return false; if (f.when === 'month' && ago(a.applied_at) > 31) return false; if (f.when === 'late' && !(ago(a.applied_at) > 14)) return false;
    if (f.mine) { var m = []; try { m = window.w258v.mine() || []; } catch (e) { m = []; } if (!(a.roles || []).some(function (r) { return m.indexOf(r) >= 0; })) return false; }
    return !q || low([a.name, a.email, a.phone, a.role_text, a.message, a.org_text].join(' ')).indexOf(q) >= 0;
  }
  function shown() { var d = S.sort === 'new' ? -1 : 1; return (all() || []).filter(function (a) { return (S.stage === 'all' || stage(a) === S.stage) && match(a); }).sort(function (x, y) { return d * String(x.applied_at).localeCompare(String(y.applied_at)); }); }
  function row(a) {
    var d = ago(a.applied_at), n = stage(a) === 'new', r = (a.roles || []).map(role);
    return '<li class="vm-row' + (S.sel[a.id] ? ' on' : '') + '"><label class="ck"><input type="checkbox" data-vasel="' + a.id + '"' + (S.sel[a.id] ? ' checked' : '') + '><span class="vm-vh">Select ' + E(name(a)) + '</span></label>'
      + '<button type="button" class="who" data-va="person" data-v="' + a.id + '"><span class="av" aria-hidden="true">' + E(ini(a)) + '</span><span class="tx"><b data-w198skip>' + E(name(a)) + '</b><small>' + E(r.length ? r.slice(0, 2).join(', ') + (r.length > 2 ? ' +' + (r.length - 2) : '') : 'Any role') + '</small></span></button>'
      + '<span class="hist' + (n && d > 14 ? ' late' : '') + '"><b>' + (n ? (d ? pl(d, 'day') : 'Today') : E(day(a.applied_at))) + '</b><small>' + (n ? (d > 14 ? 'waiting, past two weeks' : 'waiting') : 'applied') + '</small></span>'
      + '<span class="nx">' + nextStep(a) + '</span><span class="cm">' + (a.language === 'fr' ? '<span class="vm-c">French</span>' : '') + '</span>'
      + '<span class="ac">' + (stage(a) === 'joined' || stage(a) === 'closed' ? btn('Open', 'person', { v: a.id }) : btn('Reply', 'reply1', { v: a.id })) + '</span></li>';
  }
  /* Wayfinder: where to start, counted from the list itself */
  function starts() {
    var l = all() || [], nw = l.filter(function (a) { return stage(a) === 'new'; }), b = l.filter(function (a) { return stage(a) === 'back'; }).length, f = new Set(nw.filter(needsForm).map(function (a) { return a.person_id || 'a' + a.id; })).size, w = nw.filter(function (a) { return !needsForm(a); }).length, out = [];
    if (b) out.push(['back', pl(b, 'person', 'people') + ' wrote back', 'Not on a date yet. Start with them.', 'See them']);
    if (f) out.push(['form', pl(f, 'person', 'people') + ' applied on CABM or Je B\u00e9n\u00e9vole', 'Ask for our form: they pick a role and a date themselves.', 'Write to them']);
    if (w) out.push(['date', pl(w, 'person', 'people') + ' wait for a date', 'Offer the next servings and the WhatsApp community.', 'Write to them']);
    return out;
  }
  function startHtml() {
    var o = S.stage === 'new' && !S.q && !Object.keys(S.f).length ? starts() : []; try { if (localStorage.getItem('w441off')) o = []; } catch (e) { /* fine */ } if (!o.length) return '';
    var late = (all() || []).filter(function (a) { return stage(a) === 'new' && ago(a.applied_at) > 14; }).length;
    return '<aside class="va-way" aria-label="Where to start, from Wayfinder"><span class="w">' + ic('way') + '</span><div class="h"><b>Where to start</b>' + (late ? '<p>' + pl(late, 'person has', 'people have') + ' waited more than two weeks. CABM asks for a reply within two.</p>' : '<p>Everyone new is inside the two weeks.</p>') + '</div><ul>' + o.map(function (x) { return '<li><span><b>' + E(x[1]) + '</b><small>' + E(x[2]) + '</small></span>' + btn(x[3], 'start', { v: x[0] }) + '</li>'; }).join('') + '</ul></aside>';
  }
  var FL = { role: 'Role', src: 'Applied on', lang: 'Language', org: 'Organization', branch: 'Branch', when: 'Applied', kind: 'For', form: 'Our form', mine: 'My roles' };
  function fwords() { return { when: { week: 'this week', month: 'this month', late: 'over two weeks ago' }, lang: { fr: 'French', en: 'English', none: 'not known' }, kind: { serv: 'servings', fund: 'fundraisers' }, form: { 1: 'not filled in yet' }, mine: { 1: 'only mine' } }; }
  function fword(k, v) { return k === 'role' ? role(v) : k === 'src' ? word(CTX.SOURCES, v) : k === 'org' ? (S.orgs && S.orgs[v]) || 'Organization' : (fwords()[k] && fwords()[k][v]) || v.charAt(0).toUpperCase() + v.slice(1); }
  function html() {
    if (!all()) return '<div class="vm-sk" role="status"><span class="vm-vh">Loading</span><i></i><i></i><i></i><i></i><i></i></div>';
    var l = shown(), max = Math.max(1, Math.ceil(l.length / PER)), fs = Object.keys(S.f), n = Object.keys(S.sel).length, c = {}; if (S.page >= max) S.page = max - 1;
    all().forEach(function (a) { if (match(a)) { c[stage(a)] = (c[stage(a)] || 0) + 1; c.all = (c.all || 0) + 1; } });
    return startHtml()
      + '<div class="vm-bar"><label class="vm-s">' + ic('search') + '<span class="vm-vh">Search</span><input type="search" id="w444q" placeholder="Name, email, phone or message" value="' + E(S.q) + '" autocomplete="off"></label>' + btn('Filters' + (fs.length ? ' (' + fs.length + ')' : ''), 'filters', { i: 'sliders', k: fs.length ? 'on' : '' })
      + '<label class="vm-sel"><span class="vm-vh">Sort by</span><select data-vasort>' + opts([['old', 'Waiting longest'], ['new', 'Newest']], S.sort) + '</select></label>' + btn('Add', '', { i: 'plus', a: 'data-w209a="add" data-ctx="volunteers" aria-label="Add an applicant"' }) + '</div>'
      + '<div class="vm-seg" role="group" aria-label="Which applicants">' + STAGES.map(function (t) { return '<button type="button" data-va="stage" data-v="' + t[0] + '" aria-pressed="' + (S.stage === t[0]) + '">' + t[1] + '<i>' + (c[t[0]] || 0) + '</i></button>'; }).join('') + '</div>'
      + (fs.length ? '<div class="vm-on">' + fs.map(function (k) { return '<button type="button" data-va="unf" data-v="' + k + '" aria-label="Remove the filter ' + E(FL[k]) + '">' + E(FL[k] + ': ' + fword(k, S.f[k])) + ic('x') + '</button>'; }).join('') + btn('Clear all', 'clear', { k: 'txt' }) + '</div>' : '')
      + (SAY[S.stage] ? '<p class="vm-say">' + SAY[S.stage] + '</p>' : '')
      + (n ? '<div class="vm-bulk" role="status"><b>' + n + ' selected</b>' + btn('Reply to ' + (n === 1 ? 'them' : 'all ' + n), 'reply', { i: 'mail' }) + (n < l.length ? btn('Select all ' + l.length, 'selall') : '') + btn('Clear', 'unsel', { k: 'txt' }) + '</div>' : '')
      + (l.length ? '<ul class="vm-list">' + l.slice(S.page * PER, (S.page + 1) * PER).map(row).join('') + '</ul>' + (l.length > PER ? '<nav class="vm-pg" aria-label="Pages"><span>' + (S.page * PER + 1) + ' to ' + Math.min(l.length, (S.page + 1) * PER) + ' of ' + l.length + '</span>' + btn('Previous', 'page', { v: -1, off: !S.page }) + btn('Next', 'page', { v: 1, off: S.page >= max - 1 }) + '</nav>' : '')
        : '<div class="vm-none"><b>' + (S.stage === 'new' && !S.q && !fs.length ? 'Nobody is waiting' : 'No one matches') + '</b><p>' + (S.stage === 'new' && !S.q && !fs.length ? 'Every applicant has an answer.' : 'Try another stage or clear the filters.') + '</p>' + (S.q || fs.length ? btn('Clear the filters', 'clear') : '') + '</div>');
  }
  function root() { return document.querySelector('#volunteering #w444list'); }
  function repaint() { var r = root(), h; if (r) { h = html(); if (r.__h !== h) { r.__h = h; r.innerHTML = h; } var q = document.getElementById('w444q'); if (q && S.foc) { q.focus(); try { q.setSelectionRange(S.foc, S.foc); } catch (e) { /* fine */ } } } if (P.el) redraw(); }
  async function load(force) {
    if (!force && Date.now() - S.factsAt < 60000) return; S.factsAt = Date.now();
    var go = function (p, f) { return Promise.resolve(p).then(f).catch(function () { /* the list works without it */ }); };
    await Promise.all([go(rpc('wa444_app_facts'), function (d) { var m = {}; (d || []).forEach(function (x) { m[x.id] = x; }); S.facts = m; }),
      go(db.from('app_config').select('key,value').eq('key', 'vol_whatsapp_community_url'), function (r) { ((r && r.data) || []).forEach(function (x) { if (x.key === 'vol_whatsapp_community_url') S.url = x.value || ''; }); }),
      go(db.from('volunteer_events').select('id,kind,status,location,event_date').gte('event_date', new Date().toISOString().slice(0, 10)).order('event_date', { ascending: true }).limit(60), function (r) { S.evs = (r && r.data) || []; }),
      go(db.from('volunteer_orgs').select('id,name,short'), function (r) { var m = {}; ((r && r.data) || []).forEach(function (o) { m[o.id] = o.short || o.name; }); S.orgs = m; })]);
    repaint();
  }
  var oldPage = window.w309.appPage;
  window.w309.appPage = function (c) { if (!(typeof isStaff === 'function' && isStaff())) return oldPage.apply(this, arguments); CTX = c; load(); var h = html(); setTimeout(function () { var r = root(); if (r) r.__h = h; }, 0); return '<div id="w444list" class="vm-page w309ap">' + h + '</div>'; };

  /* ---------- one person ---------- */
  function wrote(a) { return String(a.message || '').split('\n').filter(function (l) { return !/^\s*(Language|Phone given|CV|Notification email|Pronoun)\s*:/i.test(l) && !/^https?:\/\/(cdn\.ca\.yapla|mail\.google)/i.test(l.trim()); }).join('\n').trim(); }
  function pronoun(a) { var m = /^\s*Pronoun\s*:\s*(.+)$/im.exec(a.message || ''); return m ? m[1].trim() : ''; }
  function person(id) {
    R = null; var note = '', busy = false;
    S.act = async function (s) {
      var a = get(id), t = document.getElementById('w444note'); note = t ? t.value.trim() : ''; if (busy || !a) return; busy = true;
      try { await status(a, s, note); say(name(a) + ': ' + { contacted: 'reached out', not_fit: 'not a fit', withdrawn: 'no longer interested', received: 'back to New' }[s]); shut(); } catch (e) { say('Could not save: ' + msgOf(e)); }
      busy = false; done();
    };
    panel(function () {
      var a = get(id); if (!a) return { title: 'Not found', body: '' }; var f = fact(a), open = a.status === 'received' || a.status === 'contacted', dl = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };
      return { title: name(a), sub: E('Applied ' + day(a.applied_at, { month: 'long', day: 'numeric' }) + ' on ' + src(a)) + (stage(a) === 'new' && ago(a.applied_at) > 14 ? ' \u00b7 <b class="va-late">waiting ' + ago(a.applied_at) + ' days</b>' : ''),
        body: '<div class="vm-acts">' + (a.email && open ? btn('Reply', 'reply1', { v: id, k: 'pri', i: 'mail' }) : '') + (a.person_id ? btn('Place on a date', '', { i: 'cal', a: 'data-w257assign="' + E(a.person_id) + '" data-w257app="' + id + '"' }) : '') + (a.cv_url ? '<a class="vm-b" href="' + E(a.cv_url) + '" target="_blank" rel="noopener">CV</a>' : a.cv_path ? btn('CV', '', { a: 'data-w209cv="' + E(a.cv_path) + '"' }) : '') + (a.contact_id ? '<a class="vm-b" href="#crm/c/' + E(a.contact_id) + '">Open in the CRM</a>' : '') + '</div>'
          + (wrote(a) ? '<h3>What they wrote</h3><blockquote class="vm-pre" data-w198skip>' + E(wrote(a)).replace(/\n/g, '<br>') + '</blockquote>' : '')
          + '<h3>Details</h3><dl class="vm-dl">' + dl('Wants to', E((a.roles || []).map(role).join(', ') || a.role_text || 'Any role')) + dl('Pronouns', E(pronoun(a))) + dl('Email', a.email ? '<a href="mailto:' + E(a.email) + '">' + E(a.email) + '</a>' : '') + dl('Phone', a.phone ? '<a href="tel:' + E(String(a.phone).replace(/[^\d+]/g, '')) + '">' + E(phone(a.phone)) + '</a>' : '') + dl('Language', E(a.language === 'fr' ? 'French' : a.language === 'en' ? 'English' : '')) + dl('From', E((a.org_id && S.orgs && S.orgs[a.org_id]) || a.org_text)) + dl('Messages', f.outs ? pl(f.outs, 'sent', 'sent') + (f.last_out ? ', last ' + E(day(f.last_out)) : '') + (f.replied ? '. They wrote back.' : '. No answer yet.') : 'None yet') + dl('Last step', a.handled_by ? E(a.handled_by + ', ' + day(a.handled_at)) + (a.status_note ? '<br>' + E(a.status_note) : '') : '') + '</dl>'
          + '<h3>' + (open ? 'No email needed?' : 'Changed your mind?') + '</h3><label class="vm-f"><span>A note (optional)</span><input id="w444note" type="text" maxlength="300" value="' + E(note) + '"></label><div class="vm-acts">' + (open ? (a.status === 'received' ? btn('I called or wrote already', 'act', { v: 'contacted' }) : '') + btn('Not a fit', 'act', { v: 'not_fit' }) + btn('No longer interested', 'act', { v: 'withdrawn' }) : btn('Back to New', 'act', { v: 'received' })) + '</div>' };
    });
  }
  async function status(a, s, note) { await rpc('wa209_vol_app_status', { p_id: Number(a.id), p_status: s, p_note: note || null }); a.status = s; a.status_note = note || a.status_note; try { a.handled_by = USER.name || USER.email; } catch (e) { /* fine */ } a.handled_at = new Date().toISOString(); }
  function done() { var v = VV(); v.n = (v.list || []).filter(function (a) { return a.status === 'received' || a.status === 'contacted'; }).length; try { window.w209.counts(true); } catch (e) { /* fine */ } S.factsAt = 0; load(true); repaint(); try { window.w209.load(true).then(repaint); } catch (e) { /* fine */ } }

  /* ---------- a reply, to one person or to many ---------- */
  var R = null;
  function bullets(lg) { return nextDates(lg).map(function (d) { return '- ' + d; }).join('\n'); }
  var WORDS = {
    date: { t: 'Offer the next dates', s: 'They answer with the one that works.', ok: function () { return nextDates().length; },
      en: function (late) { return 'Hi {{first_name}},\n\nThank you for applying to volunteer with Welfare Avenue' + (late ? ', and sorry for the wait' : '') + '. We would love to have you with us.\n\nOur next Montreal servings:\n' + bullets('en-CA') + '\n\nReply with the date that works for you and we will find you a role.' + (S.url ? '\n\nOur volunteers also share dates and news in our WhatsApp community. Join us: ' + S.url : '') + '\n\nThe Welfare Avenue volunteer team'; },
      fr: function (late) { return 'Bonjour {{first_name}},\n\nMerci d\u2019avoir postul\u00e9 comme b\u00e9n\u00e9vole chez Welfare Avenue' + (late ? ', et d\u00e9sol\u00e9s pour l\u2019attente' : '') + '. Nous serions ravis de vous compter parmi nous.\n\nNos prochains services \u00e0 Montr\u00e9al :\n' + bullets('fr-CA') + '\n\nR\u00e9pondez avec la date qui vous convient et nous vous trouverons un r\u00f4le.' + (S.url ? '\n\nNos b\u00e9n\u00e9voles partagent aussi les dates et les nouvelles dans notre communaut\u00e9 WhatsApp. Rejoignez-nous : ' + S.url : '') + '\n\nL\u2019\u00e9quipe des b\u00e9n\u00e9voles de Welfare Avenue'; } },
    form: { t: 'Ask them to fill in our form', s: 'For CABM, Je B\u00e9n\u00e9vole and email. They pick a role and dates.', form: 1 },
    later: { t: 'No spot right now', s: 'Keeps them close: WhatsApp and the next dates.', com: 1, ok: function () { return S.url; },
      en: function () { var d = nextDates('en-CA'); return 'Hi {{first_name}},\n\nThank you for applying to volunteer with Welfare Avenue. Our next serving is full, and we do not want to lose you.\n\nJoin our volunteers\u2019 WhatsApp community. It is where we share new dates first and where the team meets: ' + S.url + (d.length > 1 ? '\n\nComing up after that: ' + d.slice(1).join(' and ') + '. Reply if one of them works for you.' : '') + '\n\nSee you soon,\nThe Welfare Avenue volunteer team'; },
      fr: function () { var d = nextDates('fr-CA'); return 'Bonjour {{first_name}},\n\nMerci d\u2019avoir postul\u00e9 comme b\u00e9n\u00e9vole chez Welfare Avenue. Notre prochain service est complet, et nous tenons \u00e0 vous garder parmi nous.\n\nRejoignez la communaut\u00e9 WhatsApp de nos b\u00e9n\u00e9voles. C\u2019est l\u00e0 que nous annon\u00e7ons les nouvelles dates en premier et que l\u2019\u00e9quipe se retrouve : ' + S.url + (d.length > 1 ? '\n\nLes dates suivantes : ' + d.slice(1).join(' et ') + '. R\u00e9pondez si l\u2019une d\u2019elles vous convient.' : '') + '\n\n\u00c0 bient\u00f4t,\nL\u2019\u00e9quipe des b\u00e9n\u00e9voles de Welfare Avenue'; } },
    own: { t: 'Write your own', s: 'Start from a blank message.', en: function () { return 'Hi {{first_name}},\n\n'; }, fr: function () { return 'Bonjour {{first_name}},\n\n'; } }
  };
  function lg(a) { return a.language === 'fr' || (!a.language && a.source === 'fcabq') ? 'fr' : 'en'; }
  function reply(ids, kind) {
    var list = ids.map(get).filter(Boolean); R = { list: list, kind: null, t: {}, pre: null, busy: false, err: '', n: 0 };
    panel(function () {
      var l = R.list, g = { en: l.filter(function (a) { return lg(a) === 'en'; }), fr: l.filter(function (a) { return lg(a) === 'fr'; }) }, w = WORDS[R.kind], who = l.length === 1 ? name(l[0]) : pl(l.length, 'person', 'people'), L2 = ['en', 'fr'].filter(function (k) { return g[k].length; });
      if (!w) return { title: 'Reply to ' + who, sub: l.length > 1 && g.fr.length && g.en.length ? g.en.length + ' in English, ' + g.fr.length + ' in French' : 'Nothing goes out until you press Send.', err: R.err,
        body: '<ul class="va-pick">' + Object.keys(WORDS).map(function (k) { var x = WORDS[k], n = k === 'form' ? l.filter(function (a) { return a.source !== 'website' && a.email; }).length : l.length, off = (x.ok && !x.ok()) || !n; return '<li><button type="button" data-va="kind" data-v="' + k + '"' + (off ? ' disabled' : '') + '><b>' + E(x.t) + '</b><small>' + E(off ? (k === 'form' ? 'They already filled in our form.' : k === 'later' ? 'Add the WhatsApp link in Settings first.' : 'No serving is planned yet.') : x.s + (n < l.length ? ' Goes to ' + n + ' of ' + l.length + '.' : '')) + '</small></button></li>'; }).join('') + '</ul>'
          + (l.length > 1 ? '<h3>Who gets it</h3><ul class="vm-mini">' + l.slice(0, 60).map(function (a) { return '<li><span data-w198skip>' + E(name(a)) + '</span>' + (lg(a) === 'fr' ? '<span class="vm-c">French</span>' : '') + btn('Leave out ' + name(a), 'drop', { v: a.id, i: 'x', only: 1, k: 'ico' }) + '</li>'; }).join('') + '</ul>' + (l.length > 60 ? '<p class="vm-q">and ' + (l.length - 60) + ' more.</p>' : '') : '') };
      var send = R.pre, tot = send ? send.n : 0;
      return { title: w.t, sub: 'To <b data-w198skip>' + E(who) + '</b>. Nothing goes out until you press Send.', err: R.err,
        body: R.busy && !send ? '<p class="vm-q" role="status">Preparing the email\u2026</p>' : send ? '<p class="vm-q">' + (R.busy ? 'Sending. Keep this open: ' + R.n + ' of ' + tot + '.' : 'Goes to <b>' + pl(tot, 'person', 'people') + '</b>' + (send.no ? ', ' + send.no + ' left out (no email, or they said no to email)' : '') + '. This is what they read.') + '</p>' + send.views.map(function (x) { return '<blockquote class="vm-pre"><b data-w198skip>' + E(x[0]) + '</b>' + E(x[1]).replace(/\n/g, '<br>') + '</blockquote>'; }).join('')
          : L2.map(function (k) { return '<label class="vm-f"><span>' + (k === 'fr' ? 'In French' : 'In English') + (L2.length > 1 ? ', to ' + g[k].length : '') + '</span><textarea id="w444t' + k + '" data-vat="' + k + '" rows="' + (L2.length > 1 ? 13 : 17) + '" maxlength="1200" lang="' + k + '">' + E(R.t[k]) + '</textarea></label>'; }).join('') + '<p class="vm-q">{{first_name}} becomes each person\u2019s first name.</p>',
        foot: btn('Back', 'rback', { i: 'back', off: R.busy }) + (send ? btn(R.busy ? 'Sending\u2026' : 'Send ' + pl(tot, 'email'), 'rsend', { k: 'pri', off: R.busy || !tot }) : btn(R.busy ? 'Checking\u2026' : 'Review', 'rdry', { k: 'pri', off: R.busy })) };
    });
    if (kind) pick(kind);
  }
  function pick(k) {
    var late = R.list.every(function (a) { return a.status === 'received' && ago(a.applied_at) > 14; }); R.kind = k; R.pre = null; R.err = '';
    if (WORDS[k].form) { var one = {}; R.list = R.list.filter(function (a) { var k = a.person_id || 'a' + a.id; return a.source !== 'website' && a.email && !one[k] && (one[k] = 1); }); dry(); return; }
    ['en', 'fr'].forEach(function (x) { R.t[x] = WORDS[k][x](late); }); redraw(true);
  }
  function groups() { var o = []; ['en', 'fr'].forEach(function (k) { var ids = {}; R.list.forEach(function (a) { if (lg(a) === k && a.person_id) ids[a.person_id] = 1; }); ids = Object.keys(ids).map(Number); for (var i = 0; i < ids.length; i += 200) o.push([k, ids.slice(i, i + 200)]); }); return o; }
  async function dry() {
    var X = R; if (X.busy) return; X.busy = true; X.err = ''; redraw();
    try {
      var views = [], n = 0, no = 0;
      if (WORDS[X.kind].form) { var seen = {}; for (var a of X.list) { if (seen[lg(a)]) continue; seen[lg(a)] = 1; var d = await rpc('wa273_ask_signup', { p_id: Number(a.id), p_send: false }) || {}; if (d.ok === false) { if (X.list.length === 1) throw new Error(d.error); continue; } views.push([name(a) + ': ' + d.subject, d.text]); } n = X.list.length; }
      else for (var g of groups()) { var t = String(X.t[g[0]] || '').trim(); if (t.length < 25) throw new Error('Write the message' + (g[0] === 'fr' ? ' in French' : '') + ' first.'); var r = await rpc('wa340_message_people', { p_people: g[1], p_message: t, p_event: null, p_event_date: null, p_role: null, p_dry: true }) || {}; n += r.recipients || 0; no += (r.no_email || 0) + (r.unknown || 0); var p = (r.previews || [])[0]; if (p) views.push([p.name, t.replace(/\{\{first_name\}\}/g, String(p.name || '').trim().split(/\s+/)[0] || 'there')]); }
      if (!n) throw new Error('Nobody here can get an email.'); X.pre = { n: n, no: no, views: views };
    } catch (e) { X.err = msgOf(e); if (WORDS[X.kind].form) X.kind = null; }
    X.busy = false; if (R === X) redraw(true);
  }
  async function send() {
    var X = R; if (X.busy || !X.pre) return; X.busy = true; X.err = ''; X.n = 0; redraw(); var bad = [], sent = 0;
    try {
      if (WORDS[X.kind].form) for (var a of X.list.slice()) { var d = null; try { d = await rpc('wa273_ask_signup', { p_id: Number(a.id), p_send: true }) || {}; } catch (e) { d = { ok: false, error: msgOf(e) }; } if (d.ok === false) bad.push([a, d.error]); else { sent++; a.status = d.status || 'contacted'; a.status_note = d.note || a.status_note; a.handled_by = d.by || a.handled_by; a.handled_at = new Date().toISOString(); } X.n++; if (P.el) redraw(); }
      else {
        var ids = []; for (var g of groups()) { var r = await rpc('wa340_message_people', { p_people: g[1], p_message: X.t[g[0]].trim(), p_event: null, p_event_date: null, p_role: null, p_dry: false }) || {}; sent += r.recipients || 0; (r.previews || []).forEach(function (p) { ids.push(Number(p.person_id)); }); X.gone = 1; X.n = sent; if (P.el) redraw(); }
        /* the previews list at most 60 people a call: past that, everyone in the group was written to except those the check left out */
        var note = { date: 'Offered the next dates by email', later: 'No spot right now: offered WhatsApp and later dates', own: 'Emailed' }[X.kind], cut = sent > ids.length;
        for (var b of X.list) if ((cut || ids.indexOf(Number(b.person_id)) >= 0) && b.status === 'received') { try { await status(b, 'contacted', note); } catch (e) { bad.push([b, 'the email went, the stage did not move']); } }
        if (S.url && WORDS[X.kind].com && ids.length) try { await rpc('wa441_community_set', { p_people: ids, p_state: 'invited' }); } catch (e) { /* the email went; the invite mark can be set by hand */ }
      }
    } catch (e) { X.err = (sent ? pl(sent, 'email') + ' went out, then: ' : '') + msgOf(e); }
    X.busy = false;
    if (X.err) { X.pre = null; if (sent) { X.kind = null; X.list = X.list.filter(function (a) { return a.status === 'received'; }); } redraw(true); done(); return; }
    S.sel = {}; if (bad.length) { panel(function () { return { title: sent + ' sent, ' + bad.length + ' not', sub: 'These stay in the list.', body: '<ul class="vm-mini">' + bad.map(function (x) { return '<li><span data-w198skip>' + E(name(x[0])) + '</span><small>' + E(x[1]) + '</small></li>'; }).join('') + '</ul>', foot: btn('Close', 'shut', { k: 'pri' }) }; }); } else { shut(); say(pl(sent, 'email') + ' on ' + (sent === 1 ? 'its' : 'their') + ' way'); }
    R = null; done();
  }

  function filters() {
    var l = all() || [], cnt = function (g, w) { var m = {}; l.forEach(function (a) { [].concat(g(a) || []).forEach(function (x) { if (x) m[x] = (m[x] || 0) + 1; }); }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return [k, w(k) + ' (' + m[k] + ')']; }); };
    var sel = function (k, any, o) { return o.length ? '<label class="vm-f"><span>' + FL[k] + '</span><select id="w444f' + k + '" data-vaf="' + k + '">' + opts([['', any]].concat(o), S.f[k]) + '</select></label>' : ''; }, m = []; try { m = window.w258v.mine() || []; } catch (e) { m = []; } var br = cnt(function (a) { return low(a.chapter); }, function (k) { return k.charAt(0).toUpperCase() + k.slice(1); });
    return { title: 'Filters', sub: pl(shown().length, 'person matches', 'people match'), body: sel('role', 'Any role', cnt(function (a) { return a.roles; }, role)) + (m.length ? sel('mine', 'Everyone\u2019s', [['1', 'Only mine']]) : '') + sel('when', 'Any time', [['week', 'This week'], ['month', 'This month'], ['late', 'Over two weeks ago']]) + sel('src', 'Anywhere', cnt(function (a) { return a.source; }, function (k) { return word(CTX.SOURCES, k); })) + sel('form', 'Everyone', [['1', 'Not filled in yet (CABM, Je B\u00e9n\u00e9vole)']]) + sel('lang', 'Any language', cnt(function (a) { return a.language || 'none'; }, function (k) { return { fr: 'French', en: 'English', none: 'Not known' }[k] || k; })) + sel('kind', 'Servings and fundraisers', l.some(function (a) { return a.fund_event_id; }) ? [['serv', 'Servings'], ['fund', 'Fundraisers']] : []) + sel('org', 'Any organization', cnt(function (a) { return a.org_id; }, function (k) { return (S.orgs && S.orgs[k]) || 'Organization ' + k; })) + (br.length > 1 ? sel('branch', 'Every branch', br) : ''), foot: btn('Clear all', 'clear') + btn('Show them', 'shut', { k: 'pri' }) };
  }
  function sel() { return Object.keys(S.sel).filter(get); }
  var DO = { shut: function () { if (R && R.busy) { say('Still sending'); return; } shut(); }, stage: function (v) { S.stage = v; S.page = 0; S.sel = {}; repaint(); }, person: person, page: function (v) { S.page += +v; repaint(); var r = root(); if (r) r.scrollIntoView({ block: 'start' }); },
    filters: function () { R = null; panel(filters); }, unf: function (k) { delete S.f[k]; S.page = 0; repaint(); }, clear: function () { S.f = {}; S.q = ''; S.page = 0; repaint(); }, unsel: function () { S.sel = {}; repaint(); }, selall: function () { shown().forEach(function (a) { S.sel[a.id] = 1; }); repaint(); },
    reply: function () { reply(sel()); }, reply1: function (v) { reply([v]); }, act: function (v) { S.act(v); }, kind: pick, drop: function (v) { R.list = R.list.filter(function (a) { return String(a.id) !== v; }); if (R.list.length) redraw(); else shut(); },
    rback: function () { if (R.pre && !WORDS[R.kind].form) R.pre = null; else { R.kind = null; R.pre = null; } R.err = ''; redraw(true); }, rdry: dry, rsend: send,
    start: function (v) { if (v === 'back') { DO.stage('back'); return; } var l = shown().filter(function (a) { return v === 'form' ? needsForm(a) : !needsForm(a); }); reply(l.map(function (a) { return a.id; }), v); } };
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-va]') : null; if (!t || t.disabled) return; var a = t.getAttribute('data-va'); if (DO[a]) { e.preventDefault(); DO[a](t.getAttribute('data-v')); } });
  /* Place, Edit and the like open the Hub's own window: the side panel (this one and wave441's) leaves first, or it covers it */
  window.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('.vm-panel :is([data-w257assign],[data-w274to],[data-w26e])') : null; if (!t) return; var b = t.closest('.vm-panel').querySelector('.bk'); setTimeout(function () { b.click(); }, 0); }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t.id === 'w444q') { S.q = t.value; S.page = 0; S.foc = t.selectionStart || t.value.length; repaint(); S.foc = 0; } else if (R && t.getAttribute && t.getAttribute('data-vat')) R.t[t.getAttribute('data-vat')] = t.value; });
  document.addEventListener('change', function (e) { var t = e.target; if (!t.getAttribute) return; if (t.hasAttribute('data-vasel')) { var v = t.getAttribute('data-vasel'); if (t.checked) S.sel[v] = 1; else delete S.sel[v]; repaint(); } else if (t.hasAttribute('data-vasort')) { S.sort = t.value; S.page = 0; repaint(); } else if (t.hasAttribute('data-vaf')) { var k = t.getAttribute('data-vaf'); if (t.value) S.f[k] = t.value; else delete S.f[k]; S.page = 0; repaint(); } });
  addEventListener('hashchange', function () { if (P.el && location.hash.indexOf(HASH) !== 0 && !(R && R.busy)) shut(true); });
  var st = document.createElement('style'); st.id = 'w444css'; st.textContent = '@@CSS@@'; document.head.appendChild(st);
  if (/^#volunteering\/people/.test(location.hash) && document.getElementById('w26q')) { try { waVolRender(); } catch (e) { /* drawn on the next visit */ } }
  if (document.getElementById('w209v')) { try { window.w209.paint(); } catch (e) { /* drawn on the next visit */ } }
  window.w444 = { state: function () { return S; }, reply: function () { return R; }, stage: stage, paint: repaint };
})();
