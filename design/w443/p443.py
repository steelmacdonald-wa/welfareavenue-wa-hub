import json
s=open('c442.html').read()
E=[
# fast dates
("<script>\n  const SUPABASE_URL =","""<script>
  /* wave442: one date formatter per style, kept and reused. The browser builds a new one for every date otherwise, and a start formats thousands. */
  (function () {
    var K = {}, P = Date.prototype, D = P.toLocaleDateString, T = P.toLocaleTimeString;
    function get(l, o) { var k = (l === undefined ? '' : String(l)) + '|' + (o ? JSON.stringify(o) : ''); return K[k] || (K[k] = new Intl.DateTimeFormat(l, o)); }
    P.toLocaleDateString = function (l, o) {
      if (isNaN(this) || (o && (o.timeStyle || !(o.weekday || o.year || o.month || o.day || o.dateStyle)))) return D.apply(this, arguments);
      return get(l, o || undefined).format(this);
    };
    P.toLocaleTimeString = function (l, o) {
      if (isNaN(this) || !o || o.dateStyle || !(o.hour || o.minute || o.second || o.timeStyle)) return T.apply(this, arguments);
      return get(l, o).format(this);
    };
  })();
  const SUPABASE_URL ="""),
('function esc(s) { const d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML.replace(/"/g, "&quot;").replace(/\'/g, "&#39;"); }',
 """const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "\\u00a0": "&nbsp;" };
function esc(s) { return s == null ? "" : String(s).replace(/[&<>"'\\u00a0]/g, c => ESC_MAP[c]); }"""),
("function renderAllSections() { DEPT_ORDER.forEach(renderSection); }",
 """/* wave442: the passes that go over every task row run once after all the teams are drawn, not once per team */
const DRAW_PASS = { on: false, after: [] };
function drawOnce(fn) { if (!DRAW_PASS.on) return false; if (DRAW_PASS.after.indexOf(fn) < 0) DRAW_PASS.after.push(fn); return true; }
function renderAllSections() {
  if (DRAW_PASS.on) { DEPT_ORDER.forEach(renderSection); return; }
  DRAW_PASS.on = true; DRAW_PASS.after = [];
  try { DEPT_ORDER.forEach(renderSection); }
  finally { DRAW_PASS.on = false; DRAW_PASS.after.splice(0).forEach(fn => { try { fn(); } catch (e) { /* non-fatal */ } }); }
}"""),
("  function wa51Decorate() {\n    try {","  function wa51Decorate() {\n    if (drawOnce(wa51Decorate)) return;\n    try {"),
("  function wa52Decorate() {\n    try {","  function wa52Decorate() {\n    if (drawOnce(wa52Decorate)) return;\n    try {"),
("""    var a = (typeof DB_TASKS !== 'undefined' ? DB_TASKS : []);
    for (var i = 0; i < a.length; i++) { if (String(a[i].id) === String(tid)) return a[i]; }
    return null;
  }
  function wa52ProjName""","""    var a = (typeof DB_TASKS !== 'undefined' ? DB_TASKS : []);
    /* wave442: looked up by id, not by reading the whole list for every row */
    if (wa52T.a !== a || wa52T.n !== a.length) { wa52T.a = a; wa52T.n = a.length; wa52T.m = {}; for (var i = a.length - 1; i >= 0; i--) wa52T.m[String(a[i].id)] = i; }
    var t = a[wa52T.m[String(tid)]];
    if (t && String(t.id) === String(tid)) return t;
    for (var j = 0; j < a.length; j++) { if (String(a[j].id) === String(tid)) return a[j]; }
    return null;
  }
  function wa52ProjName"""),
("async function loadAll() {\n","""/* wave442: the database answers with 1,000 rows at most, and there are more tasks than that now */
async function allRows(table, keys) {
  const page = n => keys.reduce((q, k) => q.order(k, { ascending: true }), db.from(table).select("*")).range(n * 1000, n * 1000 + 999);
  const first = await Promise.all([page(0), page(1)]);
  if (first[0].error) return first[0];
  let rows = (first[0].data || []).concat(first[1].data || []), n = 2, last = first[1].data || [];
  while (last.length === 1000 && n < 20) { const r = await page(n++); last = r.data || []; rows = rows.concat(last); }
  return { data: rows, error: null };
}
async function loadAll() {
"""),
('    db.from("dept_tasks").select("*"),\n','    allRows("dept_tasks", ["id"]),\n'),
('    db.from("task_assignees").select("*"),\n    db.from("dept_sentiment")','    allRows("task_assignees", ["task_id", "member_id"]),\n    db.from("dept_sentiment")'),
]
for a,b in E:
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
json.dump(E,open('edits443.json','w')); open('c443.html','w').write(s)
