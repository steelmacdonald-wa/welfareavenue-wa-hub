/* w366drive.js: the fundraising event page (wave366). node test/w366drive.js [outdir for screenshots]
   The events as cards behind three filters, an event's own page with its tabs, the links (tick a campaign, link a
   form), a form's answers at a glance, Ask the Hub's questions, what a board viewer sees, and a phone. */
const path = require('path'); const fs = require('fs');
const { launch, fresh } = require('./boot');
/* set WA_CHROME when the Chromium is not where boot.js expects it */
const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const out = [];
function ok(name, cond, extra) { if (cond) { pass++; out.push('PASS ' + name); } else { fail++; out.push('FAIL ' + name + (extra ? ' :: ' + String(extra).slice(0, 400) : '')); } }
const EVENT = { staff: true, crm: true,
  money: { raised: 785.61, gifts: 3, donors: 3, last_at: '2026-09-20T02:33:22+00:00', by_method: [{ how: 'online', n: 2, total: 760.61 }, { how: 'etransfer', n: 1, total: 25 }],
    latest: [{ at: '2026-09-20T02:33:22+00:00', how: 'online', kind: 'donation', amount: 10.61 }, { at: '2026-09-12T17:43:10+00:00', how: 'etransfer', kind: 'donation', amount: 25 }, { at: '2026-08-10T15:40:10+00:00', how: 'online', kind: 'donation', amount: 750 }] },
  in_kind: { items_in: 616, items_all: 775 },
  campaigns: [{ id: 7, name: 'Gift Basket Drive 2026', type: 'drive', year: 2026, status: 'active', donate_key: 'gift-basket-drive', on: true, other_event: null, raised: 785.61, gifts: 3 },
    { id: 12, name: 'One Bag Challenge 2026', type: 'challenge', year: 2026, status: 'planned', donate_key: null, on: false, other_event: null, raised: 0, gifts: 0 },
    { id: 3, name: 'Football Fundraiser 2026', type: 'fundraising_event', year: 2026, status: 'active', donate_key: null, on: false, other_event: 'Flag Football 2026', raised: 2400, gifts: 20 },
    { id: 2, name: 'Football Fundraiser 2025', type: 'fundraising_event', year: 2025, status: 'done', donate_key: null, on: false, other_event: null, raised: 2133.08, gifts: 15 }],
  forms: { linked: [{ id: 14, slug: 'gift-drive-volunteer', title: 'Volunteer with the drive', lang: 'en', status: 'published', purpose: 'volunteers', n: 41, week: 8 }, { id: 12, slug: 'gift-drive-give', title: 'Donate gifts and essentials', lang: 'en', status: 'published', purpose: 'gifts', n: 6, week: 1 }],
    other: [{ id: 143, title: 'Flag Football 2027: the early list', lang: 'en', status: 'published' }] },
  volunteers: { roles: [{ name: 'Gift wrapping', spots: null }, { name: 'Delivering gifts', spots: 12 }], shifts: [], applied: 45, by_status: { received: 43, contacted: 1, welcomed: 1 }, other_shifts: [{ id: 306, kind: 'event', title: 'Wrapping night', event_date: '2026-12-12' }] },
  links: { linked: [{ id: 2, slug: 'gift-drive', title: 'Gift Basket Drive', status: 'live', views: 212, visitors: 150, clicks: 64, sources: [{ src: 'instagram', n: 120 }, { src: 'direct', n: 92 }] }], other: [{ id: 1, slug: 'main', title: 'Welfare Avenue', status: 'live' }] } };
const RPCS = { wa_org_editor: true, wa366_list: { 4: { raised: 785.61, gifts: 3, forms: 8, applied: 45, shifts: 0 }, 1: { raised: 2400, gifts: 20, forms: 0, applied: 0, shifts: 0 } }, wa366_event: EVENT,
  wa366_form_peek: [{ at: '2026-09-22T19:55:30+00:00', name: 'Sample Person', picked: 'Wrapping gifts at our December event' }], wa366_link: { ok: true } };
