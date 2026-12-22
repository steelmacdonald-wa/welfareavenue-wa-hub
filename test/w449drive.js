/* wave449: the info@ routing panel on a team's inbox. CAND=<candidate.html> node test/w449drive.js [shots dir] */
const fs = require('fs');
const path = require('path');
const { launch, fresh, loadFixture } = require('./boot');
const SHOTS = process.argv[2] || null;
const P = n => n + '@welfareavenue.com';
const cat = (label, team, to, cc, reply, extra) => Object.assign({ label, team, to, cc, reply, forward: true, request: reply }, extra || {});
const SETTINGS = {
  on: true, since: '2026-12-22T04:52:44Z', reply: { on: true }, forward: { on: true },
  break: { from: '2026-09-20', to: '2026-10-04', back_en: 'October 4', back_fr: '4 octobre', by_en: 'October 11', by_fr: '11 octobre' },
  categories: {
    volunteer_individual: cat('Individual volunteers (Montreal)', 'opsmtl', [P('ahmedfakhir'), P('adelina.yordanova')], [P('operations')], true, { handoff: [P('marydilusha.celestine')] }),
    volunteer_group: cat('Group, school and corporate volunteering', 'opsmtl', [P('ahmedfakhir')], [P('shima.butera'), P('operations')], true),
    in_kind: cat('In-kind donations (items)', 'opsmtl', [P('ahmedfakhir')], [P('operations')], true),
    volunteer_reply: cat('Volunteer replies to a Hub email', 'opsmtl', [P('ahmedfakhir')], [P('operations')], false),
    partnership: cat('Partnerships and program collaboration', 'progdev', [P('shima.butera')], [], true),
    help: cat('People asking for help', 'progdev', [P('shima.butera')], [], true),
    sensitive: cat('Sensitive or no clear fit', null, [P('shima.butera'), P('ian.odhiambo')], [], false),
    pitch: cat('Offers, pitches and solicitations', null, [], [], false, { quiet: true, forward: false }),
    system: cat('Automated mail', null, [], [], false, { quiet: true, forward: false })
  }
};
function fixture() {
  const fx = loadFixture();
  fx.app_config = (fx.app_config || []).filter(x => x.key !== 'mail_info_intake' && x.key !== 'mail_senders');
  fx.app_config.push({ key: 'mail_info_intake', value: JSON.stringify(SETTINGS) });
  fx.app_config.push({ key: 'mail_senders', value: JSON.stringify({ routes: { operations: P('operations'), volunteer: P('volunteer'), fundraising: P('fundraising') } }) });
  fx.hub_mail = (fx.hub_mail || []).concat([
    { id: 9001, gmail_id: 'g9001', mailbox: 'info', department: 'opsmtl', status: 'filed', kind: 'update', subject: 'Volunteering in January', from_name: 'Alex Sample', from_email: 'alex@example.org', internal_date: '2026-09-24T15:00:00Z', created_at: '2026-09-24T15:00:00Z', lane: 'request', intake: { category: 'volunteer_individual', reply: { sent: true }, forward: { sent: true } } },
    { id: 9002, gmail_id: 'g9002', mailbox: 'info', department: 'opsmtl', status: 'filed', kind: 'update', subject: 'Report domain', from_name: 'DMARC', from_email: 'dmarc@example.org', internal_date: '2026-09-24T14:00:00Z', created_at: '2026-09-24T14:00:00Z', lane: 'update', intake: { category: 'system' } }
  ]);
  return fx;
}
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const shot = async (f, n) => { if (SHOTS) await f.page.screenshot({ path: path.join(SHOTS, n) }); };

