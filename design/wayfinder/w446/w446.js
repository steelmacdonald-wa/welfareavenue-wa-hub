/* Welfare Avenue: wave446, Wayfinder steps in (19/12/26). Steel: "explore how wayfinder could be proactive and go from the bottom right
   corner to somewhere on a page where it could go help", then "yes" to the first two: Fill the gap (servings with no meal count) and
   Offer a draft (bigger gifts with no personal thank-you yet).
   Wayfinder leaves its corner button, glides to the heading of the page, and opens one small card with one job. Home and Program Builder
   (meal counts; gifts on Home for fundraising and admins), a donor's CRM page (their thank-you). The Volunteer Manager is left to wave441.
   Rules: one card at a time, three a day at most, never while someone is typing or scrolling, "Not now" quiets that card for a week, and
   "Turn tips off" is the same switch as wave441's tips. Nothing is saved or sent without a click: Save goes through wa388_record (the
   same path as the Slack replies), a draft is shown to edit and copy, "I've thanked them" ticks the thank-you task and logs it on the
   donor's timeline. Data: wa446_nudges(), wa446_meals_record(), wa446_gift_thanked(). */
(function () {
  if (window.w446) return;
  var SIGN = '__SIGN__';
  var G = '#103F39', C = '#FFFAF2', K = '#1F201E', P = '#6F64AB', Y = '#DCA527';
  var S = { data: null, at: 0, busy: false, cur: null, seen: {}, last: 0, route: 0 };
  var css = document.createElement('style'); css.id = 'w446css';
  css.textContent = [
    '#w446pin,#w446fly{position:absolute;z-index:10030;width:34px;height:34px;border-radius:10px;background:' + G + ';display:grid;place-items:center;box-shadow:0 6px 16px rgba(16,63,57,.28),inset 0 0 0 1px rgba(255,250,242,.22);pointer-events:none}',
    '#w446fly{position:fixed;left:0;top:0;will-change:transform}',
    '#w446pin svg,#w446fly svg{width:28px;height:28px}',
    '#w446{position:absolute;z-index:10031;width:330px;max-width:calc(100vw - 24px);box-sizing:border-box;background:' + G + ';color:' + C + ';border-radius:16px;padding:14px 15px 12px;',
    'box-shadow:0 18px 40px rgba(16,63,57,.30),0 2px 6px rgba(16,63,57,.18),inset 0 0 0 1px rgba(255,250,242,.16);font:14px/1.45 "Space Grotesk","Helvetica Neue",Arial,sans-serif;opacity:0;transform:translateY(-4px) scale(.97);',
    'transition:opacity 200ms cubic-bezier(.23,1,.32,1),transform 200ms cubic-bezier(.23,1,.32,1)}',
    '#w446.in{opacity:1;transform:none}#w446.out{opacity:0;transform:translateY(-4px) scale(.97);transition-duration:140ms}',
    '#w446 .ar{position:absolute;top:-6px;width:12px;height:12px;background:' + G + ';transform:rotate(45deg);border-radius:2px}#w446.up .ar{top:auto;bottom:-6px}',
    '#w446 header{display:flex;align-items:center;gap:9px;margin:0 0 6px}#w446 header .w{width:22px;height:22px;flex:none}#w446 header .w svg{width:22px;height:22px}',
    '#w446 header b{flex:1;font:600 21px/1.05 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.2px}',
    '#w446 .x{all:unset;cursor:pointer;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:rgba(255,250,242,.75);font-size:18px}#w446 .x:hover{background:rgba(255,250,242,.12)}',
    '#w446 p{margin:0 0 10px}#w446 p b{color:' + C + '}#w446 a{color:' + C + ';text-decoration-color:rgba(255,250,242,.45)}',
    '#w446 ul{list-style:none;margin:0 0 10px;padding:0;display:flex;flex-direction:column;gap:6px}',
    '#w446 li{display:grid;grid-template-columns:1fr 74px auto;gap:8px;align-items:center;background:rgba(255,250,242,.08);border-radius:10px;padding:7px 8px 7px 10px}',
    '#w446 li .d b{display:block;font-size:13.5px}#w446 li .d small{display:block;font-size:12px;color:rgba(255,250,242,.7)}',
    '#w446 li .d small a{color:' + Y + '}#w446 li.ok{grid-template-columns:1fr auto}#w446 li.ok .v{font-size:13px;color:' + Y + ';font-weight:600}',
    '#w446 input[type=number]{box-sizing:border-box;width:74px;height:34px;border-radius:8px;border:0;background:' + C + ';color:' + K + ';font:500 14px "Space Grotesk",sans-serif;padding:0 8px}',
    '#w446 textarea{box-sizing:border-box;width:100%;min-height:150px;border-radius:10px;border:0;background:' + C + ';color:' + K + ';font:13.5px/1.5 "Space Grotesk",sans-serif;padding:10px;resize:vertical;margin:0 0 8px}',
    '#w446 .b{all:unset;box-sizing:border-box;cursor:pointer;font:600 14px/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.8px;text-transform:uppercase;border-radius:8px;padding:9px 12px;',
    'background:' + Y + ';color:' + G + ';transition:transform 160ms cubic-bezier(.23,1,.32,1),opacity 160ms ease;text-align:center}#w446 .b:active{transform:scale(.97)}#w446 .b[disabled]{opacity:.55;cursor:default}',
    '#w446 .b.o{background:transparent;color:' + C + ';box-shadow:inset 0 0 0 1px rgba(255,250,242,.4)}',
    '#w446 .t{all:unset;cursor:pointer;font-size:12.5px;color:rgba(255,250,242,.72);padding:6px 4px;border-radius:6px}#w446 .t:hover{color:' + C + '}',
    '#w446 .acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 6px}',
    '#w446 footer{display:flex;gap:6px;justify-content:flex-end;border-top:1px solid rgba(255,250,242,.14);padding-top:6px;margin-top:4px}',
    '#w446 .how{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#w446 .note{font-size:12.5px;color:rgba(255,250,242,.75);margin:0 0 8px}',
    '#w446 .done{display:flex;align-items:center;gap:8px;color:' + Y + ';font-weight:600;margin:2px 0 8px}',
    '@media (max-width:700px){#w446{position:fixed;left:12px!important;right:12px;top:auto!important;bottom:calc(92px + env(safe-area-inset-bottom));width:auto;max-width:none}#w446 .ar{display:none}#w446pin{display:none}}',
    '@media (prefers-reduced-motion:reduce){#w446,#w446.in,#w446.out{transform:none!important}}'
  ].join('');
  document.head.appendChild(css);

  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function toast(m) { try { window.toast(m); } catch (e) {} }
  function staff() { try { return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  function phone() { return window.matchMedia('(max-width:700px)').matches; }
  function still() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function money(n) { n = Number(n) || 0; return '$' + (n % 1 ? n.toFixed(2) : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function day(d, wd) { try { return new Date(String(d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-CA', Object.assign({ timeZone: 'UTC', month: 'short', day: 'numeric' }, wd ? { weekday: 'short' } : {})); } catch (e) { return d; } }
  function svg(px) { return '<svg viewBox="0 0 100 100" width="' + px + '" height="' + px + '" aria-hidden="true">' + SIGN + '</svg>'; }

  /* ---------- the rules: when Wayfinder may speak ---------- */
  function tipsOff() { return ls('w441off') === '1'; }
  function snoozed(k) { var u = ls('w446.snooze.' + k); return !!u && u > today(); }
  function snooze(k) { var d = new Date(Date.now() + 7 * 864e5); ls('w446.snooze.' + k, d.toISOString().slice(0, 10)); }
  function shownToday() { var v = (ls('w446.day') || '').split('|'); return v[0] === today() ? (+v[1] || 0) : 0; }
  function countShow() { ls('w446.day', today() + '|' + (shownToday() + 1)); }
  function vis(el) { if (!el) return false; var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function busyScreen() {
    var a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !(S.cur && S.cur.box.contains(a))) return true;
    var p = document.getElementById('waChatPanel'); if (p && p.style.display === 'flex') return true;
    var ids = ['w118ck', 'w238loop', 'w441way', 'w441help'];
    for (var i = 0; i < ids.length; i++) if (vis(document.getElementById(ids[i]))) return true;
    var dl = document.querySelectorAll('[role=dialog][aria-modal=true],dialog[open],.modal.open,.wa-modal.open');
    for (var j = 0; j < dl.length; j++) if (vis(dl[j]) && dl[j].id !== 'w446') return true;
    return false;
  }
  ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach(function (t) { addEventListener(t, function (e) { if (!(S.cur && S.cur.box.contains(e.target))) S.last = Date.now(); }, { passive: true, capture: true }); });
  addEventListener('scroll', function () { S.last = Date.now(); place(); }, { passive: true, capture: true });
  addEventListener('resize', function () { place(); }, { passive: true });

  /* ---------- the data ---------- */
  async function load(force) {
    if (S.busy || (!force && S.data && Date.now() - S.at < 6e5)) return S.data;
    if (typeof db === 'undefined' || !db || !db.rpc) return null;
    S.busy = true;
    try { var r = await db.rpc('wa446_nudges'); if (r && !r.error && r.data) { S.data = r.data; S.at = Date.now(); } } catch (e) {}
    S.busy = false; return S.data;
  }

  /* ---------- which card, where ---------- */
  function heading(match) {
    var hs = [].slice.call(document.querySelectorAll('h1,h2')).filter(function (h) { var r = h.getBoundingClientRect(); return vis(h) && r.top > 40 && r.top < innerHeight * 0.6 && !h.closest('#w446,#waChatPanel,#tabBar,nav,aside'); });
    if (match) { var m = hs.filter(function (h) { return h.innerText.toLowerCase().indexOf(match.toLowerCase()) >= 0; })[0]; if (m) return m; }
    return hs[0] || null;
  }
  function isFundraiser(me) {
    if (!me) return false; var d = String(me.department || '').toLowerCase(), f = String(me.name || '').split(' ')[0].toLowerCase();
    return me.role === 'admin' || /fundrais/.test(d) || (me.thanks_owner && f === String(me.thanks_owner).toLowerCase());
  }
  function pick() {
    var d = S.data; if (!d) return null;
    var h = location.hash || '', m, gifts = d.gifts || [], meals = d.meals || [];
    if (/^#volunteering/.test(h)) return null;
    if ((m = h.match(/^#crm\/c\/(\d+)/))) {
      var g = gifts.filter(function (x) { return String(x.contact_id) === m[1]; })[0];
      if (g && !snoozed('gift.' + g.id)) return { key: 'gift.' + g.id, kind: 'gift', gifts: [g], anchor: function () { return heading(g.first); } };
      return null;
    }
    var home = h === '' || h === '#' || /^#home\b/.test(h), prog = /^#programs\b/.test(h);
    if (home && gifts.length && isFundraiser(d.me) && !snoozed('gifts')) return { key: 'gifts', kind: 'gift', gifts: gifts, anchor: function () { return heading(); } };
    if ((home || prog) && meals.length && !snoozed('meals')) return { key: 'meals', kind: 'meals', meals: meals, anchor: function () { return heading(); } };
    return null;
  }

  /* ---------- the cards ---------- */
  function head(t) { return '<span class="ar"></span><header><span class="w">' + svg(22) + '</span><b>' + E(t) + '</b><button type="button" class="x" data-w446="close" aria-label="Close">&times;</button></header>'; }
  function foot() { return '<footer><button type="button" class="t" data-w446="later">Not now</button><button type="button" class="t" data-w446="off">Turn tips off</button></footer>'; }
  function mealsHtml(c) {
    var list = c.meals.slice(0, 4), more = c.meals.length - list.length;
    return head('Meals not counted') +
      '<p>' + (c.meals.length === 1 ? 'One serving has' : c.meals.length + ' servings have') + ' no meal count yet, so our meals total is short. Add what you know.</p>' +
      '<ul>' + list.map(function (s) {
        var where = (s.title ? s.title + ' · ' : '') + (s.city || '');
        return '<li data-ev="' + s.id + '"><span class="d"><b>' + E(day(s.date, true)) + '</b><small>' + E(where) +
          (s.status === 'planned' ? ' · <a href="' + E(s.link) + '">did it happen?</a>' : '') + '</small></span>' +
          '<input type="number" inputmode="numeric" min="0" max="2000" placeholder="Meals" aria-label="Meals served on ' + E(day(s.date)) + '">' +
          '<button type="button" class="b" data-w446="save">Save</button></li>';
      }).join('') + '</ul>' +
      (more > 0 ? '<p class="note">And ' + more + ' more. <a href="#programs">See them in Program Builder</a></p>' : '') + foot();
  }
  function giftHtml(c) {
    var g = c.gifts[c.i || 0], n = c.gifts.length;
    return head('A thank-you to send') +
      '<p><b>' + E(g.name) + '</b> gave <b>' + E(money(g.amount)) + '</b> on ' + E(day(g.on)) + (g.campaign ? ' (' + E(g.campaign) + ')' : '') +
      ' and hasn\'t had a personal thank-you yet' + (g.owner ? ' (' + E(g.owner) + ' has the task)' : '') + '.</p>' +
      '<div class="pane" data-pane="start"><div class="acts"><button type="button" class="b" data-w446="draft">Draft it</button>' +
      '<button type="button" class="b o" data-w446="thanked">I\'ve thanked them</button>' +
      (n > 1 ? '<button type="button" class="t" data-w446="next">Next (' + ((c.i || 0) + 1) + ' of ' + n + ')</button>' : '') + '</div>' +
      (!/^#crm\/c\//.test(location.hash) ? '<p class="note"><a href="' + E(g.link) + '">Open their page</a></p>' : '') + '</div>' +
      '<div class="pane" data-pane="draft" hidden><textarea aria-label="Your thank-you"></textarea><div class="acts">' +
      '<button type="button" class="b" data-w446="copy">Copy</button>' + (g.email ? '<button type="button" class="b o" data-w446="mail">Open in email</button>' : '') +
      '<button type="button" class="t" data-w446="thanked">Sent it</button></div><p class="note">Read it over and make it yours before it goes.</p></div>' +
      '<div class="pane" data-pane="how" hidden><p class="note">How did you thank ' + E(g.first) + '?</p><div class="how">' +
      [['call', 'Call'], ['email', 'Email'], ['note', 'Note'], ['in_person', 'In person']].map(function (x) { return '<button type="button" class="b o" data-w446="how" data-how="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      foot();
  }

  /* ---------- where it sits, and how it gets there ---------- */
  function spot(c) {
    var a = c.a; if (!a || !document.contains(a)) return null;
    var r; try { var rg = document.createRange(); rg.selectNodeContents(a); r = rg.getBoundingClientRect(); } catch (e) { r = null; }
    var hr = a.getBoundingClientRect(); if (!r || !r.width) r = hr;
    var right = r.right, mid = hr.top + hr.height / 2;
    if (a.parentElement) [].forEach.call(a.parentElement.children, function (el) {
      if (el === a || el.id === 'w446pin') return; var b = el.getBoundingClientRect();
      if (b.width && b.height && b.left >= r.left && b.top < mid && b.bottom > mid && b.left - right < 80) right = Math.max(right, b.right);
    });
    var x = Math.min(right + 12, innerWidth - 50), y = mid - 17;
    return { x: x, y: y, sx: scrollX, sy: scrollY, vis: hr.bottom > 0 && hr.top < innerHeight };
  }
  function place() {
    var c = S.cur; if (!c || phone()) return;
    var s = spot(c); if (!s) return;
    c.pin.style.left = (s.x + s.sx) + 'px'; c.pin.style.top = (s.y + s.sy) + 'px';
    var w = c.box.offsetWidth, hgt = c.box.offsetHeight, left = Math.max(12, Math.min(s.x + 17 - w + 30, innerWidth - w - 12));
    var below = s.y + 34 + 10 + hgt < innerHeight - 12 || s.y < hgt + 20;
    c.box.classList.toggle('up', !below);
    c.box.style.left = (left + s.sx) + 'px';
    c.box.style.top = ((below ? s.y + 34 + 10 : s.y - hgt - 10) + s.sy) + 'px';
    var ar = c.box.querySelector('.ar'); if (ar) ar.style.left = Math.max(12, Math.min(s.x + 11 - left, w - 24)) + 'px';
    c.box.style.transformOrigin = (s.x + 17 - left) + 'px ' + (below ? '0' : '100%');
  }
  function corner() {
    var b = document.getElementById('waChatBtn');
    if (b && vis(b)) { var r = b.getBoundingClientRect(); return { x: r.left + r.width / 2 - 17, y: r.top + r.height / 2 - 17 }; }
    return { x: innerWidth - 60, y: innerHeight - 70 };
  }
  function fly(from, to, back) {
    return new Promise(function (done) {
      if (still() || !Element.prototype.animate) return done();
      var f = document.createElement('span'); f.id = 'w446fly'; f.innerHTML = svg(28); document.body.appendChild(f);
      var cx = back ? from.x : to.x, cy = back ? to.y : from.y, ks = [];
      for (var i = 0; i <= 12; i++) {
        var t = i / 12, u = 1 - t, x = u * u * from.x + 2 * u * t * cx + t * t * to.x, y = u * u * from.y + 2 * u * t * cy + t * t * to.y;
        var sc = back ? 1 + 0.25 * t : 1.25 - 0.25 * t;
        ks.push({ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + sc + ')', opacity: back ? 1 - 0.6 * t * t : 0.6 + 0.4 * Math.min(1, t * 3) });
      }
      var an = f.animate(ks, { duration: back ? 320 : 460, easing: back ? 'cubic-bezier(.4,0,.6,1)' : 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' });
      an.onfinish = an.oncancel = function () { f.remove(); done(); };
    });
  }

  async function show(c) {
    var a = c.anchor(); if (!phone() && (!a || !vis(a))) return false;
    c.a = a; c.i = 0; S.cur = c; S.seen[c.key] = 1; countShow();
    var box = c.box = document.createElement('div'); box.id = 'w446'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Wayfinder');
    box.innerHTML = c.kind === 'meals' ? mealsHtml(c) : giftHtml(c);
    var pin = c.pin = document.createElement('span'); pin.id = 'w446pin'; pin.innerHTML = svg(28); pin.style.opacity = '0';
    document.body.appendChild(pin); document.body.appendChild(box); place();
    if (!phone()) { var s = spot(c); if (s) await fly(corner(), { x: s.x, y: s.y }); }
    if (S.cur !== c) return true;
    pin.style.opacity = '1'; place();
    requestAnimationFrame(function () { box.classList.add('in'); });
    return true;
  }
  async function hide(how) {
    var c = S.cur; if (!c) return; S.cur = null;
    c.box.classList.remove('in'); c.box.classList.add('out');
    var s = how === 'route' || phone() ? null : spot(c);
    setTimeout(function () { c.box.remove(); }, 160);
    if (s && s.vis) { c.pin.style.opacity = '0'; await fly({ x: s.x, y: s.y }, corner(), true); }
    c.pin.remove();
  }

  /* ---------- what the buttons do ---------- */
  async function act(btn) {
    var c = S.cur; if (!c) return; var k = btn.getAttribute('data-w446');
    if (k === 'close') return hide();
    if (k === 'later') { snooze(c.key); toast('Wayfinder will leave this for a week'); return hide(); }
    if (k === 'off') { ls('w441off', '1'); toast('Tips are off. Turn them on again from the Volunteers page.'); return hide(); }
    if (k === 'save') return saveMeals(c, btn);
    if (k === 'next') { c.i = ((c.i || 0) + 1) % c.gifts.length; c.box.innerHTML = giftHtml(c); place(); return; }
    var g = c.gifts && c.gifts[c.i || 0];
    if (k === 'draft') return draft(c, g, btn);
    if (k === 'copy') { var t = c.box.querySelector('textarea'); try { await navigator.clipboard.writeText(t.value); toast('Copied'); } catch (e) { t.select(); document.execCommand('copy'); toast('Copied'); } return; }
    if (k === 'mail') { var tx = c.box.querySelector('textarea').value; location.href = 'mailto:' + encodeURIComponent(g.email) + '?subject=' + encodeURIComponent('Thank you, ' + g.first) + '&body=' + encodeURIComponent(tx); return; }
    if (k === 'thanked') { pane(c, 'how'); return; }
    if (k === 'how') return thanked(c, g, btn.getAttribute('data-how'), btn);
  }
  function pane(c, name) { [].forEach.call(c.box.querySelectorAll('.pane'), function (p) { p.hidden = p.getAttribute('data-pane') !== name; }); place(); }
  async function saveMeals(c, btn) {
    var li = btn.closest('li'), id = +li.getAttribute('data-ev'), inp = li.querySelector('input'), n = parseInt(inp.value, 10);
    if (!(n >= 0 && n <= 2000)) { inp.focus(); toast('Type how many meals, from 0 to 2,000'); return; }
    btn.disabled = true; btn.textContent = '…';
    var r; try { r = await db.rpc('wa446_meals_record', { p_event: id, p_meals: n }); } catch (e) { r = { error: e }; }
    var d = r && r.data;
    if (r && r.error || !d) { btn.disabled = false; btn.textContent = 'Save'; toast('That did not save. Try again in a moment.'); return; }
    var say = d.ok ? (n + ' meals added') : d.reason === 'counted_in_hub' ? 'Already counted in the Hub' : d.reason === 'not_waiting' ? 'Already done' : 'You can\'t record this one';
    li.className = 'ok'; li.innerHTML = '<span class="d">' + li.querySelector('.d').innerHTML + '</span><span class="v">' + E(say) + '</span>';
    if (S.data && S.data.meals) S.data.meals = S.data.meals.filter(function (s) { return s.id !== id; });
    c.meals = c.meals.filter(function (s) { return s.id !== id; });
    var p = c.box.querySelector('p');
    if (d.ok && d.shown && p) p.innerHTML = 'Thank you. Our meals total is now <b>' + E(Number(d.shown).toLocaleString('en-CA')) + '</b>.';
    if (!c.box.querySelector('li:not(.ok)')) { setTimeout(function () { if (S.cur === c) hide(); }, 2600); }
    place();
  }
  function plain(s) {
    return String(s || '').replace(/```[\s\S]*?```/g, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/:wa-[a-z0-9-]+:/g, '').replace(/^\s*(subject|objet)\s*:.*$/im, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  async function draft(c, g, btn) {
    btn.disabled = true; btn.textContent = 'Drafting…';
    var me = (S.data && S.data.me) || {}, mf = String(me.name || '').split(' ')[0];
    var q = 'Write a short, warm, personal thank-you email from me (' + (me.name || 'a Welfare Avenue team member') + ') to ' + g.name + ', who gave ' + money(g.amount) +
      ' on ' + day(g.on) + (g.campaign ? ' to ' + g.campaign : '') + '. Greet them as ' + g.first + '. Say in one sentence what their gift helps us do for the people we serve' + (g.campaign ? ' (speak to what ' + g.campaign + ' does, not to something else)' : '') + ', ' +
      'using only our real numbers, and invite them to see it in person (a Sunday serving or our next event). 80 to 120 words, plain text, no subject line, no emojis, sign it ' + (mf || 'Welfare Avenue') +
      '. Reply with only the email.';
    var r; try { r = await db.functions.invoke('wayfinder', { body: { question: q, history: [], page: 'the CRM (#crm/c/' + g.contact_id + ')' } }); } catch (e) { r = { error: e }; }
    var a = r && r.data && !r.data.failed && r.data.answer;
    btn.disabled = false; btn.textContent = 'Draft it';
    if (!a) { toast('Wayfinder could not draft that just now. Try again in a minute.'); return; }
    pane(c, 'draft'); var t = c.box.querySelector('textarea'); t.value = plain(a); t.focus(); t.setSelectionRange(0, 0); t.scrollTop = 0; place();
  }
  async function thanked(c, g, how, btn) {
    [].forEach.call(c.box.querySelectorAll('[data-w446=how]'), function (b) { b.disabled = true; });
    var r; try { r = await db.rpc('wa446_gift_thanked', { p_donation: g.id, p_how: how }); } catch (e) { r = { error: e }; }
    var d = r && r.data;
    if (!d || r.error || (!d.ok && d.reason !== 'not_waiting')) { [].forEach.call(c.box.querySelectorAll('[data-w446=how]'), function (b) { b.disabled = false; }); toast('That did not save. Try again in a moment.'); return; }
    if (S.data && S.data.gifts) S.data.gifts = S.data.gifts.filter(function (x) { return x.id !== g.id; });
    c.gifts = c.gifts.filter(function (x) { return x.id !== g.id; });
    var hp = c.box.querySelector('[data-pane=how]');
    hp.innerHTML = '<p class="done">' + svg(18) + ' Logged on ' + E(g.first) + '\'s timeline. Thank you!</p>';
    try { if (window.w409 && typeof window.w409.hearts === 'function') window.w409.hearts(false, btn); } catch (e) {}
    setTimeout(function () { if (S.cur !== c) return; if (c.gifts.length) { c.i = 0; c.box.innerHTML = giftHtml(c); place(); } else hide(); }, 2200);
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#w446 [data-w446]'); if (b && !b.disabled) { e.preventDefault(); act(b); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.cur) hide();
    if (e.key === 'Enter' && S.cur && e.target.matches && e.target.matches('#w446 input[type=number]')) { var b = e.target.closest('li').querySelector('[data-w446=save]'); if (b) act(b); }
  });

  /* ---------- the loop: after a page opens, wait for a calm moment, then maybe help ---------- */
  var tick = null;
  function route() {
    if (S.cur) hide('route');
    clearInterval(tick); S.route = Date.now(); var tries = 0;
    tick = setInterval(async function () {
      tries++; if (tries > 60) return clearInterval(tick);
      if (!staff() || tipsOff() || S.cur) return;
      if (Date.now() - S.route < 3000 || Date.now() - S.last < 2500 || busyScreen()) return;
      if (shownToday() >= 3) return clearInterval(tick);
      await load(); var c = pick(); if (!c || S.seen[c.key]) return clearInterval(tick);
      clearInterval(tick);
      try { await show(c); } catch (e) { S.cur = null; }
    }, 700);
  }
  addEventListener('hashchange', route);
  var boot = setInterval(function () { if (document.getElementById('tabBar') && typeof db !== 'undefined') { clearInterval(boot); route(); } }, 500);
  window.w446 = { state: function () { return S; }, load: load, pick: pick, show: function (c) { return show(c || pick()); }, hide: hide, reset: function () { try { Object.keys(localStorage).forEach(function (k) { if (/^w446\./.test(k)) localStorage.removeItem(k); }); } catch (e) {} S.seen = {}; } };
})();
