/* wave462: catch up on your onboarding. CAND=<candidate.html> FX=<fixture> DUE=<json: {caline: hub_due_for, suro: hub_due_for}> BOOT=<boot with `as`> node test/w462drive.js [shots dir] */
const fs = require('fs'), path = require('path');
const { launch, fresh } = require(process.env.BOOT || './boot');
const SHOTS = process.argv[2] || null;
const FX = () => JSON.parse(fs.readFileSync(process.env.FX, 'utf8'));
const DUE = JSON.parse(fs.readFileSync(process.env.DUE, 'utf8'));
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const who = (email, name) => ({ email, name, role: 'staff', patch: [] });
const pop = f => f.ev(() => { const el = document.getElementById('w462'); if (!el) return null; return { h: el.querySelector('h2').textContent, now: el.querySelector('.now b').textContent, wk: (el.querySelector('.now .wk') || {}).textContent || '', then: (el.querySelector('.then') || {}).textContent || '', btns: [...el.querySelectorAll('button')].map(b => b.textContent) }; });
(async () => {
  const browser = await launch();
  /* someone with missed steps */
  let f = await fresh(browser, { as: who('caline.sawaya@welfareavenue.com', 'Caline Sawaya'), hash: '#mypage', fixture: FX(), rpcs: { hub_due_items: DUE.caline }, height: 900 });
  await f.page.waitForTimeout(9000);
  let p = await pop(f);
  ok(!!p, 'the pop-up shows on arrival for someone with missed steps');
  ok(p && /20 steps to catch up on/i.test(p.h), 'it counts the missed steps: ' + (p && p.h));
  ok(p && p.now === 'Welfare Avenue foundations (Avenue Academy)' && /week 2/i.test(p.wk), 'it starts with the first missed step in the plan\'s order: ' + (p && p.wk + ' / ' + p.now));
  ok(p && /and 16 more/.test(p.then), 'it names the next three and counts the rest');
  ok(p && p.btns.join('|') === 'Do it now|Later', 'two choices: Do it now, Later');
  await f.page.waitForTimeout(6000);
  ok(await f.ev(() => !document.getElementById('w377back')), 'Welcome back stands aside: one pop-up, not two');
  if (SHOTS) await f.page.screenshot({ path: path.join(SHOTS, 'w462_desktop.png') });
  await f.ev(() => document.querySelector('#w462 [data-w462later].later').click());
  await f.page.waitForTimeout(400);
  ok(!(await pop(f)), 'Later closes it');
  await f.ev(() => window.w462.check());
  await f.page.waitForTimeout(4000);
  ok(!(await pop(f)), 'it stays away for the rest of this visit');
  /* the next visit: the hold has run out */
  /* (it waits its turn behind the Hub's other pop-ups: the test closes whichever one opened meanwhile) */
  await f.ev(() => { [...document.body.children].forEach(el => { if (el.id !== 'w462' && /back$|pop$/.test(el.id || '') && getComputedStyle(el).position === 'fixed') el.remove(); }); localStorage.setItem('wa462later', String(Date.now() - 5 * 3600 * 1000)); window.w462.state().mem = 0; window.w462.check(); });
  await f.page.waitForTimeout(5000);
  p = await pop(f);
  ok(!!p, 'it is back on the next visit while the steps are still open');
  await f.ev(() => document.querySelector('#w462 [data-w462go]').click());
  await f.page.waitForTimeout(2500);
  ok(await f.ev(() => /^#training/.test(location.hash) && !document.getElementById('w462')), 'Do it now opens the plan');
  ok(!(f.errs || f.errors || []).length, 'no page errors');
  await f.page.close();
  /* someone on track: nothing missed */
  f = await fresh(browser, { as: who('suro.fieremans-li@welfareavenue.com', 'Suro Fieremans-Li'), hash: '#mypage', fixture: FX(), rpcs: { hub_due_items: DUE.suro }, height: 900 });
  await f.page.waitForTimeout(9000);
  ok(!(await pop(f)), 'no pop-up for someone with open steps but none missed');
  await f.page.close();
  /* a phone */
  f = await fresh(browser, { as: who('caline.sawaya@welfareavenue.com', 'Caline Sawaya'), hash: '#mypage', fixture: FX(), rpcs: { hub_due_items: DUE.caline }, width: 390 });
  await f.page.waitForTimeout(9000);
  ok(!!(await pop(f)), 'it shows on a phone');
  if (SHOTS) await f.page.screenshot({ path: path.join(SHOTS, 'w462_phone.png') });
  await f.page.close();
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all ok');
  process.exit(fail ? 1 : 0);
})();
