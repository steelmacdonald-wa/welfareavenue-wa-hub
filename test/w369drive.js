/* w369drive.js: Program Builder's look, the numbers, the milestone and the questions for Ask the Hub (wave369).
   node test/w369drive.js [outdir for screenshots]
   Two datasets through the same door (the pb_dashboard stub): demo data, and the worst realistic case (break-ui):
   one of everything, long labels, big counts, missing ratings, and an empty period. */
const path = require('path'); const fs = require('fs');
const { launch, fresh } = require('./boot');
const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const out = [];
function ok(name, cond, extra) { if (cond) { pass++; out.push('PASS ' + name); } else { fail++; out.push('FAIL ' + name + (extra ? ' :: ' + String(extra).slice(0, 500) : '')); } }
const DEMO = { people: { total: 266, age: { adult: 132, senior: 127, youth: 4, child: 2, young_adult: 1 }, sex: { man: 215, woman: 48, non_binary: 3 }, background: { non_indigenous: 240, indigenous: 16, unknown: 10 }, meal: { standard: 250, special: 16 } },
  volunteers: { responses: 82, overall: { excellent: 60, good: 18, fair: 3, poor: 1 }, again: { yes: 70, maybe: 10, not_now: 2 }, communication: { strongly_agree: 40, agree: 30, neutral: 8, disagree: 4 } },
  servings: [{ date: '2026-11-15', city: 'Montreal', tally: 108, meals: 120, confirmed: 18, responses: 9, meal_rating: 5, service_rating: 4.7 }, { date: '2026-11-29', city: 'Montreal', tally: 0, meals: null, planned: 90, confirmed: 22, responses: 6 }],
  ratings: { meal: 5, service: 4.7 }, needs: { food: 38, clothing: 22, hygiene: 16 }, barriers: { more_food: 19, language: 13 }, clothing: 240, conversations: 31, voices: [], history: { forms: true } };
const WORST = { people: { total: 1, age: { 'Middle Eastern (Arab /Persian)/North African/West or Central Asian (non European white)': 12840, senior: 1 }, sex: { man: 1 }, background: {}, meal: { special: 1 } },
  volunteers: { responses: 1, overall: { excellent: 1 }, again: { yes: 1 }, communication: {} },
  servings: [{ date: '2026-12-13', city: 'Montreal', tally: 1, meals: 1, confirmed: 1, responses: 1, meal_rating: null, service_rating: null }],
  ratings: {}, needs: { 'Immigration or newcomer help, papers, and somewhere to store belongings overnight': 1284 }, barriers: {}, clothing: 1, conversations: 1,
  voices: [], history: {} };
