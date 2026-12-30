/* wave465: Home's Waiting on you card, several emails at once, recent files. CAND=<candidate> node test/w465drive.js [shots dir] */
const path = require('path');
const { launch, fresh, loadFixture } = require('./boot');
const SHOTS = process.argv[2] || null;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const ME = 'steel.macdonald@welfareavenue.com';
const M = (i, name, em, subj, when, p, extra) => Object.assign({ id: i, owner: ME, gmail_id: 'g' + i, thread_id: 't' + i, received_at: when, from_email: em, from_name: name, subject: subj, snippet: subj, reply_p: p, reply_state: null, team: null, team_state: null, skipped: false, state: 'sorted', label_id: null, label_name: null, labelled_at: null }, extra || {});
function fx() {
  const f = loadFixture();
  f.mybox_owners = [{ email: ME, name: 'Steel MacDonald', enabled: true, auto_sort: true, auto_label: true, days_back: 3, archive_labels: [], label_notes: {}, skip_senders: [], skip_words: [], labels: [], last_sort_at: '2026-09-25T19:50:00Z', last_error: null }];
  f.mybox_mail = [
    M(1, 'Lailaah Wilson', 'lailaah@moisson.example', 'January delivery schedule for the food bank', '2026-09-21T14:00:00Z', 0.92),
    M(2, 'Khadijah Banfield', 'khadijah@desta.example', 'Community kitchen dates for the fall', '2026-09-24T15:00:00Z', 0.88),
    M(3, 'Ahmed', 'ahmedfakhir@welfareavenue.com', 'Can you confirm the storage unit payment?', '2026-09-25T13:00:00Z', 0.95),
    M(4, 'Jillian Boyd', 'jillian@stfelix.example', 'Re: Meal Donation Inquiry', '2026-09-25T17:00:00Z', 0.81),
    M(5, 'Shima', 'shima@welfareavenue.com', 'Survey questions for Sunday', '2026-09-25T18:00:00Z', 0.74),
    M(6, 'A newsletter person', 'hello@vendor.example', 'Quick question about your tools', '2026-09-25T18:30:00Z', 0.6),
    M(7, 'Depotium', 'billing@depotium.example', 'Rental invoice', '2026-09-24T12:00:00Z', 0.2, { team: 'finance' }),
    M(8, 'CABM', 'info@cabm.example', 'New volunteer applicant', '2026-09-24T11:00:00Z', 0.1, { team: 'hr' })];
  return f;
}
const INIT = `window.__CALLS=[]; window.__WA_INVOKE=function(n,o){ var b=(o&&o.body)||{}; window.__CALLS.push(n+':'+b.action+':'+(b.gmail_id||'')+':'+(b.what||''));
  if(n==='hub-connect'&&b.action==='drive_recent') return {data:{files:[{name:'FY27 budget, working copy',webViewLink:'https://docs.google.com/x1',modifiedTime:'2026-09-25T12:00:00Z'},{name:'Board meeting deck, Q4',webViewLink:'https://docs.google.com/x2',modifiedTime:'2026-09-24T12:00:00Z'},{name:'Gift Basket Drive sponsor list',webViewLink:'https://docs.google.com/x3',modifiedTime:'2026-09-22T12:00:00Z'}]},error:null};
  if(n==='mybox'&&b.action==='status') return {data:{ok:true},error:null};
  return {data:{ok:true},error:null}; };`;
