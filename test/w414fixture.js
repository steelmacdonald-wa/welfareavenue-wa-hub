/* w414fixture.js (wave414): test/w207fixture.js plus the live numbers on the goals, and what wa414_numbers() answers
   (a small catalogue, with one number the Hub cannot count yet). const { build, numbers, MV } = require('./w414fixture'); */
const { build: build207 } = require('./w207fixture');
const CAT = [
  { key: 'meals_fy', label: 'Meals served this year', unit: 'meals', grp: 'Meals and servings', source: 'Servings, the Program Manager and the tally', how: 'Team leaders count meals after each serving.', period: 'fy', sort: 10 },
  { key: 'servings_fy', label: 'Servings held this year', unit: 'servings', grp: 'Meals and servings', source: 'The Program Manager', how: 'Servings held since Oct 1, cancelled ones left out.', period: 'fy', sort: 20 },
  { key: 'donors_fy', label: 'Donors this year', unit: 'donors', grp: 'Fundraising', source: 'The CRM', how: 'People with at least one gift since Oct 1.', period: 'fy', sort: 310 },
  { key: 'raised_fy', label: 'Raised this year', unit: '$', grp: 'Fundraising', source: 'The CRM and the Fundraising app', how: 'Gifts since Oct 1, refunds taken off.', period: 'fy', sort: 300 },
  { key: 'ig_followers', label: 'Instagram followers', unit: 'followers', grp: 'Community and reach', source: 'Instagram', how: 'The latest daily count.', period: 'now', sort: 400 },
  { key: 'email_openers', label: 'People who opened an email', unit: 'people', grp: 'Community and reach', source: 'Email', how: 'People who opened at least one email in 90 days.', period: '90d', sort: 410 }
];
const VALS = { meals_fy: { v: 259 }, servings_fy: { v: 10 }, donors_fy: { v: 4 }, raised_fy: { v: 499.68 }, ig_followers: { v: 1341, prev: 1335 }, email_openers: { v: null, tracked: false } };
function build(o) {
  const fx = build207(o), now = '2026-12-18T14:00:00+00:00';
  const M = (id, goal, key, target, head, sort) => { const c = CAT.find(x => x.key === key); return { id, goal_id: goal, key, label: c.label, unit: c.unit, source: c.source, target_fy27: target, is_headline: head, sort, created_at: now, updated_at: now, archived_at: null }; };
  fx.goal_measures = [M(901, 101, 'meals_fy', 3000, true, 1), M(902, 101, 'servings_fy', null, false, 2), M(903, 104, 'raised_fy', 25000, true, 1)];
  return fx;
}
function numbers(asOf) {
  const n = {}; CAT.forEach(c => { n[c.key] = Object.assign({ note: c.how }, VALS[c.key]); });
  return { as_of: asOf || '2026-12-18T14:58:00+00:00', fy: 'FY27', fy_start: '2026-10-01', numbers: n, catalog: CAT };
}
function MV(asOf) { const m = { _as_of: asOf || '2026-12-18T14:58:00+00:00' }; ['meals_fy', 'servings_fy', 'raised_fy'].forEach(k => { m[k] = Object.assign({ note: CAT.find(c => c.key === k).how }, VALS[k]); }); return m; }
module.exports = { build, numbers, MV, CAT, VALS };