RPCS.wa367_event_emails = { forms: [{ key: 'gift_drive_received', name: 'Gift Basket Drive: we received your form', subject: 'We have received your sign-up', lang: 'en', sent: 47, delivered: 47, opened: 31, clicked: 10, failed: 4, last_at: '2026-09-22T19:55:33+00:00', week: 10 }], campaigns: [], other: [{ id: 5, name: 'Drive kickoff email', status: 'sent', sent_at: '2026-09-10T15:00:00+00:00' }] };
const BOARD = Object.assign({}, RPCS, { wa366_event: { staff: false, money: EVENT.money, in_kind: EVENT.in_kind } });
(async () => {
  const browser = await launch();
  const shot = async (f, name) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await f.page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true }); } };
  /* ---- admin, a computer ---- */
  let f = await fresh(browser, { who: 'admin', width: 1366, hash: '#fundevents', rpcs: RPCS });
  await f.page.waitForTimeout(600);
  let s = await f.ev(() => ({ w: !!window.w366, cards: document.querySelectorAll('#w124fund .w366card').length, filters: document.querySelectorAll('#w124fund [data-w366f]').length, goals: !!document.querySelector('#w124fund .w124goals'), strip: !!document.querySelector('#w124fund .w124sw'),
    add: !!document.querySelector('#w124fund [data-w124fadd]'), old: document.querySelectorAll('#w124fund .w124season').length, drive: (Array.from(document.querySelectorAll('#w124fund .w366card')).filter(c => /Gift Basket/.test(c.textContent))[0] || {}).textContent || '' }));
  ok('the list: cards behind three filters, the goals and the year at a glance kept, no season sections', s.w && s.cards > 0 && s.filters === 3 && s.goals && s.strip && s.add && s.old === 0, JSON.stringify(s));
  ok('a card shows the gifts on record, the forms and the volunteers', /\$785\.61 raised/.test(s.drive) && /8 forms/.test(s.drive) && /45 volunteers signed up/.test(s.drive), s.drive);
  await shot(f, '1-list');
  await f.page.click('#w124fund [data-w366f="past"]'); await f.page.waitForTimeout(300);
  s = await f.ev(() => ({ on: document.querySelector('#w124fund [data-w366f="past"]').getAttribute('aria-pressed'), t: Array.from(document.querySelectorAll('#w124fund .w366card h4')).map(x => x.textContent) }));
  ok('Done lists the finished events', s.on === 'true' && s.t.some(x => /2025/.test(x)), JSON.stringify(s));
  await f.page.click('#w124fund [data-w366f="up"]'); await f.page.waitForTimeout(300);
  await f.page.evaluate(() => { const c = Array.from(document.querySelectorAll('#w124fund .w366card')).filter(c => /Gift Basket/.test(c.textContent))[0]; c.querySelector('h4').click(); });
  await f.page.waitForTimeout(1200);
  s = await f.ev(() => ({ hash: location.hash, h2: (document.querySelector('#w124fund .w366top h2') || {}).textContent, stats: Array.from(document.querySelectorAll('#w124fund .w366st')).map(x => x.textContent), tabs: Array.from(document.querySelectorAll('#w124fund .w366tab')).map(x => x.textContent),
    att: Array.from(document.querySelectorAll('#w124fund [data-w366do]')).map(x => x.textContent), sheet: !!(document.getElementById('w124sheet') && document.getElementById('w124sheet').classList.contains('on')), ask: document.querySelectorAll('#w124fund [data-w366ask]').length }));
  ok('a card opens the event page at #fundevents/<id>, not the sheet', s.hash === '#fundevents/4' && /Gift Basket Drive 2026/.test(s.h2 || '') && !s.sheet, JSON.stringify(s));
  ok('the numbers on top: raised from the gifts, items, volunteers, tasks', s.stats.length === 4 && /\$785\.61/.test(s.stats[0]) && /616/.test(s.stats[1]) && /45/.test(s.stats[2]), JSON.stringify(s.stats));
  ok('seven tabs for staff with the CRM', s.tabs.join('|') === 'Overview|Money|Forms|Volunteers|Links|Emails|Tasks', s.tabs.join('|'));
  ok('Needs attention names the volunteers waiting, the missing shifts and the lead', s.att.some(x => /43 volunteers are waiting/.test(x)) && s.att.some(x => /No shifts yet/.test(x)) && s.att.some(x => /No lead/.test(x)), JSON.stringify(s.att));
  ok('Ask the Hub offers questions for the role', s.ask >= 3, s.ask);
  await shot(f, '2-overview');
  await f.page.click('#w124fund [data-w366tab="money"]'); await f.page.waitForTimeout(300);
  s = await f.ev(() => ({ rows: Array.from(document.querySelectorAll('#w124fund [data-w366camp]')).map(x => ({ id: x.getAttribute('data-w366camp'), on: x.checked, dis: x.disabled })), txt: document.querySelector('#w124fund [data-w366body]').textContent }));
  ok('Money: the ticked campaign, one free to tick, one that belongs to another event (locked), finished ones folded', s.rows.length === 3 && s.rows[0].on && !s.rows[1].on && !s.rows[1].dis && s.rows[2].dis && /1 finished campaign is not shown/.test(s.txt), JSON.stringify(s.rows));
  ok('Money: how it came in and the latest gifts, with no names', /Interac e-Transfer/.test(s.txt) && /Card, online/.test(s.txt) && /\$750/.test(s.txt) && !/Sample Person/.test(s.txt), s.txt.slice(0, 300));
  await f.page.evaluate(() => { window.__calls = []; const o = db.rpc.bind(db); db.rpc = function (n, a) { window.__calls.push([n, a]); return o(n, a); }; });
  await f.page.click('#w124fund [data-w366camp="12"]'); await f.page.waitForTimeout(700);
  s = await f.ev(() => window.__calls.filter(c => c[0] === 'wa366_link'));
  ok('ticking a campaign links it through wa366_link', s.length === 1 && s[0][1].p_kind === 'campaign' && s[0][1].p_ref === 12 && s[0][1].p_on === true && s[0][1].p_event === 4, JSON.stringify(s));
  await shot(f, '3-money');
  await f.page.click('#w124fund [data-w366tab="forms"]'); await f.page.waitForTimeout(300);
  await f.page.click('#w124fund [data-w366peek="14"]'); await f.page.waitForTimeout(600);
  s = await f.ev(() => ({ peek: (document.querySelector('#w124fund .w366peek') || {}).textContent, head: document.querySelector('#w124fund [data-w366body] h3').textContent, pick: !!document.getElementById('w366pform') }));
  ok('Forms: the count, a peek at the latest answers, and a form to link', /2 forms/.test(s.head) && /47 answers/.test(s.head) && /Sample Person/.test(s.peek || '') && s.pick, JSON.stringify(s));
  await f.page.selectOption('#w366pform', '143'); await f.page.click('#w124fund [data-w366link="form"]'); await f.page.waitForTimeout(700);
  s = await f.ev(() => window.__calls.filter(c => c[0] === 'wa366_link').pop());
  ok('linking a form from the CRM', s && s[1].p_kind === 'form' && s[1].p_ref === 143 && s[1].p_on === true, JSON.stringify(s));
  await shot(f, '4-forms');
  await f.page.click('#w124fund [data-w366tab="vols"]'); await f.page.waitForTimeout(300);
  s = await f.ev(() => ({ txt: document.querySelector('#w124fund [data-w366body]').textContent, pick: !!document.getElementById('w366pshift'), vm: !!document.querySelector('#w124fund [data-w124go="#volunteering/fundraisers/4"]') }));
  ok('Volunteers: the stages, the roles, a volunteer event to link and the way into the Volunteer Manager', /New, not contacted/.test(s.txt) && /Gift wrapping/.test(s.txt) && /12 spots/.test(s.txt) && s.pick && s.vm, s.txt.slice(0, 300));
  await shot(f, '5-volunteers');
  await f.page.click('#w124fund [data-w366tab="links"]'); await f.page.waitForTimeout(300);
  s = await f.ev(() => document.querySelector('#w124fund [data-w366body]').textContent);
  ok('Links: a link page with its views, visitors, clicks and sources', /212 views/.test(s) && /150 visitors/.test(s) && /64 clicks/.test(s) && /instagram/.test(s), s.slice(0, 300));
  await shot(f, '6-links');
  await f.page.click('#w124fund [data-w366tab="emails"]'); await f.page.waitForTimeout(700);
  s = await f.ev(() => document.querySelector('#w124fund [data-w366body]').textContent);
  ok('Emails: a form\'s confirmation email counted (sent, opened, clicked, not arrived), with no addresses', /47 sent/.test(s) && /31 opened \(66%\)/.test(s) && /10 clicked/.test(s) && /4 did not arrive/.test(s) && !/@/.test(s), s.slice(0, 400));
  await f.page.selectOption('#w366pemail', '5'); await f.page.click('#w124fund [data-w366link="email"]'); await f.page.waitForTimeout(800);
  s = await f.ev(() => window.__calls.filter(c => c[0] === 'wa366_link').pop());
  ok('linking an email campaign', s && s[1].p_kind === 'email' && s[1].p_ref === 5 && s[1].p_on === true, JSON.stringify(s));
  await shot(f, '6b-emails');
  await f.page.click('#w124fund [data-w366tab="tasks"]'); await f.page.waitForTimeout(300);
  s = await f.ev(() => ({ txt: document.querySelector('#w124fund [data-w366body]').textContent, n: document.querySelectorAll('#w124fund [data-w366task]').length, board: !!document.querySelector('#w124fund [data-w124go="#project/13"]') }));
  ok('Tasks: the project\'s tasks and its board', /Tasks/.test(s.txt) && s.board, JSON.stringify(s));
  await f.page.click('#w124fund [data-w124fedit]'); await f.page.waitForTimeout(500);
  s = await f.ev(() => !!document.querySelector('#w124sheet form[data-w124fform]'));
  ok('Edit event opens wave124\'s form', s);
  await f.page.keyboard.press('Escape'); await f.page.waitForTimeout(300);
  await f.page.click('#w124fund .w366back'); await f.page.waitForTimeout(900);
  s = await f.ev(() => ({ hash: location.hash, cards: document.querySelectorAll('#w124fund .w366card').length }));
  ok('All events goes back to the list', s.hash === '#fundevents' && s.cards > 0, JSON.stringify(s));
  ok('no page errors (admin)', f.errs.length === 0, f.errs.join(' | '));
  await f.close();
  /* ---- a board viewer ---- */
  f = await fresh(browser, { who: 'board', width: 1366, hash: '#fundevents/4', rpcs: BOARD });
  await f.page.waitForTimeout(900);
  s = await f.ev(() => ({ tabs: Array.from(document.querySelectorAll('#w124fund .w366tab')).map(x => x.textContent), edit: !!document.querySelector('#w124fund [data-w124fedit]'), stats: document.querySelectorAll('#w124fund .w366st').length, h2: (document.querySelector('#w124fund .w366top h2') || {}).textContent }));
  ok('a board viewer reads the Overview and the Money totals, and edits nothing', s.tabs.join('|') === 'Overview|Money' && !s.edit && /Gift Basket/.test(s.h2 || ''), JSON.stringify(s));
  ok('no page errors (board)', f.errs.length === 0, f.errs.join(' | '));
  await f.close();
  /* ---- a phone ---- */
  f = await fresh(browser, { who: 'admin', width: 390, hash: '#fundevents/4', rpcs: RPCS });
  await f.page.waitForTimeout(900);
  s = await f.ev(() => ({ wide: document.documentElement.scrollWidth > window.innerWidth + 2, small: Array.from(document.querySelectorAll('#w124fund .w366btn, #w124fund .w366tab, #w124fund .w366ask')).filter(b => b.getBoundingClientRect().height < 43.5).length }));
  ok('a phone: nothing scrolls sideways and the controls are 44 px tall', !s.wide && s.small === 0, JSON.stringify(s));
  await shot(f, '7-phone');
  await f.hash('#fundevents'); await shot(f, '8-phone-list');
  ok('no page errors (phone)', f.errs.length === 0, f.errs.join(' | '));
  await f.close();
  await browser.close();
  console.log(out.join('\n')); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