(async () => {
  const browser = await launch();
  for (const W of [1366, 390]) {
    const tag = W < 700 ? 'phone' : 'desk';
    const f = await fresh(browser, { who: 'admin', width: W, height: W < 700 ? 844 : 1000, hash: '#mypage', fixture: fx(), init: INIT, wait: 5500 });
    const p = f.page;
    await p.waitForSelector('#w170card .w465hd', { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const s = await f.ev(() => { const c = document.getElementById('w170card'), a = document.getElementById('w272apps'), n = document.getElementById('w272next'); const r = e => e ? e.getBoundingClientRect() : null;
      const rows = c ? [...c.querySelectorAll('.w465row')] : [];
      return { card: !!c, title: c && c.querySelector('h3') ? c.querySelector('h3').textContent : '', n: c && c.querySelector('.w465hd .n') ? c.querySelector('.w465hd .n').textContent : '', names: rows.map(x => x.querySelector('b').textContent), late: rows.map(x => x.querySelector('.t').textContent),
        cr: r(c), ar: r(a), nr: r(n), files: c ? c.querySelectorAll('.w465file').length : 0, wide: document.documentElement.scrollWidth <= window.innerWidth, clip: rows.every(x => x.scrollWidth <= x.clientWidth + 1) }; });
    ok(s.card && /Waiting on you/i.test(s.title), tag + ': Home has the Waiting on you card');
    ok(s.n === '5', tag + ': it counts five waiting, the 0.6 one left out (' + s.n + ')');
    ok(s.names.length === 3 && s.names[0] === 'Lailaah Wilson' && s.names.indexOf('Ahmed') < 0, tag + ': the three shown are outside contacts first (' + s.names.join(', ') + ')');
    ok(/waiting 4 days/.test(s.late[0] || ''), tag + ': the oldest says how long it has waited (' + s.late.join(' | ') + ')');
    ok(s.files === 3, tag + ': three recent files');
    if (W >= 901) { ok(s.ar && s.cr && s.nr && s.cr.left >= s.nr.right - 2 && s.cr.bottom <= s.ar.top + 2, tag + ': the card sits beside Up next and above the apps'); }
    else ok(s.ar && s.cr && s.cr.top < s.ar.top, tag + ': the card comes before the apps');
    ok(s.wide && s.clip, tag + ': nothing scrolls sideways or spills');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w465_' + tag + '_home.png'), fullPage: W < 700 });
    await p.click('#w170card .w465row');
    await p.waitForTimeout(1800);
    const o = await f.ev(() => ({ on: !!document.querySelector('#w170sheet.on'), sel: (document.querySelector('#w170sheet .w170it.on') || { getAttribute() { return ''; } }).getAttribute('data-w170sel'), hash: location.hash, main: ((document.querySelector('#w170sheet .w170main') || {}).innerText || '').slice(0, 80) }));
    ok(o.on && (o.sel === 'g1' || /Lailaah|January/.test(o.main)), tag + ': a press opens the inbox on that email (' + (o.sel || o.main.replace(/\s+/g, ' ')) + ')');
    if (W < 700) { await f.ev(() => { const b = document.querySelector('#w170sheet [data-w170back]'); if (b) b.click(); }); await p.waitForTimeout(500); }
    const bar = await f.ev(() => (document.querySelector('#w170sheet .w465bar') || {}).innerText || '');
    ok(/5 waiting/.test(bar) && /Select several/.test(bar), tag + ': the list offers Select several (' + bar.replace(/\s+/g, ' ') + ')');
    await p.click('#w170sheet [data-w465multi="1"]'); await p.waitForTimeout(300);
    await p.click('#w170sheet [data-w465pick="g5"]'); await p.waitForTimeout(200);
    await p.click('#w170sheet [data-w465pick="g3"]'); await p.waitForTimeout(200);
    const b2 = await f.ev(() => (document.querySelector('#w170sheet .w465bar') || {}).innerText || '');
    ok(/2 selected/.test(b2) && /No reply needed/.test(b2), tag + ': two picked, the action is No reply needed');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'w465_' + tag + '_select.png') });
    await p.click('#w170sheet [data-w465go]'); await p.waitForTimeout(1500);
    const d = await f.ev(() => ({ calls: window.__CALLS.filter(c => /^mybox:done:/.test(c)), left: document.querySelectorAll('#w170sheet .w170list .w170it').length, multi: !!document.querySelector('#w170sheet .w465bar.on') }));
    ok(d.calls.length === 2 && d.calls.every(c => /reply_dismiss$/.test(c)), tag + ': both were marked in one go (' + d.calls.join(' ') + ')');
    ok(d.left === 3 && !d.multi, tag + ': three are left and picking is over');
    await f.ev(() => { const b = document.querySelector('#w170sheet [data-w170tab="team"]'); if (b) b.click(); }); await p.waitForTimeout(600);
    const t = await f.ev(() => (document.querySelector('#w170sheet .w465bar') || {}).innerText || '');
    ok(/2 waiting/.test(t), tag + ': the For a team list has the same bar');
    await f.ev(() => { const x = document.querySelector('#w170sheet .w170xb') || document.querySelector('#w170sheet [data-w170x]'); if (x) x.click(); }); await p.waitForTimeout(900);
    const h = await f.ev(() => { const c = document.getElementById('w170card'); return c && c.querySelector('.w465hd .n') ? c.querySelector('.w465hd .n').textContent : ''; });
    ok(h === '3', tag + ': Home now counts three (' + h + ')');
    ok(f.errs.length === 0, tag + ': no page errors' + (f.errs.length ? ' ' + f.errs[0] : ''));
    await f.close();
  }
  await browser.close();
  console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
})();
