/* wave461: the onboarding plan, one step at a time. CAND=<candidate.html> FX=<fixture with live-shaped onboarding> node test/w461drive.js [shots dir]
   The fixture needs an active onboarding for PERSON (default caline.sawaya@welfareavenue.com) with open steps in her current week. */
const fs = require('fs'), path = require('path');
const { launch, fresh } = require(process.env.BOOT || './boot');
const SHOTS = process.argv[2] || null;
const FX = () => JSON.parse(fs.readFileSync(process.env.FX, 'utf8'));
const WHO = (process.env.PERSON || 'caline.sawaya@welfareavenue.com|Caline Sawaya').split('|');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const NOW = '.w37step[data-w374]:not(.done)';
async function open(browser, width) {
  const f = await fresh(browser, { as: { email: WHO[0], name: WHO[1], role: 'staff', patch: [] }, hash: '#training', fixture: FX(), width: width || 1366, height: width && width < 700 ? 844 : 1100 });
  await f.page.waitForTimeout(4500);
  await f.ev(() => { const x = document.querySelector('[data-w122onbopen]'); if (x) x.click(); });
  await f.page.waitForTimeout(2500);
  return f;
}
const state = f => f.ev((NOW) => {
  const body = document.querySelector('#w122sheet details.w37week.w167on .w37wbody'); if (!body) return null;
  const vis = el => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
  const open = [...body.querySelectorAll(NOW)], done = [...body.querySelectorAll('.w37step.done')];
  const box = st => st.querySelector('.w374');
  return { open: open.length, done: done.length,
    nowBox: open[0] ? vis(box(open[0])) : null, nowName: open[0] ? open[0].querySelector('.nm').textContent.trim().slice(0, 40) : '',
    laterBoxes: open.slice(1).filter(st => vis(box(st))).length,
    doneBodies: done.filter(st => [...st.querySelectorAll(':scope > div > *:not(.nm)')].some(vis)).length,
    titles: [...body.querySelectorAll('.w37step')].filter(st => getComputedStyle(st).display !== 'none').every(st => vis(st.querySelector('.nm'))),
    label: open[0] ? getComputedStyle(open[0], '::before').content : '', sub: (document.querySelector('#w122sheet [data-w167p="sh"]') || {}).textContent || '' };
}, NOW);
(async () => {
  const browser = await launch();
  let f = await open(browser);
  let s = await state(f);
  ok(!!s && s.open >= 2, 'the week has open steps (' + (s && s.open) + ' open, ' + (s && s.done) + ' done)');
  ok(s.nowBox === true, 'the first open step shows what to do and its button: ' + s.nowName);
  ok(/Do this now/i.test(s.label), 'it is marked Do this now');
  ok(s.laterBoxes === 0, 'the steps after it are folded');
  ok(s.doneBodies === 0, 'finished steps are folded');
  ok(s.titles, 'every step still shows its title');
  ok(/One step at a time/.test(s.sub), 'the line above the steps says one step at a time');
  if (SHOTS) await f.page.screenshot({ path: path.join(SHOTS, 'w461_desktop.png') });
  /* peek at a later step, then fold it again */
  await f.ev((NOW) => { const o = document.querySelectorAll('#w122sheet details.w37week.w167on .w37wbody ' + NOW); o[1].querySelector('.nm').click(); }, NOW);
  await f.page.waitForTimeout(300);
  s = await state(f);
  ok(s.laterBoxes === 1, 'pressing a later step\'s title opens it');
  if (SHOTS) await f.page.screenshot({ path: path.join(SHOTS, 'w461_peek.png') });
  await f.ev((NOW) => { const o = document.querySelectorAll('#w122sheet details.w37week.w167on .w37wbody ' + NOW); o[1].querySelector('.nm').click(); }, NOW);
  await f.page.waitForTimeout(300);
  s = await state(f);
  ok(s.laterBoxes === 0, 'pressing it again folds it');
  /* the open step does not fold */
  await f.ev((NOW) => { document.querySelector('#w122sheet details.w37week.w167on .w37wbody ' + NOW + ' .nm').click(); }, NOW);
  await f.page.waitForTimeout(200);
  s = await state(f);
  ok(s.nowBox === true, 'the open step stays open when its title is pressed');
  ok(!(f.errors || []).length, 'no page errors');
  await f.page.close();
  f = await open(browser, 390);
  s = await state(f);
  ok(s.nowBox === true && s.laterBoxes === 0 && s.doneBodies === 0, 'on a phone: one step open, the rest folded');
  if (SHOTS) { await f.ev((NOW) => { const st = document.querySelector('#w122sheet details.w37week.w167on .w37wbody ' + NOW); if (st) st.scrollIntoView({ block: 'start' }); }, NOW); await f.page.waitForTimeout(300); await f.page.screenshot({ path: path.join(SHOTS, 'w461_phone.png') }); }
  await f.page.close();
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all ok');
  process.exit(fail ? 1 : 0);
})();
