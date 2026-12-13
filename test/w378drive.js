/* w378drive.js: the CRM's Today (wave378). Walks the page as a person would and fails on anything that does not happen.
   node test/w378drive.js            CAND=<build> to test another build; SHOTS=<dir> to keep screenshots */
const { launch, fresh } = require('./boot');
const SH = process.env.SHOTS || '';
const C = (id, name, extra) => Object.assign({ id, full_name: name, first_name: name.split(' ')[0], last_name: name.split(' ').slice(1).join(' '), emails: [name.split(' ')[0].toLowerCase() + '@example.org'], phones: [], kinds: ['donor'], tags: [], source: 'hub', created_at: '2026-08-01T12:00:00Z', merged_into: null }, extra || {});
const TODAY = {
  fy_start: '2025-10-01',
  thank: [{ id: 9001, full_name: 'Marianne Cote', amount: 250, donated_at: '2026-09-20T15:00:00Z', campaign: 'Gift Basket Drive' }, { id: 9002, full_name: 'Devon Okafor', amount: 60, donated_at: '2026-09-14T15:00:00Z', campaign: null }],
  lapsed: [{ id: 9011, full_name: 'Jean-Luc Tremblay', last_fy_total: 500, last_donation_at: '2024-12-18' }],
  quiet: [{ id: 9021, full_name: 'Noah Bergeron', servings: 14, last_serving_on: '2026-02-22' }, { id: 9022, full_name: 'Alisha Grant', servings: 1, last_serving_on: '2026-01-11' }],
  welcome: [],
  follow: [{ id: 1, contact_id: 9041, partner_id: null, follow_up_on: '2026-09-23', follow_up_note: 'Send the sponsorship one-pager', created_by: 'amanda@welfareavenue.com', full_name: 'Olivier Dube', partner_name: null },
    { id: 2, contact_id: null, partner_id: 7, follow_up_on: '2026-09-28', follow_up_note: 'Confirm the January delegate dates', created_by: 'steel.macdonald@welfareavenue.com', full_name: null, partner_name: 'JMCC' }]
};
const INIT = `window.__CALLS=[]; window.__INBOX={available:true,connected:true,inbox:{status:'connected',since:'2025-12-12',last_sync_at:'2026-09-25T14:00:00Z',catching_up:false},skips:[],waiting:2,touchpoints:42};
window.__WA_INVOKE=function(n,o){ var b=(o&&o.body)||{}; window.__CALLS.push(n+':'+b.action);
  if(n!=='inbox-connect') return {data:null,error:null};
  if(b.action==='status') return {data:window.__INBOX,error:null};
  if(b.action==='sync'&&b.dry) return {data:{dry:true,seen:5,kept:2,left_out:3,suggested:1,preview:[{subject:'January delegate dates',keep:true,why:'1 contact in the CRM'},{subject:'Your receipt from Canva',keep:false,why:'a newsletter or an automatic email'},{subject:'(not shown)',keep:false,why:'a board member, an applicant or HR is on it'},{subject:'Team lunch Friday',keep:false,why:'only teammates on it'},{subject:'Sponsorship one-pager',keep:true,why:'2 contacts in the CRM'}]},error:null};
  if(b.action==='sync') return {data:{ok:true,seen:12,kept:3,left_out:9,suggested:1,more:false},error:null};
  if(b.action==='pause'){ window.__INBOX.inbox.status='paused'; return {data:{ok:true},error:null}; }
  if(b.action==='resume'){ window.__INBOX.inbox.status='connected'; return {data:{ok:true},error:null}; }
  if(b.action==='brief') return {data:{brief:'Amanda spoke with Marianne twice this fall about the Gift Basket Drive. She gave in September and asked about volunteering as a family.',next:'Send her the January serving dates.',count:6},error:null};
  return {data:{ok:true},error:null}; };`;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await launch();
  for (const W of [1366, 390]) {
    const tag = W < 700 ? 'phone' : 'desk';
    const f = await fresh(b, { who: 'admin', width: W, height: W < 700 ? 844 : 1000, hash: '#crm/today', rpcs: { wa_org_editor: true, crm_today: TODAY, crm_inbox_decide: 77, crm_partner_touches: [{ id: 50, contact_id: 9050, partner_id: 7, kind: 'call', subject: null, summary: 'Agreed on eight delegates for the January servings.', occurred_at: '2026-09-18T15:00:00Z', created_by: 'amanda@welfareavenue.com' }] }, init: INIT,
      beforeGoto: async p => { await p.addInitScript(fx => { Object.assign(window.__WAFIX, fx); }, { crm_contacts_v: [C(9001, 'Marianne Cote'), C(9002, 'Devon Okafor')], crm_inbox_people: [{ id: 5, inbox_id: 1, email: 'lea@partner.org', name: 'Lea Martin', threads: 4, last_at: '2026-09-20T12:00:00Z', status: 'suggested' }, { id: 6, inbox_id: 1, email: 'sam@vendor.com', name: '', threads: 1, last_at: '2026-09-01T12:00:00Z', status: 'suggested' }], wa_partners: [{ id: 7, name: 'JMCC', visibility: 'everyone', status: 'active', relationship: 'partner' }, { id: 8, name: 'Moisson Montreal', visibility: 'everyone', status: 'active', relationship: 'partner' }], crm_contact_orgs: [{ id: 1, contact_id: 9050, partner_id: 7, role_title: 'Coordinator', is_primary: true }], crm_contacts: [{ id: 9050, full_name: 'Lea Martin' }] }); } });
    const p = f.page, shot = async n => { if (SH) await p.screenshot({ path: SH + '/w378_' + tag + '_' + n + '.png', fullPage: W < 700 }); };
    const T = () => p.evaluate(() => (document.getElementById('w378') || {}).innerText || '');
    await p.waitForSelector('#w378 .seg', { timeout: 15000 });
    /* the stub acknowledges writes without keeping them: record what the page saves */
    await p.evaluate(() => { window.__W = []; const o = db.from; db.from = function (t) { const b = o.call(db, t), ins = b.insert, up = b.update; b.insert = function (x) { window.__W.push({ t: t, op: 'insert', row: x }); return ins.call(b, x); }; b.update = function (x) { window.__W.push({ t: t, op: 'update', row: x }); return up.call(b, x); }; return b; }; });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), tag + ': nothing scrolls sideways');
    ok((await p.locator('#w378 .seg button').count()) === 5, tag + ': five groups');
    ok(/Marianne Cote/.test(await T()) && /\$250 on Sep 20, 2026/.test(await T()), tag + ': To thank lists the gift and its day');
    await shot('1_thank');
    /* log a touch: an empty note is refused, a real one saves and the person leaves the list */
    await p.click('#w378 [data-w378log="thank:9001"]');
    await p.click('#w378 [data-w378save]');
    ok(/Write what was said first/.test(await T()), tag + ': an empty touch is refused in words');
    await p.fill('#w378 [data-w378t]', 'Called to thank her. She would like to volunteer with her kids in January.');
    ok(!/Write what was said first/.test(await T()), tag + ': the message leaves once they start typing');
    await p.fill('#w378 [data-w378fu]', '2026-10-02');
    await p.fill('#w378 [data-w378fn]', 'Send the January dates');
    await shot('2_form');
    await p.click('#w378 [data-w378save]');
    await p.waitForTimeout(600);
    ok(!/Marianne Cote/.test(await T()), tag + ': after saving, she leaves To thank');
    const saved = await p.evaluate(() => (window.__W.filter(w => w.t === 'crm_interactions' && w.op === 'insert').slice(-1)[0] || {}).row || null);
    ok(saved && saved.contact_id === 9001 && saved.kind === 'call' && saved.follow_up_on === '2026-10-02' && saved.source === 'hub' && /welfareavenue\.com$/.test(saved.created_by || ''), tag + ': the touch is saved with the follow-up and who logged it');
    /* the other groups */
    await p.click('#w378 [data-w378g="lapsed"]');
    ok(/Gave \$500 last fiscal year/.test(await T()), tag + ': Gave last year says what they gave');
    await p.click('#w378 [data-w378g="quiet"]');
    ok(/Served 14 times/.test(await T()) && /Served 1 time /.test(await T()), tag + ': Quiet volunteers counts servings in plain words');
    await p.click('#w378 [data-w378g="welcome"]');
    ok(/All clear here/.test(await T()), tag + ': an empty group says so');
    await p.click('#w378 [data-w378g="follow"]');
    ok(/was due Sep 23, 2026/.test(await T()) && /due Sep 28, 2026/.test(await T()) && /JMCC/.test(await T()) && /logged by Amanda/.test(await T()), tag + ': Follow-ups show late and upcoming, for a person and an organisation');
    await shot('3_follow');
    await p.click('#w378 [data-w378done="1"]'); await p.waitForTimeout(500);
    ok(!/Olivier Dube/.test(await T()), tag + ': Done takes the follow-up off the list');
    ok(await p.evaluate(() => window.__W.some(w => w.op === 'update' && w.row.follow_up_done_at && /@/.test(w.row.follow_up_done_by || ''))), tag + ': Done is saved with who did it');
    /* your inbox */
    ok(/2 people you write with are not in the CRM yet/.test(await T()), tag + ': the inbox says how many people wait');
    await p.click('#w378 [data-w378people]'); await p.waitForSelector('#w378 .pp');
    ok(/Lea Martin/.test(await T()) && ((await T()).match(/sam@vendor\.com/g) || []).length === 1, tag + ': each person is named, or shown by address (once) when there is no name');
    await shot('4_people');
    await p.click('#w378 [data-w378add="5"]'); await p.waitForTimeout(500);
    ok(!/Lea Martin/.test(await T()) && /1 person you write with is not/.test(await T()), tag + ': Add removes the person and the count follows');
    await p.click('#w378 [data-w378sync]'); await p.waitForTimeout(900);
    ok(/Read 12 threads: 3 added, 9 left out/.test(await T()), tag + ': Read new mail now reports what it did');
    await p.click('#w378 [data-w378pause]'); await p.waitForTimeout(700);
    ok(/Paused/.test(await T()) && /Resume/.test(await T()), tag + ': Pause shows as paused and offers Resume');
    await p.click('#w378 [data-w378disc]');
    ok(/Press again to disconnect/.test(await T()), tag + ': Disconnect asks twice');
    ok(!(await p.evaluate(() => window.__CALLS.indexOf('inbox-connect:disconnect') >= 0)), tag + ': one press does not disconnect');
    /* a touch with an organisation */
    await p.click('#w378 [data-w378org]'); await p.waitForSelector('#w378 [data-w378orgn]');
    await p.fill('#w378 [data-w378form="org"] [data-w378t]', 'Met their coordinator about spring delegates.');
    await p.fill('#w378 [data-w378orgn]', 'Nobody Inc');
    await p.click('#w378 [data-w378save="org"]');
    ok(/Pick the organisation from the list/.test(await T()), tag + ': an unknown organisation is refused in words');
    ok((await p.inputValue('#w378 [data-w378form="org"] [data-w378t]')).length > 10, tag + ': what was typed is kept when the form complains');
    await p.fill('#w378 [data-w378orgn]', 'JMCC');
    await shot('5_org');
    await p.click('#w378 [data-w378save="org"]'); await p.waitForTimeout(600);
    const org = await p.evaluate(() => (window.__W.filter(w => w.t === 'crm_interactions' && w.op === 'insert').slice(-1)[0] || {}).row || null);
    ok(org && org.partner_id === 7 && !org.contact_id, tag + ': the touch is saved on the organisation');
    /* a contact's page: sum up our touchpoints */
    await p.click('#w378 [data-w378g="thank"]');
    await p.click('#w378 [data-w378open="9002"]');
    await p.waitForSelector('[data-w378brief]', { timeout: 8000 }).catch(() => {});
    ok((await p.locator('[data-w378brief]').count()) === 1, tag + ': the contact page offers Sum up our touchpoints');
    if (await p.locator('[data-w378brief]').count()) {
      await p.click('[data-w378brief]'); await p.waitForTimeout(700);
      const bt = await p.evaluate(() => (document.querySelector('.w378b') || {}).innerText || '');
      ok(/From the Hub, out of 6 touchpoints/i.test(bt) && /Next: Send her the January serving dates/.test(bt) && !/\bAI\b/.test(bt), tag + ': the summary shows, says where it comes from and never says AI');
      await shot('6_brief');
    }
    /* an organisation's page: its people, its touchpoints, Log a touch carries the name over */
    await p.keyboard.press('Escape'); await p.evaluate(() => { const c = document.querySelector('#w152sheet [data-w152close], #w152sheet .w152x'); if (c) c.click(); });
    await p.evaluate(() => { location.hash = '#partners/7'; });
    await p.waitForSelector('.w378p', { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(700);
    const pt = await p.evaluate(() => (document.querySelector('.w378p') || {}).innerText || '');
    ok(/People there/i.test(pt) && /Lea Martin/.test(pt) && /Coordinator/.test(pt), tag + ': the organisation lists its people with their role');
    ok(/Call with Lea Martin/.test(pt) && /Sep 18, 2026/.test(pt) && /Amanda/.test(pt), tag + ': and its touchpoints, with who and when');
    await shot('7_partner');
    await p.click('.w378p [data-w378plog]'); await p.waitForSelector('#w378 [data-w378orgn]', { timeout: 8000 }).catch(() => {});
    ok((await p.inputValue('#w378 [data-w378orgn]').catch(() => '')) === 'JMCC', tag + ': Log a touch opens Today with the organisation filled in');
    /* the first time: a trial read before anything is kept */
    await p.evaluate(() => { window.__INBOX = { available: true, connected: true, inbox: { status: 'connected', since: '2025-12-12', last_sync_at: null, catching_up: true, threads_seen: 0 }, skips: [], waiting: 0, touchpoints: 0 }; const S = window.w378.state(); S.inbox = null; S.org = false; S.orgName = ''; location.hash = '#crm'; });
    await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#crm/today'; });
    await p.waitForSelector('#w378 [data-w378trial]', { timeout: 8000 }).catch(() => {});
    ok(/Nothing has been read yet/.test(await T()), tag + ': a new connection says nothing has been read');
    await p.click('#w378 [data-w378trial]'); await p.waitForTimeout(700);
    ok(/2 of 5 threads would be kept/.test(await T()) && /Left out · only teammates on it/.test(await T()) && /Nothing was saved/.test(await T()), tag + ': Show me first lists what would be kept and why the rest is left out');
    ok(!/Press again to disconnect/.test(await T()), tag + ': an old Disconnect prompt does not linger');
    await shot('8_trial');
    await p.evaluate(() => { window.__INBOX = { available: false }; window.w378.state().inbox = null; location.hash = '#crm'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#crm/today'; }); await p.waitForTimeout(900);
    ok(!(await p.locator('#w378inbox').count()), tag + ': someone the inbox is not open to yet does not see the card');
    ok(f.errs ? f.errs.length === 0 : true, tag + ': no page errors');
    await f.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
