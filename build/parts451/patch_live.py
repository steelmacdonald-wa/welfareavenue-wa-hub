import hashlib,sys
src=open('live.html',encoding='utf-8',newline='').read()
assert hashlib.md5(src.encode()).hexdigest()=='ce7a313387fa67283a0d8075a9ae1420'
def rep(t,old,new):
    assert t.count(old)==1,(t.count(old),old[:60]); return t.replace(old,new)
t=src
t=rep(t,"""      if (c.notes) body += '<section class="w394sec"><h4>Good to know</h4><p class="w394note">' + E(c.notes) + '</p></section>';\n""",
"""      body += notesHtml(c);   /* wave451: always there, added and edited in place */\n""")
fn = r"""  /* WA v451 (23/12/26, Steel: "there's not yet a notes section for contacts, can you please add that in?"). Notes always show on a
     contact's Overview and are added or edited right there. It is the field Edit their details already writes (crm_contacts.notes),
     with the same line in the change log; nothing new in the database. */
  function notesHtml(c) {
    var u = S.ui; u.cnote = u.cnote || {};
    var id = String(c.id);
    if (u.cnote[id]) return '<section class="w394sec w451n"><h4>Notes</h4>' +
      '<textarea class="w451ta" data-w451ta="' + E(id) + '" maxlength="4000" placeholder="What the team should know about them" aria-label="Notes about ' + E(c.full_name) + '">' + E(c.notes || '') + '</textarea>' +
      '<div class="w451row"><span class="w152err" data-w451err></span><button type="button" class="w152mini" data-w451x="' + E(id) + '">Cancel</button><button type="button" class="w152btn sm" data-w451save="' + E(id) + '">' + I('check') + ' Save</button></div></section>';
    return '<section class="w394sec w451n"><h4>Notes <button type="button" class="w394link" data-w451edit="' + E(id) + '">' + (c.notes ? 'Edit' : 'Add a note') + '</button></h4>' +
      (c.notes ? '<p class="w394note">' + E(c.notes) + '</p>' : '<p class="w394empty">No notes yet.</p>') + '</section>';
  }
  async function saveNote(id) {
    var c = contact(id), ta = document.querySelector('#w152sheet [data-w451ta]'), err = document.querySelector('#w152sheet [data-w451err]');
    if (!c || !ta) return;
    var val = String(ta.value || '').replace(/\s+$/, '') || null;
    if ((c.notes || null) === val) { S.ui.cnote[String(id)] = false; contactSheet(c.id); return; }
    try {
      var res = await db.from('crm_contacts').update({ notes: val, updated_by: actor() }).eq('id', c.id).select('id');
      if (res && res.error) throw res.error;
      if (res && Array.isArray(res.data) && !res.data.length) { if (err) err.textContent = 'Could not save: the CRM is not open to you.'; return; }
      applyLocal(c.id, { notes: val }); audit(c.id, 'details', null, 'notes');
      S.ui.cnote[String(id)] = false; toastS('Saved'); contactSheet(c.id); repaintBehind();
    } catch (e) { if (err) err.textContent = 'Could not save: ' + String((e && e.message) || e).slice(0, 160); }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-w451edit],[data-w451x],[data-w451save]') : null; if (!t) return;
    e.preventDefault(); S.ui.cnote = S.ui.cnote || {};
    var a;
    if ((a = t.getAttribute('data-w451edit'))) {
      S.ui.cnote[a] = true; contactSheet(a);
      setTimeout(function () { var ta = document.querySelector('#w152sheet [data-w451ta]'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 60); return;
    }
    if ((a = t.getAttribute('data-w451x'))) { S.ui.cnote[a] = false; contactSheet(a); return; }
    if ((a = t.getAttribute('data-w451save'))) { t.disabled = true; saveNote(a).then(function () { t.disabled = false; }); }
  });
"""
t=rep(t,"  function contactHtml(c, d) {\n", fn+"  function contactHtml(c, d) {\n")
cssold="""    + '.w394add svg{width:16px;height:16px;}.w394logbox{padding-top:4px;}'\n"""
cssnew=cssold+"""    + '.w451ta{display:block;width:100%;box-sizing:border-box;min-height:120px;border:1.5px solid rgba(16,63,57,.18);border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;line-height:1.55;color:inherit;background:#fff;resize:vertical;}.w451ta:focus{outline:2px solid ' + G + ';outline-offset:1px;}.w451row{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:8px;}.w451row .w152err{margin-right:auto;}'\n"""
t=rep(t,cssold,cssnew)
open('candidate451.html','w',encoding='utf-8',newline='').write(t)
print(len(src.encode()),len(t.encode()),hashlib.md5(t.encode()).hexdigest(), t.endswith('</html>\n'))
