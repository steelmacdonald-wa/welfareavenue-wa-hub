/* wave464: teammates' faces on a contact's touchpoints, and the External kind. CAND=<candidate> node test/w464drive.js [shots dir] */
const fs = require('fs'), path = require('path');
const { launch, fresh, loadFixture } = require('./boot');
const SHOTS = process.argv[2] || null, FACES = process.env.FACES || '';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const T = (id, by, when, subj, sum, src) => ({ id, contact_id: 9001, partner_id: null, kind: 'email', channel: 'email', direction: 'out', subject: subj, summary: sum, body: null, occurred_at: when, source: src || 'gmail', source_ref: 'k' + id, meta: {}, created_by: by, created_at: when });
function fx() {
  const f = loadFixture();
  const set = (name, email, photo) => { let m = f.team_members.filter(x => x.name.split(' ')[0] === name)[0]; if (!m) { m = { id: 900 + f.team_members.length, name, department: 'opsmtl', role: 'Operations', active: true }; f.team_members.push(m); } m.email = email; m.avatar_url = photo ? 'https://faces.test/' + photo + '.png' : null; return m; };
  set('Ahmed', 'ahmedfakhir@welfareavenue.com', 'ahmed'); set('Adelina', 'adelina.yordanova@welfareavenue.com', 'adelina'); set('Ibrahim', 'ibrahim.saoud@welfareavenue.com', 'ibrahim'); set('Mary', 'marydilusha.celestine@welfareavenue.com', null);
  const C = { id: 9001, full_name: 'Andres Villate', first_name: 'Andres', last_name: 'Villate', emails: ['andres@example.org'], primary_email: 'andres@example.org', phones: [], kinds: ['volunteer'], tags: [], source: 'hub', created_at: '2026-08-01T12:00:00Z', merged_into: null };
  const X = { id: 9002, full_name: 'Romain Lefebvre', first_name: 'Romain', last_name: 'Lefebvre', emails: ['romain@vendor.example'], primary_email: 'romain@vendor.example', phones: [], kinds: ['external'], tags: ['external contact'], source: 'inbox', created_at: '2026-09-01T12:00:00Z', merged_into: null };
  f.crm_contacts_v = [C, X]; f.crm_contacts = [C, X];
  f.crm_interactions = [
    T(1, 'ahmedfakhir@welfareavenue.com', '2026-09-23T15:00:00Z', 'Volunteering Recognition Letter', 'Ahmed sent Andres a copy of his volunteering recognition letter.'),
    T(2, 'adelina.yordanova@welfareavenue.com', '2026-09-11T15:00:00Z', 'Team Leader & Driver Itinerary', 'Team leader and driver itinerary for the 13 September serving was sent out.'),
    T(3, 'ibrahim.saoud@welfareavenue.com', '2026-08-13T15:00:00Z', 'Team Leader & Driver Itinerary', 'Team leader and driver itinerary for the 15 August serving was sent out, and a driver confirmed.'),
    T(4, 'marydilusha.celestine@welfareavenue.com', '2026-08-02T15:00:00Z', 'A reminder for your next serving', null),
    T(5, 'info@welfareavenue.com', '2026-07-20T15:00:00Z', 'Re: Demande de bénévolat', 'Reply to a volunteering request with the ways to get involved.'),
    Object.assign(T(6, 'steel.macdonald@welfareavenue.com', '2026-07-02T15:00:00Z', null, null, 'hub'), { kind: 'call', body: 'Called to thank him for driving all summer.' })];
  return f;
}
const routes = async p => { await p.route('https://faces.test/**', r => { const fp = path.join(FACES, r.request().url().split('/').pop()); return fs.existsSync(fp) ? r.fulfill({ contentType: 'image/png', body: fs.readFileSync(fp) }) : r.abort(); }); };
(async () => {
  const browser = await launch();
  for (const W of [1366, 390]) {
    const tag = W < 700 ? 'phone' : 'desk';
    const f = await fresh(browser, { who: 'admin', width: W, height: W < 700 ? 844 : 1000, hash: '#crm/c/9001', fixture: fx(), beforeGoto: routes });
    const p = f.page;
    await p.waitForSelector('#w152sheet .w394who', { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const s = await f.ev(() => { const rows = [...document.querySelectorAll('#w152sheet .w394who .w394wp')];
      return { n: rows.length, links: rows.filter(r => r.tagName === 'A').map(r => r.getAttribute('href')), names: rows.map(r => r.querySelector('b').textContent), imgs: rows.filter(r => { const i = r.querySelector('img.w464ph'); return i && i.complete && i.naturalWidth > 0; }).length, inis: rows.filter(r => r.querySelector('.w394ini')).length, wide: document.documentElement.scrollWidth <= window.innerWidth,
        clip: rows.every(r => r.scrollWidth <= r.clientWidth + 1) }; });
    ok(s.n === 6, tag + ': six teammates listed (' + s.names.join(', ') + ')');
    ok(s.links.length === 5 && s.links.every(h => /^#person\/\d+$/.test(h)), tag + ': the five on the roster open a profile (' + s.links.join(' ') + ')');
    ok(s.imgs === 3, tag + ': three photos loaded'); ok(s.inis === 3, tag + ': the others show an initial');
    ok(s.names.indexOf('Info') >= 0 && s.links.length < s.n, tag + ': info@ is listed but not a link');
    ok(s.wide && s.clip, tag + ': nothing scrolls sideways or spills');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w464_' + tag + '_overview.png') });
    await f.ev(() => { const b = document.querySelector('#w152sheet [data-w394tab="timeline"]'); if (b) b.click(); });
    await p.waitForTimeout(900);
    const t = await f.ev(() => { const by = [...document.querySelectorAll('#w152sheet .w394tl .by')]; return { rows: by.length, faces: by.filter(b => b.querySelector('a.w464by')).length, txt: by.map(b => b.innerText.replace(/\s+/g, ' ').trim()).slice(0, 6) }; });
    ok(t.faces === 5, tag + ': five touchpoints carry a teammate (' + t.faces + ' of ' + t.rows + ')');
    console.log('     ' + t.txt.join(' | '));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w464_' + tag + '_timeline.png') });
    await f.ev(() => { const b = document.querySelector('#w152sheet [data-w394tab="overview"]'); if (b) b.click(); });
    await p.waitForTimeout(500);
    await p.click('#w152sheet .w394who a.w464wp');
    await p.waitForTimeout(1500);
    const g = await f.ev(() => ({ hash: location.hash, sheet: (document.getElementById('w152sheet') || { style: {} }).style.display, person: !!document.querySelector('#person.active, .tab-content.active#person, [id="person"].active') }));
    ok(/^#person\/\d+$/.test(g.hash) && g.sheet === 'none', tag + ': a press opens the profile and closes the card (' + g.hash + ', sheet ' + g.sheet + ')');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w464_' + tag + '_profile.png') });
    await f.hash('#crm', 1800);
    const k = await f.ev(() => { const chips = [...document.querySelectorAll('#crm button, #crm .chip')].map(b => b.textContent.replace(/\s+/g, ' ').trim()).filter(x => /^External/.test(x)); return { chips, row: /External/.test((document.getElementById('crm') || {}).innerText || '') }; });
    ok(k.chips.length >= 1, tag + ': an External chip is on the Contacts page (' + k.chips.join(',') + ')');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w464_' + tag + '_list.png') });
    ok(f.errs.length === 0, tag + ': no page errors' + (f.errs.length ? ' ' + f.errs[0] : ''));
    await f.close();
  }
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
})();