const BIG = JSON.parse(JSON.stringify(DEMO)); BIG.people.total = 128400; BIG.clothing = 1000000;
const EMPTY = { people: { total: 0, age: {}, sex: {}, background: {}, meal: {} }, volunteers: { responses: 0, overall: {}, again: {}, communication: {} }, servings: [], ratings: {}, needs: {}, barriers: {}, clothing: 0, conversations: 0, voices: [], history: {} };
const probe = () => {
  const sec = document.getElementById('programs'), body = sec && sec.querySelector('#pbBody');
  const tiles = body ? Array.from(body.querySelectorAll('.pb-tile')).map(t => ({ n: t.querySelector('b').textContent, l: t.querySelector('span').textContent, over: t.scrollWidth > t.clientWidth + 1 })) : [];
  const rows = body ? Array.from(body.querySelectorAll('.pb-row')).map(r => { const em = r.querySelector('em').getBoundingClientRect(), card = r.closest('.pb-card').getBoundingClientRect(); return em.right <= card.right + 0.5 && em.width > 4; }) : [];
  const ms = document.getElementById('w369ms');
  return { w: !!window.w369, cls: !!(sec && sec.classList.contains('w369')), tiles, rowsOk: rows.every(Boolean), rows: rows.length, ask: body ? body.querySelectorAll('[data-w369q]').length : 0,
    ms: ms ? { t: ms.textContent, in: ms.classList.contains('in') } : null, hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
    tabs: sec ? getComputedStyle(sec.querySelector('.pb-tabs')).display : '', hero: tiles.length ? getComputedStyle(body.querySelector('.pb-tile')).backgroundColor : '', errs: window.__w369errs || 0 };
};
(async () => {
  const browser = await launch();
  const shot = async (f, name) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await f.page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true }); } };
  const INIT = 'window.__w369errs = 0; window.addEventListener("error", function () { window.__w369errs++; });';
  /* ---- demo data, a computer ---- */
  let f = await fresh(browser, { who: 'admin', width: 1366, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: DEMO }, init: INIT });
  await f.page.waitForTimeout(1800);
  let s = await f.ev(probe);
  ok('the page takes the new look (segmented tabs, the lead tile in green)', s.w && s.cls && s.tabs === 'inline-flex' && /16, 63, 57/.test(s.hero), JSON.stringify({ tabs: s.tabs, hero: s.hero, w: s.w, cls: s.cls }));
  ok('the numbers land on their values, with separators', s.tiles.length === 9 && s.tiles[0].n === '266' && s.tiles[7].n === '240', JSON.stringify(s.tiles.map(t => t.n)));
  ok('four questions for Ask the Hub', s.ask === 4, s.ask);
  ok('a milestone shows once: 250 people counted', s.ms && /250/.test(s.ms.t) && /266/.test(s.ms.t) && s.ms.in, JSON.stringify(s.ms));
  ok('no page error, no sideways scroll', s.errs === 0 && !s.hscroll, JSON.stringify({ e: s.errs, h: s.hscroll }));
  await shot(f, '1-demo-1366');
  /* a repaint keeps the numbers and does not replay the milestone */
  await f.ev(() => { window.w298.load('dash'); });
  await f.page.waitForTimeout(900);
  s = await f.ev(probe);
  ok('after a repaint: same numbers, the questions still there, the milestone still shown', s.tiles[0].n === '266' && s.ask === 4 && s.ms && s.ms.in, JSON.stringify({ n: s.tiles[0] && s.tiles[0].n, ask: s.ask, ms: s.ms }));
  await f.page.click('#programs [data-w369x]'); await f.page.waitForTimeout(200);
  s = await f.ev(probe); ok('the milestone can be dismissed', !s.ms);
  await f.page.click('#programs [data-w369q="0"]'); await f.page.waitForTimeout(700);
  const asked = await f.ev(() => { const i = document.getElementById('w38in') || document.getElementById('wacInput'); const log = document.body.textContent; return { box: !!i, sent: /more men now than in October/.test(log) }; });
  ok('a question opens Ask the Hub and is sent', asked.box && asked.sent, JSON.stringify(asked));
  await f.close();
  /* the milestone is not shown twice to the same person */
  f = await fresh(browser, { who: 'admin', width: 1366, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: DEMO }, init: INIT + 'try { localStorage.setItem("wa369.ms.people", "250"); localStorage.setItem("wa369.ms.servings", "50"); localStorage.setItem("wa369.ms.answers", "50"); } catch (e) { }' });
  await f.page.waitForTimeout(1800); s = await f.ev(probe);
  ok('someone who saw the milestone does not see it again', !s.ms && s.tiles[0].n === '266', JSON.stringify(s.ms));
  await f.close();
  /* ---- the worst case ---- */
  for (const w of [1366, 390, 320]) {
    f = await fresh(browser, { who: 'admin', width: w, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: WORST }, init: INIT });
    await f.page.waitForTimeout(1800); s = await f.ev(probe);
    ok('worst case at ' + w + ': exactly one of each reads as one', /^person counted/.test(s.tiles[0].l) && /^serving held/.test(s.tiles[1].l) && /answer$/.test(s.tiles[4].l) && /item given/.test(s.tiles[7].l), JSON.stringify(s.tiles.map(t => t.l)));
    ok('worst case at ' + w + ': long labels wrap, the figures stay inside the card', s.rowsOk && s.rows > 0 && !s.tiles.some(t => t.over), JSON.stringify({ rows: s.rows, ok: s.rowsOk }));
    ok('worst case at ' + w + ': no sideways scroll, no error, no milestone for 1', !s.hscroll && s.errs === 0 && !s.ms, JSON.stringify({ h: s.hscroll, e: s.errs, ms: s.ms }));
    await shot(f, '2-worst-' + w); await f.close();
  }
  f = await fresh(browser, { who: 'admin', width: 390, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: BIG }, init: INIT });
  await f.page.waitForTimeout(1800); s = await f.ev(probe);
  ok('big counts on a phone: separators, nothing cut', s.tiles[0].n === '128,400' && s.tiles[7].n === '1,000,000' && !s.tiles.some(t => t.over) && !s.hscroll, JSON.stringify(s.tiles.map(t => t.n)));
  await shot(f, '3-big-390'); await f.close();
  f = await fresh(browser, { who: 'admin', width: 1366, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: EMPTY }, init: INIT });
  await f.page.waitForTimeout(1800); s = await f.ev(probe);
  ok('an empty period: zeros, no milestone, no error', s.tiles[0].n === '0' && !s.ms && s.errs === 0, JSON.stringify(s.tiles.map(t => t.n)));
  await shot(f, '4-empty'); await f.close();
  /* reduced motion: no counting, values there at once */
  f = await fresh(browser, { who: 'admin', width: 1366, hash: '#programs', rpcs: { wa_org_editor: true, pb_dashboard: DEMO }, init: INIT });
  await f.page.emulateMedia({ reducedMotion: 'reduce' }); await f.ev(() => { window.w298.load('dash'); }); await f.page.waitForTimeout(500);
  s = await f.ev(probe); ok('reduced motion: values without counting', s.tiles[0].n === '266');
  await f.close();
  await browser.close();
  console.log(out.join('\n')); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
