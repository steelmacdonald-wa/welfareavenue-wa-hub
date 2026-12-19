import json
s=open('/home/claude/live.html').read()
E=[
("if (gv.nextElementSibling !== cm) sub.insertBefore(cm, gv.nextElementSibling);\n        gv.classList.add",
 "if (cm.parentNode !== sub) sub.insertBefore(cm, gv.nextElementSibling); /* wave442: only its place in the group; wave300 owns the order, and the two moved it back and forth for ever */\n        gv.classList.add"),
('db.from("transcripts").select("*").order("created_at", { ascending: false });',
 'db.from("transcripts").select("id,department,meeting_date,title,added_by,created_at,processed_at,processed,ai_summary,source_url,board_only,speakers,visibility,allowed_people,archive_only").order("created_at", { ascending: false }); /* wave442: the list only; a meeting\'s text loads when it is opened */'),
("""      + '<div class="tx-body">' + escapeHtml(r.body || "") + '</div>'
""","""      + '<div class="tx-body">' + (TX_BODY[r.id] != null ? escapeHtml(TX_BODY[r.id]) : 'Loading the meeting…') + '</div>'
"""),
("function renderTranscripts() {\n  var list = document.getElementById(\"txList\");\n  if (!list || !isStaff()) return;\n",
 """/* wave442: a meeting's text loads when its row opens (a click, or a link to it) */
var TX_BODY = {};
async function txFillBody(it) {
  var id = it.getAttribute('data-tx'), el = it.querySelector('.tx-body');
  if (!el || TX_BODY[id] != null || it.__txb) return;
  it.__txb = true; el.textContent = 'Loading the meeting…';
  try {
    var r = await db.from("transcripts").select("body").eq("id", Number(id)).maybeSingle();
    if (r.error) throw r.error;
    TX_BODY[id] = (r.data && r.data.body) || '';
    document.querySelectorAll('#txList .tx-item[data-tx="' + id + '"] .tx-body').forEach(function (x) { x.textContent = TX_BODY[id]; });
  } catch (e) { el.textContent = 'The text did not load. Close this meeting and open it again.'; }
  it.__txb = false;
}
function renderTranscripts() {
  var list = document.getElementById("txList");
  if (!list || !isStaff()) return;
  if (!list.__txo) { list.__txo = true; new MutationObserver(function (m) { m.forEach(function (x) { var t = x.target; if (t.classList && t.classList.contains('tx-item') && t.classList.contains('open')) txFillBody(t); }); }).observe(list, { subtree: true, attributes: true, attributeFilter: ['class'] }); }
"""),
]
for a,b in E:
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
json.dump(E,open('edits442.json','w')); open('c442.html','w').write(s)
