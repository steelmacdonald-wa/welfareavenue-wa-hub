/* w414drive.js (wave414): the Goals page redesigned.
   CAND=build/<file>.html node test/w414drive.js   (SHOTS=<dir> also saves screenshots)
   Overview, This year and The plan; a goal on its own page; any live number on any goal; milestones and board checkpoints
   ticked the same way; the options menu; Edit and the set-up check; a member, a board viewer and a phone.
   Fixture: test/w414fixture.js. The strategy_* calls are caught in the page (as in w207drive). Nothing reaches the database. */
const { launch, fresh } = require('./boot');
const { build, numbers, MV } = require('./w414fixture');
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
function ok(c, m, x) { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m + (x === undefined ? '' : ' :: ' + JSON.stringify(x).slice(0, 300))); } }
const INIT = `(function(){
  window.__W207_TODAY = '2026-12-18';
  window.__w205calls = []; window.__w205rpc = {}; window.__w205ps = {};
  window.__w205rpc.strategy_measure_add = function (a) { var c = (window.__WA_RPCS.wa414_numbers.catalog || []).filter(function (x) { return x.key === a.p_key; })[0] || {}; return { id: 950, goal_id: a.p_goal, key: a.p_key, label: c.label, unit: c.unit, source: c.source, target_fy27: null, is_headline: false, sort: 9, archived_at: null }; };
  window.__w205rpc.strategy_measure_set = function (a) { var p = a.p_patch || {}, r = { id: a.p_id, goal_id: 101 }; if ('label' in p) r.label = p.label; if ('target' in p) r.target_fy27 = p.target == null ? null : Number(p.target); if (p.headline) r.is_headline = true; return r; };
  window.__w205rpc.strategy_measure_remove = function (a) { return { ok: true, headline: a.p_id === 950 ? 901 : null }; };
  function patch(c){
    var orig = c.rpc.bind(c);
    c.rpc = function (fn, args) {
      window.__w205calls.push({ fn: fn, args: JSON.parse(JSON.stringify(args || {})) });
      var h = window.__w205rpc[fn];
      if (h) { try { var r = h(args); return Promise.resolve(r && r.error ? r : { data: r, error: null }); } catch (e) { return Promise.resolve({ data: null, error: { message: String(e.message || e) } }); } }
      if (/^strategy_/.test(fn)) return Promise.resolve({ data: { ok: true }, error: null });
      return orig(fn, args);
    };
    c.channel = function (name, opts) {
      var ch = { name: name, opts: opts, handlers: [], subscribed: false };
      ch.on = function (type, filter, cb) { ch.handlers.push({ type: type, filter: filter, cb: cb }); return ch; };
      ch.subscribe = function (cb) { ch.subscribed = true; setTimeout(function(){ cb && cb('SUBSCRIBED'); }, 10); return ch; };
      ch.track = function () { return Promise.resolve('ok'); }; ch.untrack = function () { return Promise.resolve('ok'); };
      ch.presenceState = function () { return window.__w205ps; };
      ch.unsubscribe = function () { return Promise.resolve('ok'); };
      ch.fire = function (type, a, b) { ch.handlers.forEach(function (h) { if (h.type !== type) return; if (type === 'postgres_changes' && h.filter.table !== a) return; h.cb(b || {}); }); };
      window.__w205ch = ch; return ch;
    };
    c.removeChannel = function (ch) { ch.removed = true; return Promise.resolve('ok'); };
    return c;
  }
  var sb;
  Object.defineProperty(window, 'supabase', { configurable: true, get: function () { return sb; }, set: function (v) {
    sb = v; var cc = v && v.createClient; if (!cc || cc.__w414) return;
    v.createClient = function () { return patch(cc.apply(this, arguments)); }; v.createClient.__w414 = true;
  } });
})();`;
const NOW = '2026-12-18T10:00:00-05:00';
const boot = (b, who, width, hash, o) => fresh(b, Object.assign({ who, width: width || 1366, height: (width || 1366) < 700 ? 844 : 900, hash: hash || '#orggoals', fixture: build(), init: INIT, wait: 4400, now: NOW,
  rpcs: { wa_org_editor: who === 'admin', wa353_measures: MV(), wa414_numbers: numbers() } }, o || {}));
