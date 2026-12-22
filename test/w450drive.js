/* wave450: the HR team edits the Avenue Academy like a leader does. CAND=<candidate.html> node test/w450drive.js [shots dir] */
const path = require('path');
const { launch, fresh, loadFixture } = require('./boot');
const SHOTS = process.argv[2] || null;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
function fixture() {
  const fx = loadFixture();
  fx.trainings = (fx.trainings || []).concat([{ id: 99172, category: 'Operations', title: 'A video with a broken link', description: 'A screen recording.', resource_url: 'https://example.org/locked', source: 'slack', kind: 'doc', key: 'w450:test', path_group: null, sort: 5, active: true, minutes: 12, xp: 20, body: {}, created_at: '2026-09-26T00:00:00Z', updated_at: '2026-09-26T00:00:00Z' }]);
  return fx;
}
async function look(browser, who, shotName) {
  const f = await fresh(browser, { who, hash: '#training', fixture: fixture() });
  await f.page.waitForTimeout(2500);
  const top = await f.ev(() => !!document.querySelector('[data-w122add]'));
  await f.ev(() => { location.hash = '#training/t/99172'; });
  await f.page.waitForTimeout(1500);
  const sheet = await f.ev(() => !!document.querySelector('#w122sheet .sh'));
  const edit = await f.ev(() => !!document.querySelector('#w122sheet [data-w122edit]'));
  let form = false, retire = false, link = '';
  if (edit) {
    await f.ev(() => document.querySelector('#w122sheet [data-w122edit]').click());
    await f.page.waitForTimeout(600);
    form = await f.ev(() => !!document.querySelector('#w122sheet [data-f="resource_url"]'));
    retire = await f.ev(() => !!document.querySelector('#w122sheet [data-w122retire]'));
    link = await f.ev(() => (document.querySelector('#w122sheet [data-f="resource_url"]') || {}).value || '');
    if (SHOTS && shotName) await f.page.screenshot({ path: path.join(SHOTS, shotName) });
  }
  const errs = (f.errors || []).length;
  await f.page.close();
  return { top, sheet, edit, form, retire, link, errs };
}
(async () => {
  const browser = await launch();
  const hr = await look(browser, 'member', 'hr_edit_form.png');           /* a member on the HR profile */
  ok(hr.top, 'HR profile: Add a training at the top of the Academy');
  ok(hr.sheet && hr.edit, 'HR profile: Edit on a training');
  ok(hr.form && hr.link === 'https://example.org/locked', 'HR profile: the form opens with the link to fix');
  ok(hr.retire, 'HR profile: Retire it in the form');
  const lead = await look(browser, 'leader', null);
  ok(lead.top && lead.edit && lead.form && lead.retire, 'a leader: unchanged (add, edit, retire)');
  const adm = await look(browser, 'admin', null);
  ok(adm.top && adm.edit, 'an admin: unchanged');
  const plain = await look(browser, 'plain', null);                        /* a member on a team profile */
  ok(plain.sheet, 'a member on a team profile opens the training');
  ok(!plain.top && !plain.edit, 'a member on a team profile: no Add, no Edit');
  const board = await look(browser, 'board', null);
  ok(!board.top && !board.edit, 'a board viewer: no Add, no Edit');
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all ok');
  process.exit(fail ? 1 : 0);
})();
