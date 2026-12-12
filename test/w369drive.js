/* w369drive.js: wave369, keyword replies in the Content Studio (#studio/flows). A publisher: the Inbox tab, the numbers,
   Sending (Off by default, Test needs a test account, Live asks first), Meta's limit note, a flow (keywords, the message,
   On/Off, the counts), New flow saved through wa369_flow_save and never turned on by saving, Turn on and Remove through
   their functions, Try a comment and Check now through social-flows, what happened. A marketing member: writes flows,
   edits only the ones that are off, no switches. Someone outside marketing: nothing. A phone: no sideways scroll.
   Uses test/boot.js. CAND=build/candidate.html node test/w369drive.js */
const { launch, fresh, loadFixture } = require('./boot');
let pass = 0, fail = 0; const out = [];
function ok(name, cond, extra) { if (cond) { pass++; out.push('PASS ' + name); } else { fail++; out.push('FAIL ' + name + (extra !== undefined ? ' :: ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 700) : '')); } }
const at = (d, t) => new Date(d + 'T' + (t || '12:00') + ':00-04:00').toISOString();
function fx(mode) {
  const f = loadFixture();
  (f.hub_access_profiles || []).forEach(p => { p.pages = p.pages || {}; p.pages.studio = ({ marketing: 'all', fundraising: 'all', executive: 'all', admin: 'all', board: 'none' })[p.key] || 'lead'; });
  f.content_posts = []; f.content_tags = []; f.content_snippets = []; f.content_slots = []; f.short_link_clicks = []; f.social_comments = []; f.social_threads = []; f.social_messages = [];
  f.short_links = [{ id: 3, code: 'basket', label: 'Gift basket drive', url: 'https://welfareavenue.com/gift-basket-drive/', active: true, created_at: at('2026-09-01') }];
  f.social_posts = [
    { id: 1, platform: 'instagram', external_id: 'm1', url: 'https://instagram.com/p/1', kind: 'reel', caption: 'Build a basket for a family this December', published_at: at('2026-09-20'), reach: 900, views: 1200, likes: 80, comments: 5, shares: 2, saves: 3, engagement: 90 },
    { id: 2, platform: 'facebook', external_id: 'f1', url: 'https://facebook.com/1', kind: 'post', caption: 'A Facebook post', published_at: at('2026-09-21'), reach: 100, views: 100, likes: 1, comments: 0, shares: 0, saves: 0, engagement: 1 }
  ];
  f.social_flows = [
    { id: 5, name: 'Basket link', platform: 'instagram', keywords: ['basket', 'panier'], match: 'word', media_external_id: 'm1', media_label: 'Build a basket for a family this December', dm_text: 'Thanks {handle}! Build a basket here: https://hub.welfareavenue.com/l/basket', public_reply: 'Sent! Check your messages.', active: true, active_since: at('2026-09-22'), archived_at: null, created_by: 'joy.dumansi@welfareavenue.com', created_at: at('2026-09-21'), updated_at: at('2026-09-22') },
    { id: 6, name: 'Volunteer sign-up', platform: 'instagram', keywords: ['volunteer'], match: 'exact', media_external_id: null, media_label: null, dm_text: 'Here is how to volunteer with us.', public_reply: null, active: false, active_since: null, archived_at: null, created_by: 'joy.dumansi@welfareavenue.com', created_at: at('2026-09-23'), updated_at: at('2026-09-23') },
    { id: 7, name: 'An archived flow', platform: 'instagram', keywords: ['old'], match: 'word', media_external_id: null, media_label: null, dm_text: 'An old message.', public_reply: null, active: false, active_since: null, archived_at: at('2026-09-10'), created_at: at('2026-09-01'), updated_at: at('2026-09-10') }
  ];
  f.social_flow_runs = [
    { id: 1, flow_id: 5, media_external_id: 'm1', author_handle: 'mayalee', keyword: 'basket', status: 'sent', public_replied: true, error: null, source: 'webhook', created_at: at('2026-09-25', '15:00'), sent_at: at('2026-09-25', '15:00') },
    { id: 2, flow_id: 5, media_external_id: 'm1', author_handle: 'jeantremblay', keyword: 'panier', status: 'failed', public_replied: false, error: 'Meta only lets us message people with a role on our Meta app until it approves Advanced Access. (code 10)', source: 'scan', created_at: at('2026-09-25', '14:00'), sent_at: null },
    { id: 3, flow_id: 5, media_external_id: 'm1', author_handle: 'samir', keyword: 'basket', status: 'held', public_replied: false, error: null, source: 'webhook', created_at: at('2026-09-24', '10:00'), sent_at: null }
  ];
  f.hub_settings = (f.hub_settings || []).filter(r => ['content_studio', 'studio_dm_sync', 'studio_flows'].indexOf(r.key) < 0).concat([
    { key: 'content_studio', value: { goals: {}, tz: 'America/Toronto' }, updated_at: '2026-09-20T00:00:00Z' },
    { key: 'studio_dm_sync', value: { at: at('2026-09-25', '15:55'), result: { facebook: { conversations: 1, added: 0 }, instagram: { conversations: 1, added: 0, limited: 'partial' } } }, updated_at: '2026-09-25T19:55:00Z' },
    { key: 'studio_flows', value: { mode: mode || 'off', test_handles: mode === 'test' ? ['steelmacdonald'] : [], hourly_cap: 100 }, updated_at: '2026-09-25T19:55:00Z' }
  ]);
  return f;
}
const INIT = `
  window.__CONFIRMS = []; window.confirm = function (m) { window.__CONFIRMS.push(String(m)); return true; };
  try { localStorage.setItem('wa84tour', '1'); localStorage.setItem('wa262.seen', '1'); } catch (e) {}
  window.__CALLS = [];
  window.__WA_INVOKE = function (name, opts) { var b = (opts && opts.body) || {}; window.__CALLS.push([name, b]);
    if (name === 'social-flows' && b.action === 'try') return { data: /basket/i.test(b.text || '') ? { ok: true, mode: 'off', read_as: 'basket please', match: { id: 5, name: 'Basket link', keyword: 'basket', active: true, dm_text: 'Thanks {handle}! Build a basket here: https://hub.welfareavenue.com/l/basket', public_reply: null } } : { ok: true, mode: 'off', match: null }, error: null };
    if (name === 'social-flows' && b.action === 'scan') return { data: { ok: true, mode: 'test', flows: 1, checked: 2, results: { sent: 1, 'no keyword': 1 } }, error: null };
    if (name === 'social-connect') return { data: { ok: true, meta: {}, apps: {} }, error: null };
    return { data: { ok: true }, error: null }; };
  window.__REC = function () {
    if (window.__RECON || typeof db === 'undefined') return; window.__RECON = true; window.__R = [];
    var orpc = db.rpc.bind(db);
    db.rpc = function (n, a) { if (/^wa369_/.test(n)) window.__R.push([n, a === undefined ? null : JSON.parse(JSON.stringify(a))]); return orpc(n, a); };
  };`;
const HOST = () => { const h = document.getElementById('w225host'); return h ? h.innerText.replace(/\s+/g, ' ').trim() : null; };
const click = sel => { const a = document.querySelector('#w225host ' + sel); if (a) a.click(); return !!a; };
const RPC = n => (window.__R || []).filter(r => r[0] === n);

(async () => {
  const browser = await launch();
  /* 1. an admin (a publisher), Sending off */
  {
    const f = await fresh(browser, { who: 'admin', width: 1366, hash: '#studio/flows', fixture: fx('off'), rpcs: { wa225_publisher: true, wa225_marketing: true, wa_org_editor: true, wa369_flow_save: { id: 9 }, wa369_flow_set: { id: 6 }, wa369_flow_archive: { id: 6, archived: true }, wa369_flows_mode: { mode: 'test' } }, init: INIT, wait: 5000 });
    const p = f.page; await f.ev(() => window.__REC());
    let t = await f.ev(HOST);
    const body = await f.ev(() => document.body.innerText);
    ok('the page: the heading and the Inbox tab', /Keyword replies/.test(body) && !!(await f.ev(() => { const a = document.querySelector('#w306tabs a[href="#studio/flows"], #w306tabs a[data-h="#studio/flows"]'); return a || Array.from(document.querySelectorAll('#w306tabs a')).some(x => /Keyword replies/.test(x.textContent)); })), body.slice(0, 300));
    ok('the numbers: Sending Off, one flow on, 1 sent, 1 did not send', /Off Sending/i.test(t) && /1 flow on/i.test(t) && /1 messages sent, 7 days/i.test(t) && /1 did not send, 7 days/i.test(t), t && t.slice(0, 400));
    ok('Meta’s limit is said plainly, with the way to Connections', /Meta is still limiting/.test(t) && /Advanced Access/.test(t) && !!(await f.ev(() => document.querySelector('#w369limit [data-w225go="#studio/connections"]'))));
    ok('the flow: keywords, the message, the post, the public reply, On', /Basket link On/.test(t) && /basket panier/.test(t) && /Build a basket here/.test(t) && /One post: Build a basket/.test(t) && /Public reply: Sent! Check your messages\./.test(t), t && t.slice(400, 1100));
    ok('the second flow is Off and the archived one is not listed', /Volunteer sign-up Off/.test(t) && !/An archived flow/.test(t));
    ok('what happened: sent with the public reply, held, and Meta’s reason for the one that failed', /@mayalee commented .basket. · Basket link · public reply posted Sent/.test(t) && /@samir.*Held \(test\)/.test(t) && /@jeantremblay.*Did not send.*role on our Meta app/.test(t), t && t.slice(-900));
    ok('never the word AI', !/\bAI\b/.test(t));
    /* Sending */
    await f.ev(click, '[data-w369mode="test"]'); await p.waitForTimeout(500);
    ok('Test without a test account is refused', (await f.ev(RPC, 'wa369_flows_mode')).length === 0);
    await f.ev(() => { const i = document.querySelector('#w225host [data-w369handles]'); i.value = '@steelmacdonald, ian.o'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await f.ev(click, '[data-w369mode="test"]'); await p.waitForTimeout(700);
    let m = await f.ev(RPC, 'wa369_flows_mode');
    ok('Test saves the mode with the test accounts, @ taken off', m.length === 1 && m[0][1].p_mode === 'test' && JSON.stringify(m[0][1].p_handles) === JSON.stringify(['steelmacdonald', 'ian.o']), m);
    await f.ev(click, '[data-w369mode="live"]'); await p.waitForTimeout(700);
    m = await f.ev(RPC, 'wa369_flows_mode');
    const conf = await f.ev(() => window.__CONFIRMS);
    ok('Live asks first, then saves', conf.some(c => /Turn Sending to Live/.test(c)) && m.some(x => x[1].p_mode === 'live'), { conf, m });
    /* a new flow */
    await f.ev(click, '[data-w369new]'); await p.waitForTimeout(400);
    ok('New flow opens the form with the Instagram post only', !!(await f.ev(() => document.getElementById('w369editor'))) && (await f.ev(() => Array.from(document.querySelectorAll('#w369post option')).map(o => o.textContent))).join('|').indexOf('Facebook') < 0 && (await f.ev(() => document.querySelectorAll('#w369post option').length)) === 2);
    await f.ev(click, '[data-w369save]'); await p.waitForTimeout(300);
    ok('an empty form is not saved', (await f.ev(RPC, 'wa369_flow_save')).length === 0);
    await f.ev(() => {
      const set = (id, v, ev) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
      set('w369name', 'Flag football'); set('w369keys', 'Football, #Équipe ; play'); set('w369post', 'm1', 'change'); set('w369dm', 'Here is the sign-up:');
      const s = document.querySelector('#w225host [data-w369link]'); s.value = 'basket'; s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await p.waitForTimeout(300);
    ok('Add a short link puts the Hub link in the message and counts it', (await f.ev(() => document.getElementById('w369dm').value)) === 'Here is the sign-up: https://hub.welfareavenue.com/l/basket' && /59 of 900/.test(await f.ev(() => document.getElementById('w369count').textContent)), await f.ev(() => document.getElementById('w369count').textContent));
    await f.ev(click, '[data-w369save]'); await p.waitForTimeout(900);
    const sv = await f.ev(RPC, 'wa369_flow_save');
    ok('Save sends the flow through wa369_flow_save (keywords split, the post and its label), with nothing about turning it on', sv.length === 1 && sv[0][1].p.name === 'Flag football' && JSON.stringify(sv[0][1].p.keywords) === JSON.stringify(['Football', '#Équipe', 'play']) && sv[0][1].p.media_external_id === 'm1' && /Build a basket/.test(sv[0][1].p.media_label) && /l\/basket$/.test(sv[0][1].p.dm_text) && !('active' in sv[0][1].p), sv);
    ok('the form closes after saving', !(await f.ev(() => document.getElementById('w369editor'))));
    /* on, off, remove */
    await f.ev(click, '[data-w369on="6|1"]'); await p.waitForTimeout(700);
    let on = await f.ev(RPC, 'wa369_flow_set');
    ok('Turn on goes through wa369_flow_set', on.length === 1 && on[0][1].p_id === 6 && on[0][1].p_active === true, on);
    await f.ev(click, '[data-w369on="5|0"]'); await p.waitForTimeout(700);
    on = await f.ev(RPC, 'wa369_flow_set');
    ok('Pause goes through wa369_flow_set', on.some(x => x[1].p_id === 5 && x[1].p_active === false), on);
    await f.ev(click, '[data-w369arch="6"]'); await p.waitForTimeout(700);
    ok('Remove asks first and goes through wa369_flow_archive', (await f.ev(() => window.__CONFIRMS)).some(c => /Remove .Volunteer sign-up/.test(c)) && (await f.ev(RPC, 'wa369_flow_archive')).some(x => x[1].p_id === 6));
    /* try and check */
    await f.ev(() => { const i = document.querySelector('#w225host [data-w369try]'); i.value = 'Basket please!'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await f.ev(click, '[data-w369trygo]'); await p.waitForTimeout(700);
    t = await f.ev(HOST);
    ok('Try a comment asks social-flows and names the flow, saying Sending is off', (await f.ev(() => (window.__CALLS || []).some(c => c[0] === 'social-flows' && c[1].action === 'try' && c[1].text === 'Basket please!'))) && /“Basket link” answers this comment \(keyword: basket\)/.test(t) && /Sending is off, so nothing would go/.test(t), t && t.slice(-1200, -500));
    await f.ev(() => { const i = document.querySelector('#w225host [data-w369try]'); i.value = 'Great work!'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await f.ev(click, '[data-w369trygo]'); await p.waitForTimeout(700);
    ok('a comment with no keyword: no flow answers', /No flow answers this comment/.test(await f.ev(HOST)));
    await f.ev(click, '[data-w369scan]'); await p.waitForTimeout(700);
    ok('Check now asks social-flows to scan', await f.ev(() => (window.__CALLS || []).some(c => c[0] === 'social-flows' && c[1].action === 'scan')));
    ok('no page errors (admin)', f.errs.length === 0, f.errs);
    await f.close();
  }
  /* 2. a marketing member: writes flows, edits the one that is off, no switches */
  {
    const f = await fresh(browser, { who: 'plain', width: 1366, hash: '#studio/flows', fixture: fx('test'), rpcs: { wa225_publisher: false, wa225_marketing: true }, init: INIT, wait: 5000 });
    const t = await f.ev(HOST);
    ok('a member sees Sending (Test) but no switch, no test accounts box', /Test Sending/i.test(t) && /A marketing lead or an admin turns Sending on and off/.test(t) && !(await f.ev(() => document.querySelector('#w225host [data-w369mode]'))) && !(await f.ev(() => document.querySelector('#w225host [data-w369handles]'))), t && t.slice(0, 500));
    ok('on Test the held count shows', /1 held on Test/.test(t), t && t.slice(0, 400));
    ok('a member: New flow yes; Edit only on the flow that is off; no Turn on, Pause or Remove', !!(await f.ev(() => document.querySelector('#w225host [data-w369new]'))) && !!(await f.ev(() => document.querySelector('#w225host [data-w369edit="6"]'))) && !(await f.ev(() => document.querySelector('#w225host [data-w369edit="5"]'))) && !(await f.ev(() => document.querySelector('#w225host [data-w369on]'))) && !(await f.ev(() => document.querySelector('#w225host [data-w369arch]'))));
    ok('the flow that is on says who changes it', /On: a marketing lead or an admin changes it/.test(t));
    await f.ev(click, '[data-w369edit="6"]'); await f.page.waitForTimeout(400);
    ok('Edit fills the form', (await f.ev(() => document.getElementById('w369name').value)) === 'Volunteer sign-up' && (await f.ev(() => document.getElementById('w369keys').value)) === 'volunteer' && (await f.ev(() => document.getElementById('w369match').value)) === 'exact');
    ok('no page errors (member)', f.errs.length === 0, f.errs);
    await f.close();
  }
  /* 3. staff outside marketing */
  {
    const f = await fresh(browser, { who: 'admin', width: 1366, hash: '#studio/flows', fixture: fx('off'), rpcs: { wa225_publisher: false, wa225_marketing: false }, init: INIT, wait: 5000 });
    const t = await f.ev(HOST);
    ok('outside marketing: no flows, no messages shown', /Keyword replies are for the marketing team and admins/.test(t) && !/Build a basket here/.test(t), t && t.slice(0, 300));
    await f.close();
  }
  /* 4. a phone */
  {
    const f = await fresh(browser, { who: 'admin', width: 390, hash: '#studio/flows', fixture: fx('off'), rpcs: { wa225_publisher: true, wa225_marketing: true }, init: INIT, wait: 5000 });
    await f.ev(click, '[data-w369new]'); await f.page.waitForTimeout(400);
    const w = await f.ev(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    ok('phone: no sideways scroll, with the form open', w.sw <= w.cw + 1, w);
    ok('no page errors (phone)', f.errs.length === 0, f.errs);
    await f.close();
  }
  console.log(out.join('\n'));
  console.log('w369drive: ' + pass + ' passed, ' + fail + ' failed');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