const calls = (f, fn) => f.ev(n => window.__w205calls.filter(c => !n || c.fn === n), fn);
const shot = async (f, name, opt) => { if (SHOTS) await f.page.screenshot(Object.assign({ path: SHOTS + '/' + name + '.png' }, opt || {})); };
const wait = (f, ms) => f.page.waitForTimeout(ms);
const vis = (f, sel) => f.ev(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
const txt = (f, sel) => f.ev(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);

(async () => {
  const b = await launch();
  /* ================= admin, a computer ================= */
  let f = await boot(b, 'admin');
  ok(!f.errs.length, 'admin: the page opens with no errors', f.errs);
  let r = await f.ev(() => ({
    tabs: Array.from(document.querySelectorAll('#w205 [data-w414tab]')).map(x => x.textContent.trim() + (x.getAttribute('aria-selected') === 'true' || x.getAttribute('aria-current') ? '*' : '')),
    rows: Array.from(document.querySelectorAll('#w205 .w414row')).map(x => x.querySelector('h3,.t,b') ? x.textContent.replace(/\s+/g, ' ').trim() : ''),
    ids: Array.from(document.querySelectorAll('#w205 .w414row')).map(x => x.getAttribute('data-w205jump')),
    scope: (document.querySelector('#w205 .w414top') || {}).textContent || '',
    alerts: !!document.querySelector('#w205 [data-w414alerts]'), cards: document.querySelectorAll('#w205 [data-w205goal]').length,
    h: document.documentElement.scrollHeight }));
  ok(r.tabs.length === 3 && /Overview/.test(r.tabs[0]) && /This year/.test(r.tabs[1]) && /The plan/.test(r.tabs[2]), 'overview: three views, Overview first', r.tabs);
  ok(r.ids.join() === '101,102,103,104,105', 'overview: the five goals as rows, in order', r.ids);
  ok(/259/.test(r.rows[0]) && /3,000/.test(r.rows[0]) && /Shima/.test(r.rows[0]), 'overview: goal 1 shows its owners and 259 of 3,000 meals', r.rows[0]);
  ok(/\$500/.test(r.rows[3]) && /25,000/.test(r.rows[3]), 'overview: goal 4 shows $500 of $25,000', r.rows[3]);
  ok(/FY27/.test(r.scope) && /Q1/.test(r.scope) && /13 days left/.test(r.scope), 'overview: the fiscal year, the quarter and the days left are named', r.scope.replace(/\s+/g, ' '));
  ok(r.alerts && r.cards === 0, 'overview: Next up is there and no goal card is open');
  ok(r.h < 2600, 'overview: the page is short (' + r.h + 'px)');
  await shot(f, 'w414-overview');
  /* the tabs */
  await f.page.click('#w205 [data-w414tab="year"]'); await wait(f, 700);
  r = await f.ev(() => ({ hash: location.hash, year: !!document.querySelector('#w205 [data-w207year]'), grid: document.querySelectorAll('#w205 .w207grid tbody tr').length }));
  ok(r.hash === '#orggoals/year' && r.year && r.grid === 5, 'This year: its own address, the five targets and their checkpoints', r);
  await f.page.click('#w205 [data-w414tab="plan"]'); await wait(f, 700);
  r = await f.ev(() => ({ hash: location.hash, arch: document.querySelectorAll('#w205 .w414arch > *').length, glance: !!document.querySelector('#w205 [data-w205glance]'),
    text: document.querySelector('#w205').textContent, appr: !!document.querySelector('#w205 [data-w205approve]'), lib: document.querySelectorAll('#w205 .w205doc').length }));
  ok(r.hash === '#orggoals/plan' && r.arch === 5, 'The plan: its own address and How the pieces fit in five parts', { hash: r.hash, arch: r.arch });
  ok(r.glance && /Welfare Avenue is a youth-powered/.test(r.text) && /Draft for board approval/.test(r.text) && r.appr, 'The plan: the mission, the draft mark, Mark approved and the goals at a glance');
  ok(/roadmap/i.test(r.text) && /charitable activities/i.test(r.text) && r.lib > 0, 'The plan: the roadmap, the 8 charitable activities and the library are still here (' + r.lib + ' documents)');
  await shot(f, 'w414-plan', { fullPage: true });
  /* a goal on its own page */
  await f.page.click('#w205 [data-w414tab="overview"]'); await wait(f, 600);
  await f.page.click('#w205 .w414row[data-w205jump="101"]'); await wait(f, 900);
  r = await f.ev(() => ({ hash: location.hash, cards: document.querySelectorAll('#w205 [data-w205goal]').length, title: document.title,
    big: (document.querySelector('#w205 .w414band .w414hn .num b') || {}).textContent, band: (document.querySelector('#w205 .w414band') || {}).textContent.replace(/\s+/g, ' '),
    tiles: Array.from(document.querySelectorAll('#w205 .w353meas .w353m')).map(x => x.textContent.replace(/\s+/g, ' ').trim()),
    eds: document.querySelectorAll('#w205 [data-w205goal] .w205ed').length, secs: Array.from(document.querySelectorAll('#w205 [data-w414sec]')).map(x => x.getAttribute('data-w414sec')),
    sw: document.querySelectorAll('#w205 .w414sw button').length, ticks: document.querySelectorAll('#w205 [data-w414ck]').length, qs: document.querySelectorAll('#w205 .w353q').length,
    paper: (document.querySelector('#w205 [data-w414paper]') || {}).open, h: document.documentElement.scrollHeight }));
  ok(r.hash === '#orggoals/goal/101' && r.cards === 1 && /^Goal 1: /.test(r.title), 'a goal: its own address, one card, the tab title names it', { hash: r.hash, title: r.title });
  ok(r.big === '259' && /9% of 3,000 for FY27/.test(r.band) && !!(await f.ev(() => document.querySelector('#w205 .w414band .w353bar[role=progressbar]'))), 'a goal: the band leads with 259 and its bar toward the FY27 target', r.band);
  ok(/FY27 milestones/.test(r.band) && /project/.test(r.band) && /key event/.test(r.band), 'a goal: the band says what stands behind the number', r.band);
  ok(r.tiles.length === 1 && /Servings held this year\s*10\s*servings/.test(r.tiles[0]), 'a goal: the other live number is a tile', r.tiles);
  ok(r.secs.join() === 'top,numbers,milestones,work,paper' && r.sw === 5, 'a goal: numbers, milestones, the work, the goal on paper; and the five-goal switcher', r.secs);
  ok(r.eds > 8 && r.ticks > 4 && r.qs === 4, 'a goal: the fields stay editable (' + r.eds + '), every milestone and checkpoint has a tick (' + r.ticks + '), four quarters');
  ok(r.paper === false && r.h < 4200, 'a goal: the goal on paper starts closed; the page is ' + r.h + 'px');
  ok(!(await vis(f, '#w205 [data-w205addowner]')) && !(await vis(f, '#w205 .w414setup')), 'a goal: the add and remove controls stay out of the way until Edit');
  await shot(f, 'w414-goal', { fullPage: true });
  /* Edit and the set-up check */
  await f.page.click('#w205 [data-w414edit="101"]'); await wait(f, 300);
  r = await f.ev(() => ({ add: (document.querySelector('#w205 [data-w205addowner]') || {}).offsetParent !== null, setup: (document.querySelector('#w205 .w414setup b') || {}).textContent,
    todo: Array.from(document.querySelectorAll('#w205 .w414setup button.todo')).map(x => x.textContent.trim()), paper: document.querySelector('#w205 [data-w414paper]').open, btn: document.querySelector('#w205 [data-w414edit]').textContent.trim() }));
  ok(r.add && /Set-up check: \d of 7/.test(r.setup || '') && r.paper && r.btn === 'Done', 'Edit: the controls show, the set-up check counts 7 things, the goal on paper opens', r);
  await f.page.click('#w205 [data-w414edit="101"]'); await wait(f, 200);
  ok(!(await vis(f, '#w205 .w414setup')), 'Edit: Done puts them away again');
  /* any live number on the goal */
  await f.page.click('#w205 [data-w414numadd="101"]'); await wait(f, 600);
  r = await f.ev(() => ({ grp: Array.from(document.querySelectorAll('#w205drawer .w205grp')).map(x => x.textContent), n: document.querySelectorAll('#w205drawer .w414n').length,
    on: Array.from(document.querySelectorAll('#w205drawer .w414n.on b')).map(x => x.textContent), off: (Array.from(document.querySelectorAll('#w205drawer .w414n')).filter(x => /opened an email/.test(x.textContent))[0] || {}).textContent,
    icon: (() => { const s = document.querySelector('#w205drawer .w205search svg'); return s ? s.getBoundingClientRect().width : -1; })() }));
  ok(r.n === 6 && r.grp.join('|') === 'Meals and servings|Fundraising|Community and reach', 'Add a live number: every number the Hub counts, by where it comes from', r.grp);
  ok(r.on.join('|') === 'Meals served this year|Servings held this year' && /Not tracked/.test(r.off || ''), 'Add a live number: the ones already on the goal are marked; one the Hub cannot count yet says so', r);
  ok(r.icon > 0 && r.icon <= 20, 'the drawer: its icons are icon-sized (' + r.icon + 'px)');
  await f.page.fill('#w205drawer [data-w414nq]', 'donor'); await wait(f, 400);
  r = await f.ev(() => Array.from(document.querySelectorAll('#w205drawer .w414n b')).map(x => x.textContent));
  ok(r.join() === 'Donors this year', 'Add a live number: typing finds it', r);
  await shot(f, 'w414-add-number');
  await f.page.click('#w205drawer [data-w414nadd="donors_fy"]'); await wait(f, 500);
  let c = await calls(f, 'strategy_measure_add');
  r = await f.ev(() => ({ tiles: Array.from(document.querySelectorAll('#w205 .w353meas .w353m')).map(x => x.textContent.replace(/\s+/g, ' ').trim()), on: !!document.querySelector('#w205drawer .w414n.on[data-w414nadd="donors_fy"]') }));
  ok(c.length === 1 && c[0].args.p_goal === 101 && c[0].args.p_key === 'donors_fy', 'Add a live number: one click asks the Hub to put it on the goal', c);
  ok(r.tiles.length === 2 && /Donors this year\s*4\s*donors/.test(r.tiles[1]) && r.on, 'Add a live number: the tile is on the goal at once with its count, and the list marks it', r.tiles);
  await f.page.click('#w205drawer [data-w205close]'); await wait(f, 400);
  /* a number's own sheet: how it is counted, its name, its target, the headline */
  await f.page.click('#w205 .w353m[data-w414num="950"]'); await wait(f, 600);
  r = await txt(f, '#w205drawer');
  ok(/Counted from\s*The CRM/.test(r) && /People with at least one gift/.test(r) && /Since Oct 1/.test(r), 'a number: its sheet says the period, where it is counted from and how', r);
  await f.page.fill('#w205drawer [data-w414ntarget="950"]', '50'); await f.page.press('#w205drawer [data-w414ntarget="950"]', 'Enter'); await wait(f, 500);
  c = await calls(f, 'strategy_measure_set');
  r = await f.ev(() => (document.querySelector('#w205 .w353m[data-w414num="950"]') || {}).textContent.replace(/\s+/g, ' '));
  ok(c.length === 1 && c[0].args.p_id === 950 && String(c[0].args.p_patch.target) === '50' && /8% of 50 for FY27/.test(r), 'a number: a target typed and Enter saves it; the tile gets its bar', { c, r });
  await f.page.fill('#w205drawer [data-w414ntarget="950"]', 'lots'); await f.page.press('#w205drawer [data-w414ntarget="950"]', 'Enter'); await wait(f, 300);
  ok((await calls(f, 'strategy_measure_set')).length === 1, 'a number: a target that is not a number is not sent');
  await f.page.click('#w205drawer [data-w414nhead="950"]'); await wait(f, 500);
  c = await calls(f, 'strategy_measure_set');
  r = await f.ev(() => ({ band: document.querySelector('#w205 .w414band .w414hn').textContent.replace(/\s+/g, ' '), tiles: Array.from(document.querySelectorAll('#w205 .w353meas .w353m .lab')).map(x => x.textContent) }));
  ok(c.length === 2 && c[1].args.p_patch.headline === true && /Donors this year\s*4/.test(r.band) && r.tiles.indexOf('Meals served this year') >= 0, 'a number: Make it the headline moves it into the band; the old headline becomes a tile', r);
  await f.page.click('#w205drawer [data-w414nrm="950"]'); await wait(f, 600);
  c = await calls(f, 'strategy_measure_remove');
  r = await f.ev(() => ({ band: document.querySelector('#w205 .w414band .w414hn').textContent.replace(/\s+/g, ' '), n: document.querySelectorAll('#w205 .w353meas .w353m').length, drawer: document.getElementById('w205drawer').classList.contains('open') }));
  ok(c.length === 1 && c[0].args.p_id === 950 && /Meals served this year\s*259/.test(r.band) && r.n === 1 && !r.drawer, 'a number: Take it off this goal removes it and the headline goes back', r);
  /* a milestone ticked */
  const ms = await f.ev(() => { const el = document.querySelector('#w205 [data-w414ck^="milestone:"]'); return el ? el.getAttribute('data-w414ck').split(':')[1] : null; });
  const before = (await calls(f, 'strategy_save')).length;
  await f.page.click('#w205 [data-w414ck="milestone:' + ms + '"]'); await wait(f, 1800);
  c = (await calls(f, 'strategy_save')).slice(before);
  r = await f.ev(id => ({ row: document.querySelector('#w205 [data-w205ms="' + id + '"]').className, pressed: document.querySelector('#w205 [data-w414ck="milestone:' + id + '"]').getAttribute('aria-pressed'),
    band: document.querySelector('#w205 .w414hs').textContent.replace(/\s+/g, ' ') }), ms);
  ok(c.length === 1 && c[0].args.p_field === 'status' && c[0].args.p_value === 'done' && String(c[0].args.p_id) === String(ms), 'a milestone: one click on its circle saves Done', c.map(x => x.args));
  ok(/\bdone\b/.test(r.row) && r.pressed === 'true', 'a milestone: the row settles as done and the tick says so', r);
  await shot(f, 'w414-ticked');
  await f.page.click('#w205 [data-w414ck="milestone:' + ms + '"]'); await wait(f, 1500);
  c = (await calls(f, 'strategy_save')).slice(before);
  ok(c.length === 2 && c[1].args.p_value !== 'done', 'a milestone: a second click undoes it (back to ' + (c[1] ? c[1].args.p_value : '?') + ')');
  /* the options menu */
  await f.page.click('#w205 [data-w414msmenu="' + ms + '"]'); await wait(f, 300);
  r = await f.ev(() => { const p = document.getElementById('w414pop'); return p ? { open: p.classList.contains('open'), items: Array.from(p.querySelectorAll('button')).map(x => x.textContent.trim()), role: p.getAttribute('role') } : null; });
  ok(r && r.open && r.items.indexOf('At risk') >= 0 && r.items.indexOf('Q3') >= 0 && r.items.indexOf('Follow a live number') >= 0 && r.items.indexOf('Remove the milestone') >= 0, 'the menu: status, the quarter, follow a number and remove, one click away', r);
  await f.page.keyboard.press('Escape'); await wait(f, 250);
  ok(!(await f.ev(() => { const p = document.getElementById('w414pop'); return !!p && p.classList.contains('open'); })), 'the menu: Escape closes it');
  await f.page.click('#w205 [data-w414msmenu="' + ms + '"]'); await wait(f, 250);
  await f.page.click('#w414pop [data-w414q="' + ms + ':3"]'); await wait(f, 500);
  c = await calls(f, 'strategy_milestone_meta');
  r = await f.ev(id => { const row = document.querySelector('#w205 [data-w205ms="' + id + '"]'), q = row && row.closest('.w353q'); return q ? q.querySelector('.qh').textContent.replace(/\s+/g, ' ') : null; }, ms);
  ok(c.length === 1 && c[0].args.p_quarter === 3 && /Q3/.test(r || ''), 'the menu: Q3 moves the milestone into the third quarter', { c, r });
  await f.page.click('#w205 [data-w414msmenu="' + ms + '"]'); await wait(f, 250);
  await f.page.click('#w414pop [data-w414follow="' + ms + '"]'); await wait(f, 500);
  await f.page.selectOption('#w205drawer [data-w414mskey]', 'meals_fy'); await wait(f, 300);
  await f.page.fill('#w205drawer [data-w414mstarget]', '3,000'); await f.page.click('#w205drawer [data-w414mssave="' + ms + '"]'); await wait(f, 600);
  c = await calls(f, 'strategy_milestone_meta');
  r = await f.ev(id => document.querySelector('#w205 [data-w205ms="' + id + '"]').textContent.replace(/\s+/g, ' '), ms);
  ok(c.length === 2 && c[1].args.p_measure_key === 'meals_fy' && c[1].args.p_target === 3000 && c[1].args.p_quarter === 3 && /259 of 3,000/.test(r), 'the menu: Follow a live number ties the milestone to the count (259 of 3,000)', { a: c[1] && c[1].args, r });
  /* a board checkpoint is ticked the same way */
  const cp = await f.ev(() => { const el = document.querySelector('#w205 [data-w414ck^="checkpoint:"]'); return el ? el.getAttribute('data-w414ck').split(':')[1] : null; });
  const b2 = (await calls(f, 'strategy_save')).length;
  await f.page.click('#w205 [data-w414ck="checkpoint:' + cp + '"]'); await wait(f, 1800);
  c = (await calls(f, 'strategy_save')).slice(b2);
  ok(c.length === 1 && c[0].args.p_entity === 'checkpoint' && c[0].args.p_value === 'done', 'a board checkpoint: the same circle saves Done', c.map(x => x.args));
  /* typing still saves; comments, history and Link a project still open */
  await f.ev(() => { const e = document.querySelector('#w205 [data-w205k="goal:101:title"]'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }); await f.page.keyboard.type(' X'); await wait(f, 2600);
  c = (await calls(f, 'strategy_save')).filter(x => x.args.p_field === 'title');
  ok(c.length === 1 && / X$/.test(c[0].args.p_value) && c[0].args.p_old != null, 'typing in the title still saves by itself, with the old words sent for the conflict check');
  await f.page.click('#w205 [data-w205cmtsft="101"]'); await wait(f, 500);
  ok(/Comments/i.test(await txt(f, '#w205drawer .dh')), 'Comments opens from the foot of the goal'); await f.page.click('#w205drawer [data-w205close]'); await wait(f, 300);
  await f.page.click('#w205 [data-w205hist="101"]'); await wait(f, 500);
  ok(/History/i.test(await txt(f, '#w205drawer .dh')), 'History opens from the foot of the goal'); await f.page.click('#w205drawer [data-w205close]'); await wait(f, 300);
  await f.page.click('#w205 .w414sub [data-w205link="101"]'); await wait(f, 500);
  ok(/Link a project/i.test(await txt(f, '#w205drawer .dh')) && await vis(f, '#w205drawer [data-w205linkq]'), 'Link a project opens with its search'); await f.page.click('#w205drawer [data-w205close]'); await wait(f, 300);
  /* the way back, and the switcher */
  await f.page.click('#w205 .w414sw [data-w205jump="104"]'); await wait(f, 1700);
  r = await f.ev(() => ({ hash: location.hash, big: document.querySelector('#w205 .w414band .w414hn .num b').textContent }));
  ok(r.hash === '#orggoals/goal/104' && r.big === '$500', 'the switcher goes straight to goal 4 ($500 raised)', r);
  await f.page.click('#w205 .w414back [data-w205go="#orggoals"]'); await wait(f, 800);
  ok((await f.ev(() => location.hash + '|' + document.querySelectorAll('#w205 .w414row').length)) === '#orggoals|5', 'All goals goes back to the five rows');
  /* a goal with no live number yet */
  await f.page.click('#w205 .w414row[data-w205jump="102"]'); await wait(f, 800);
  r = await f.ev(() => ({ none: document.querySelector('#w205 .w414band .w414hn').textContent.replace(/\s+/g, ' '), add: !!document.querySelector('#w205 .w414band [data-w414numadd="102"]') }));
  ok(/None yet/.test(r.none) && r.add, 'a goal with no number: the band says so and offers Add a live number', r);
  ok(!f.errs.length, 'admin: still no errors at the end', f.errs);
  await f.close();

  /* ================= the catalogue is not there (the page is released before its database) ================= */
  f = await boot(b, 'admin', 1366, '#orggoals/goal/101', { rpcs: { wa_org_editor: true, wa353_measures: MV() } });
  r = await f.ev(() => ({ big: (document.querySelector('#w205 .w414band .w414hn .num b') || {}).textContent, tiles: document.querySelectorAll('#w205 .w353meas .w353m').length }));
  ok(r.big === '259' && r.tiles === 1 && !f.errs.length, 'without the catalogue: the numbers on the goals still count from the older call', r);
  await f.page.click('#w205 [data-w414numadd="101"]'); await wait(f, 500);
  ok(/did not load/.test(await txt(f, '#w205drawer')), 'without the catalogue: Add a live number says the list did not load');
  await f.close();

  /* ================= a member who owns nothing ================= */
  f = await boot(b, 'member', 1366, '#orggoals/goal/101');
  r = await f.ev(() => ({ edit: !!document.querySelector('#w205 [data-w414edit]'), add: !!document.querySelector('#w205 [data-w414numadd]'), dots: document.querySelectorAll('#w205 .w414dots').length,
    ck: Array.from(document.querySelectorAll('#w205 [data-w414ck]')).filter(x => !x.disabled).length, big: (document.querySelector('#w205 .w414band .w414hn .num b') || {}).textContent, foot: (document.querySelector('#w205 .w414foot') || {}).textContent || '' }));
  ok(!r.edit && !r.add && r.dots === 0 && r.ck === 0 && r.big === '259', 'a member: reads everything, with no Edit, no Add a live number, no menus and no tick to press', r);
  await f.page.click('#w205 .w414band .w414hn'); await wait(f, 500);
  r = await f.ev(() => ({ inputs: document.querySelectorAll('#w205drawer input').length, t: document.getElementById('w205drawer').textContent }));
  ok(r.inputs === 0 && /Counted from/.test(r.t) && /owners choose/.test(r.t), 'a member: opens a number to see how it is counted, and cannot change it');
  ok(!f.errs.length, 'a member: no errors', f.errs);
  await f.close();

  /* ================= a board viewer ================= */
  f = await boot(b, 'board', 1366, '#orggoals');
  r = await f.ev(() => ({ rows: document.querySelectorAll('#w205 .w414row').length, tabs: document.querySelectorAll('#w205 [data-w414tab]').length }));
  ok(r.rows === 5 && r.tabs === 3 && !f.errs.length, 'a board viewer: the Overview opens', Object.assign(r, { errs: f.errs }));
  await f.page.click('#w205 .w414row[data-w205jump="101"]'); await wait(f, 900);
  r = await f.ev(() => ({ big: (document.querySelector('#w205 .w414band .w414hn .num b') || {}).textContent, edit: !!document.querySelector('#w205 [data-w414edit]'), ck: Array.from(document.querySelectorAll('#w205 [data-w414ck]')).filter(x => !x.disabled).length,
    tasks: /open task/.test((document.querySelector('#w205 .w414band') || {}).textContent) }));
  ok(r.big === '259' && !r.edit && r.ck === 0 && !r.tasks && !f.errs.length, 'a board viewer: reads a goal, changes nothing, and sees no task counts', Object.assign(r, { errs: f.errs }));
  await f.close();

  /* ================= a phone ================= */
  f = await boot(b, 'admin', 390, '#orggoals');
  r = await f.ev(() => ({ rows: document.querySelectorAll('#w205 .w414row').length, wide: document.documentElement.scrollWidth - window.innerWidth }));
  ok(r.rows === 5 && r.wide <= 1, 'a phone: the Overview fits the screen, nothing scrolls sideways', r);
  await shot(f, 'w414-phone-overview');
  await f.page.click('#w205 .w414row[data-w205jump="101"]'); await wait(f, 900);
  r = await f.ev(() => ({ wide: document.documentElement.scrollWidth - window.innerWidth, cols: getComputedStyle(document.querySelector('#w205 .w353qs')).gridTemplateColumns.split(' ').length,
    tap: Array.from(document.querySelectorAll('#w205 [data-w414ck], #w205 .w414dots')).map(x => { const q = x.getBoundingClientRect(); return Math.min(q.width, q.height); }).filter(x => x > 0).reduce((a, x) => Math.min(a, x), 99) }));
  ok(r.wide <= 1 && r.cols === 1, 'a phone: a goal fits the screen, the quarters stack', r);
  ok(r.tap >= 32, 'a phone: the tick and the menu are big enough to tap (' + r.tap + 'px)');
  await shot(f, 'w414-phone-goal', { fullPage: true });
  ok(!f.errs.length, 'a phone: no errors', f.errs);
  await f.close();
  /* the narrowest phone */
  f = await boot(b, 'admin', 320, '#orggoals/goal/101');
  r = await f.ev(() => ({ wide: document.documentElement.scrollWidth - window.innerWidth, big: (document.querySelector('#w205 .w414band .w414hn .num b') || {}).textContent }));
  ok(r.wide <= 1 && r.big === '259' && !f.errs.length, 'a 320px phone: a goal still fits, nothing scrolls sideways', r);
  await shot(f, 'w414-phone-320');
  await f.close();

  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