(async () => {
  const browser = await launch();
  /* an admin on Operations Montreal's inbox */
  let f = await fresh(browser, { who: 'admin', hash: '#team/opsmtl/inbox', fixture: fixture(), rpcs: { wa449_intake_route_set: { ok: true }, wa_org_editor: true } });
  await f.page.waitForTimeout(1500);
  ok(await f.ev(() => !!window.w449 && !!window.w385), 'the block is loaded');
  ok(await f.ev(() => document.querySelectorAll('.w385in [data-w449open]').length === 1), 'one info@ button in the inbox bar');
  ok(await f.ev(() => !!document.querySelector('.w385in [data-w385gear]')), 'the gear is still there');
  await shot(f, 'w449-1-inbox.png');
  await f.ev(() => { window.__calls = []; const o = db.rpc.bind(db); db.rpc = (fn, a) => { window.__calls.push([fn, a]); return o(fn, a); }; });
  await f.page.click('.w385in [data-w449open]');
  await f.page.waitForSelector('#w449p .cat', { timeout: 5000 });
  ok(await f.ev(() => document.querySelectorAll('#w449p .cat').length) === 4, 'four kinds for Operations Montreal');
  ok(await f.ev(() => !document.querySelector('#w449p [data-w449cat="partnership"]') && !document.querySelector('#w449p [data-w449cat="pitch"]')), 'no other team’s kinds, no pitches');
  ok(await f.ev(() => /Ahmed/.test(document.querySelector('#w449p [data-w449cat="volunteer_individual"] .chip').textContent)), 'people show by name');
  ok(await f.ev(() => /operations@/.test(document.querySelector('#w449p [data-w449cat="volunteer_individual"]').textContent)), 'a team address shows short');
  ok(await f.ev(() => document.querySelector('#w449p [data-w449save]').disabled), 'Save waits for a change');
  ok(await f.ev(() => document.querySelectorAll('#w449p .rec a').length === 1), 'Lately lists the routed email, not system mail');
  ok(await f.ev(() => /October 11/.test(document.querySelector('#w449p .pane').textContent)), 'the break line shows while on break');
  await f.page.waitForTimeout(500); await shot(f, 'w449-2-panel.png');
  /* the last "Goes to" cannot be removed */
  await f.page.click('#w449p [data-w449cat="in_kind"] [data-w449rm^="in_kind|to|"]');
  ok(await f.ev(() => window.w449.state().routes.in_kind.to.length) === 1, 'the last person on Goes to stays');
  /* add someone, remove someone, switch a reply */
  const who = await f.ev(() => { const s = document.querySelector('#w449p [data-w449add="in_kind|to"]'); const o = Array.from(s.options).filter(x => x.value)[0]; return o.value; });
  await f.page.selectOption('#w449p [data-w449add="in_kind|to"]', who);
  ok(await f.ev(w => window.w449.state().routes.in_kind.to.indexOf(w) === 1, who), 'adding a person puts them on the line');
  ok(await f.ev(w => !Array.from(document.querySelector('#w449p [data-w449add="in_kind|to"]').options).some(o => o.value === w), who), 'and takes them out of the list to add');
  await f.page.click('#w449p [data-w449cat="volunteer_individual"] [data-w449rm^="volunteer_individual|cc|"]');
  await f.page.click('#w449p [data-w449reply="volunteer_reply"]');
  ok(await f.ev(() => window.w449.state().routes.volunteer_reply.reply === true), 'an admin switches the automatic reply');
  ok(await f.ev(() => !document.querySelector('#w449p [data-w449save]').disabled), 'Save is ready');
  await shot(f, 'w449-3-changed.png');
  await f.page.click('#w449p [data-w449save]');
  await f.page.waitForTimeout(600);
  const call = await f.ev(() => window.__calls.filter(c => c[0] === 'wa449_intake_route_set')[0]);
  ok(call && call[1].p_team === 'opsmtl' && Object.keys(call[1].p_routes).length === 4, 'the save sends the team and its four kinds');
  ok(call && call[1].p_routes.in_kind.to.length === 2 && call[1].p_routes.volunteer_individual.cc.length === 0 && call[1].p_routes.volunteer_reply.reply === true, 'with the changes');
  ok(await f.ev(() => !document.getElementById('w449p')), 'the panel closes after saving');
  /* Lately opens the email; Escape closes */
  await f.page.click('.w385in [data-w449open]');
  await f.page.waitForSelector('#w449p .cat');
  await f.page.keyboard.press('Escape');
  ok(await f.ev(() => !document.getElementById('w449p')), 'Escape closes it');
  /* the Board's inbox shows the sensitive kind to an admin */
  await f.hash('#team/board/inbox', 2000);
  const hasB = await f.ev(() => !!document.querySelector('.w385in [data-w449open]'));
  if (hasB) { await f.page.click('.w385in [data-w449open]'); await f.page.waitForSelector('#w449p .pane'); ok(await f.ev(() => !!document.querySelector('#w449p [data-w449cat="sensitive"]')), 'an admin sees Sensitive on the Board’s inbox'); }
  else ok(false, 'the button on the Board’s inbox');
  ok(f.errs.length === 0, 'no page errors (admin): ' + f.errs.join(' | '));
  await f.close();

  /* a team lead: their own team only, no reply switch */
  const fx2 = fixture();
  f = await fresh(browser, { who: 'leader', hash: '#team/opsmtl/inbox', fixture: fx2, rpcs: { wa449_intake_route_set: { ok: true } } });
  await f.page.waitForTimeout(1500);
  const meL = await f.ev(() => ({ me: window.w123.me(), role: WA40_MINE && WA40_MINE.role }));
  console.log('     leader is', JSON.stringify(meL));
  const own = meL.me.dept, other = own === 'opsmtl' ? 'progdev' : 'opsmtl';
  await f.hash('#team/' + own + '/inbox', 2000);
  ok(await f.ev(() => document.querySelectorAll('.w385in [data-w449open]').length === 1), 'a lead sees the button on their own inbox');
  await f.page.click('.w385in [data-w449open]');
  await f.page.waitForSelector('#w449p .pane');
  ok(await f.ev(() => !document.querySelector('#w449p button[data-w449reply]') && !!document.querySelector('#w449p span.pill')), 'a lead reads the automatic reply, cannot switch it');
  await shot(f, 'w449-4-lead.png');
  await f.page.keyboard.press('Escape');
  await f.hash('#team/' + other + '/inbox', 2000);
  ok(await f.ev(() => !document.querySelector('.w385in [data-w449open]')), 'and not on another team’s inbox');
  ok(f.errs.length === 0, 'no page errors (lead): ' + f.errs.join(' | '));
  await f.close();

  /* a member: no button */
  f = await fresh(browser, { who: 'plain', hash: '#team/marketing/inbox', fixture: fixture() });
  await f.page.waitForTimeout(1500);
  ok(await f.ev(() => !!document.querySelector('.w385in')), 'a member sees the inbox');
  ok(await f.ev(() => !document.querySelector('[data-w449open]')), 'a member has no info@ button');
  ok(f.errs.length === 0, 'no page errors (member): ' + f.errs.join(' | '));
  await f.close();

  /* a phone */
  f = await fresh(browser, { who: 'admin', width: 390, hash: '#team/opsmtl/inbox', fixture: fixture(), rpcs: { wa449_intake_route_set: { ok: true }, wa_org_editor: true } });
  await f.page.waitForTimeout(1500);
  ok(await f.ev(() => !!document.querySelector('.w385in [data-w449open]')), 'the button on a phone');
  await shot(f, 'w449-5-phone-inbox.png');
  await f.page.click('.w385in [data-w449open]');
  await f.page.waitForSelector('#w449p .cat');
  ok(await f.ev(() => { const p = document.querySelector('#w449p .pane').getBoundingClientRect(); return p.width <= 390 && p.left >= 0; }), 'the panel fits a phone');
  ok(await f.ev(() => document.documentElement.scrollWidth <= 392), 'no sideways scroll');
  await f.page.waitForTimeout(500); await shot(f, 'w449-6-phone-panel.png');
  ok(f.errs.length === 0, 'no page errors (phone): ' + f.errs.join(' | '));
  await f.close();
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all passed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
