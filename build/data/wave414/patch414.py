#!/usr/bin/env python3
"""patch414.py <seg_in> <seg_out>: wave414, the Goals page redesigned, applied to build/src/205_wave205.seg in place.
Every anchor must be found exactly once; the script stops on the first that is not."""
import json, re, sys
SRC, OUT = sys.argv[1], sys.argv[2]
import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
seg = open(SRC, encoding='utf-8').read()
new_js = open(D + 'new414.js', encoding='utf-8').read()
css = open(D + 'css414.css', encoding='utf-8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
css = re.sub(r'\s*\n\s*', '', css); css = re.sub(r'\s*([{};,])\s*', r'\1', css).replace(';}', '}')
css = css.replace(':$', ': $') if False else css
assert all(ord(c) < 128 for c in new_js), 'new414.js must be ASCII'
assert all(ord(c) < 128 for c in css), 'css must be ASCII'

def rep(old, new, n=1):
    global seg
    c = seg.count(old)
    assert c == n, 'anchor found %d times (wanted %d): %r' % (c, n, old[:90])
    seg = seg.replace(old, new)
def cut(start, end, new=''):
    global seg
    assert seg.count(start) == 1, 'start anchor %d times: %r' % (seg.count(start), start[:80])
    i = seg.index(start); j = seg.index(end, i + len(start))
    seg = seg[:i] + new + seg[j:]

# 1. header note
rep("   projects moving many milestones, a milestone reached celebrated (see wave353's block before goalBodyHtml).\n",
    "   projects moving many milestones, a milestone reached celebrated (see wave353's block before goalBodyHtml).\n"
    "   WA v414 (18/12/26, edited in place): the page redesigned around how the pieces fit. Overview, This year and The plan;\n"
    "   a goal on its own page; any live number in the Hub on any goal (wa414_numbers, strategy_measure_*); milestones and\n"
    "   board checkpoints ticked the same way (see wave414's block before repaintGoal).\n")
# 2. icons
rep("      plus: '<path d=\"M12 5v14M5 12h14\"/>',",
    "      back: '<path d=\"M19 12H5M11 6l-6 6 6 6\"/>', dots: '<circle cx=\"5.5\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/>',\n"
    "      edit: '<path d=\"M4.5 19.5h3.6L19 8.6a2 2 0 0 0 0-2.9l-.7-.7a2 2 0 0 0-2.9 0L4.5 15.9z\"/><path d=\"M13.8 6.6l3.6 3.6\"/>',\n"
    "      plus: '<path d=\"M12 5v14M5 12h14\"/>',")
# 3. the numbers come from the catalogue
rep("      q(db.rpc('wa353_measures'))\n    ]).then(function (r) {", "      numbersCall()   /* wave414: the catalogue and every number */\n    ]).then(function (r) {")
cut("    if ((el = t.closest('[data-w353refresh]'))) {", "    if ((el = t.closest('[data-w353done]'))) {",
    "    if ((el = t.closest('[data-w353refresh]'))) {\n"
    "      el.disabled = true; el.textContent = 'Counting\\u2026';\n"
    "      document.querySelectorAll('#w205 .w353meas,#w205 .w414band').forEach(function (x) { x.classList.add('counting'); });   /* the numbers stay readable while the Hub counts */\n"
    "      numbersCall().then(function (r) {\n"
    "        if (!r || r.error || !r.data) throw (r && r.error) || new Error('The Hub did not answer');\n"
    "        S.mv = r.data; S.mvErr = null;\n"
    "        if (S.goalId && byId(S.goals, S.goalId)) paintNums(S.goalId); else paint();\n"
    "        if (S.drawer && (S.drawer.kind === 'num' || S.drawer.kind === 'numadd')) paintDrawer();\n"
    "        toastS('Counted again.');\n"
    "      }).catch(function (x) { document.querySelectorAll('#w205 .w353meas,#w205 .w414band').forEach(function (y) { y.classList.remove('counting'); }); el.disabled = false; el.textContent = 'Count again'; toastS('Not counted: ' + errText(x)); });\n"
    "      return true;\n"
    "    }\n")
rep("document.querySelectorAll('#w205 .w353m.head b[data-w353n]')", "document.querySelectorAll('#w205 b[data-w353n]')")
# 4. the functions wave414 rewrites leave their old places
cut("  function measuresHtml(g) {", "  /* the first time the headline numbers show in a visit")
cut("  function msHtml(m, g) {", "  function pathsHtml(g) {")
cut("  function projectsHtml(g) {", "  function paintProjects(gid) {")
cut("  function msFootHtml(m, g) {", "  /* the years as bubbles: FY27 to FY29 on view",
    "  function msFootHtml(m, g) {   /* wave414: the quarter moved into the milestone's menu */\n"
    "    return msProjects(m.id).map(projChip).join('') + cntBtn(g.id, m.id) +\n"
    "      (canComment() ? '<button type=\"button\" class=\"w205cnt\" data-w205link=\"' + g.id + ':' + m.id + '\" aria-label=\"Link a project to this milestone\" title=\"Link a project to this milestone\">' + I('link') + '</button>' : '');\n"
    "  }\n\n")
cut("  function yearPanelHtml(g, fy) {", "  function paintYears(gid) {")
cut("  function celebrate(el) {", "  /* Key events: the fundraising events and drives that feed a goal */")
cut("  function eventsHtml(g) {", "  function paintEvents() {")
cut("  function goalsViewHtml() {", "  /* ---------- the drawer: comments, history, link a project, owners, a library document ---------- */")
cut("  function cpHtml(c, g, Y) {", "  function yearBlockHtml(g) {")
cut("  function goalBodyHtml(g) {", "  /* repaint one goal's body without losing what someone is typing */",
    "  var W414CSS = " + json.dumps(css, ensure_ascii=True) + ";\n" + new_js)
# 5. this year's alerts on their own (Overview's Next up)
rep("  function yearViewHtml() {\n    if (!S.targets.length) return '<div data-w207year></div>';",
    "  function yearViewHtml(alertsOnly) {   /* wave414: alertsOnly gives Due next and Overdue alone, for Overview */\n    if (!S.targets.length) return alertsOnly ? '' : '<div data-w207year></div>';")
rep("    var rows = S.goals.map(function (g) {\n      var t = targetOf(g.id, Y.fy); if (!t) return '';",
    "    if (alertsOnly) return '<div class=\"w207alerts\" data-w414alerts>' + nextBox + lateBox + '</div>';\n    var rows = S.goals.map(function (g) {\n      var t = targetOf(g.id, Y.fy); if (!t) return '';")
rep("    var el = document.querySelector('#w205 [data-w207year]'); if (!el) return;\n",
    "    var al = document.querySelector('#w205 [data-w414alerts]'); if (al) { var t0 = document.createElement('div'); t0.innerHTML = yearViewHtml(true); var n0 = t0.firstElementChild; if (n0) al.replaceWith(n0); }\n"
    "    var el = document.querySelector('#w205 [data-w207year]'); if (!el) return;\n")
rep("if (sel) sel.className = 'w207st s-' + stKey(c.status);", "if (sel) sel.className = 'w207st w414hid s-' + stKey(c.status);")
# 6. after a save
rep("if (box && ms) box.classList.toggle('done', ms.status === 'done'); paintGlance(); paintRings(g.id); if (ms && ms.status === 'done') msDone(ms); }",
    "if (box && ms) box.classList.toggle('done', ms.status === 'done'); var ss = fieldEl(key('milestone', P.id, 'status')); if (ss && ms) ss.className = ss.className.replace(/\\bs-\\w+/, 's-' + stKey(ms.status)); paintGlance(); paintRings(g.id); paintChain(g.id); if (ms && ms.status === 'done') msDone(ms); }\n"
    "      if (P.e === 'checkpoint' && P.f === 'status') { var cp0 = byId(S.checkpoints, P.id); if (cp0 && cp0.status === 'done') cpDone(cp0); }")
rep("    paintGlance(); paintPresence();\n  }\n  function roadHtml() {", "    paintGlance(); paintPresence(); paintChain(gid); w353After();\n  }\n  function roadHtml() {")
rep("    paintCpFoot(gid);\n  }\n  function paintCounts(gid) {", "    paintCpFoot(gid); paintChain(gid); paintSetup(gid);\n  }\n  function paintCounts(gid) {")
# 7. edit-only controls
rep("'<button type=\"button\" class=\"w205chip add\" data-w205addowner=\"'", "'<button type=\"button\" class=\"w205chip add w414eo\" data-w205addowner=\"'")
rep("'<button type=\"button\" class=\"w205chip add\" data-w353contrib=\"'", "'<button type=\"button\" class=\"w205chip add w414eo\" data-w353contrib=\"'")
rep("'<button type=\"button\" class=\"w205chip add\" data-w207manage=\"'", "'<button type=\"button\" class=\"w205chip add w414eo\" data-w207manage=\"'")
rep("return '<span class=\"w353cl\">Contributors</span>' + list.map(", "return '<span class=\"w353cl' + (list.length ? '' : ' w414eo') + '\">Contributors</span>' + list.map(")
rep("var note = can ? '<div class=\"w207note\">' + ed('goal', g, 'activities_note'", "var note = can ? '<div class=\"w207note' + (g.activities_note ? '' : ' w414eo') + '\">' + ed('goal', g, 'activities_note'")
rep("(can ? '<button type=\"button\" class=\"w205rm\" data-w205rm=\"path:' + p.id", "(can ? '<button type=\"button\" class=\"w205rm w414eo\" data-w205rm=\"path:' + p.id")
# 8. paint, route, show
rep("    var h = host(); if (!h) return;\n    var act = document.activeElement, actKey = act && h.contains(act) ? act.getAttribute('data-w205k') : null, sel = null;",
    "    var h = host(); if (!h) return;\n    closePop(false);\n    var act = document.activeElement, actKey = act && h.contains(act) ? act.getAttribute('data-w205k') : null, sel = null;")
rep("    h.innerHTML = html;\n    Object.keys(keep).forEach(function (k) { var el = fieldEl(k); if (el) el.value = keep[k]; if (S.conflict[k]) paintConflict(k); });\n    h.querySelectorAll('textarea.w205ed').forEach(grow);\n    Object.keys(S.errors).forEach(paintFieldError);",
    "    h.innerHTML = html; afterPaint414(h);\n    Object.keys(keep).forEach(function (k) { var el = fieldEl(k); if (el) el.value = keep[k]; if (S.conflict[k]) paintConflict(k); });\n    h.querySelectorAll('textarea.w205ed').forEach(grow);\n    Object.keys(S.errors).forEach(paintFieldError);")
rep("    try { document.title = (S.view === 'library' ? 'Strategy Library' : S.view === 'retired' ? 'Retired goals' : 'Goals') + ' \\u00b7 Welfare Avenue Hub'; } catch (e) { /* fine */ }",
    "    var tg0 = S.view === 'goals' && S.goalId ? byId(S.goals, S.goalId) : null;\n    try { document.title = (S.view === 'library' ? 'Strategy Library' : S.view === 'retired' ? 'Retired goals' : tg0 ? 'Goal ' + tg0.number + ': ' + tg0.title : 'Goals') + ' \\u00b7 Welfare Avenue Hub'; } catch (e) { /* fine */ }")
rep("    S.view = 'goals'; S.goalId = null; S.sub = ''; S.subId = null;\n",
    "    S.view = 'goals'; S.goalId = null; S.sub = ''; S.subId = null;\n    W414.tab = p[1] === 'year' ? 'year' : p[1] === 'plan' ? 'plan' : 'overview';   /* wave414: the three views of Goals */\n")
cut("    return loadAll().then(function () {\n      paint();\n      goLive(); trackSoon();", "  function go(h) {",
    "    return loadAll().then(function () {\n"
    "      /* wave414: a view that was not on screen arrives from the top, with its small entrance; a goal remembers itself for the way back */\n"
    "      var now = S.view + ':' + (S.view === 'goals' ? (S.goalId && byId(S.goals, S.goalId) ? S.goalId : W414.tab) : '');\n"
    "      W414.fresh = W414.shown !== now; W414.shown = now;\n"
    "      var fresh = W414.fresh;\n"
    "      paint();\n"
    "      goLive(); trackSoon();\n"
    "      if (fresh) window.scrollTo(0, 0);\n"
    "      if (S.goalId) {\n"
    "        W414.back = S.goalId;\n"
    "        if (S.sub === 'comments') openDrawer({ kind: 'comments', goal: S.goalId, milestone: null, focusComment: S.subId });\n"
    "        else if (S.sub === 'history') { openDrawer({ kind: 'history', goal: S.goalId }); loadHistory(); }\n"
    "      }\n"
    "    });\n"
    "  }\n")
# 9. events
rep("    if (w353Click(t, e)) return;   /* wave353 */\n", "    if (w353Click(t, e)) return;   /* wave353 */\n    if (w414Click(t, e)) return;   /* wave414 */\n")
rep("    if (w353Change(t)) return;   /* wave353 */\n", "    if (w353Change(t)) return;   /* wave353 */\n    if (w414Change(t)) return;   /* wave414 */\n")
rep("    if (w353Input(t)) return;   /* wave353 */\n", "    if (w353Input(t)) return;   /* wave353 */\n    if (w414Input(t)) return;   /* wave414 */\n")
rep("    if (e.key === 'Escape' && S.drawer) { e.preventDefault(); closeDrawer(); return; }\n    var t = e.target; if (!inApp(t)) return;\n",
    "    if (e.key === 'Escape' && W414.pop) { e.preventDefault(); closePop(true); return; }   /* wave414: the menu first */\n"
    "    if (e.key === 'Escape' && S.drawer) { e.preventDefault(); closeDrawer(); return; }\n    var t = e.target; if (!inApp(t)) return;\n"
    "    if (e.key === 'Enter' && t.matches && t.matches('[data-w414nlabel],[data-w414ntarget]')) { e.preventDefault(); t.blur(); return; }\n"
    "    if (e.key === 'Enter' && t.matches && t.matches('[data-w414mstarget]')) { e.preventDefault(); var sv = document.querySelector('#w205drawer [data-w414mssave]'); if (sv) sv.click(); return; }\n"
    "    if (e.key === 'Enter' && t.matches && t.matches('[data-w205linkq]')) { var fp = document.querySelector('#w205drawer [data-w205pickp]'); if (fp) { e.preventDefault(); fp.checked = true; fp.dispatchEvent(new Event('change', { bubbles: true })); } return; }   /* Enter takes the first project */\n")
rep("    if (!on) { flushAll(); if (S.drawer) closeDrawer(); goQuiet(); }", "    if (!on) { closePop(false); flushAll(); if (S.drawer) closeDrawer(); goQuiet(); }")
# 10. drawers, history, live
rep("    else if (st.kind === 'contrib') html = contribDrawer(st);\n",
    "    else if (st.kind === 'contrib') html = contribDrawer(st);\n    else if (st.kind === 'num') html = numDrawer(st);   /* wave414 */\n    else if (st.kind === 'numadd') html = numAddDrawer(st);\n    else if (st.kind === 'msnum') html = msNumDrawer(st);\n")
rep("    return 'changed ' + f;\n  }\n  function restorable(h) {\n",
    "    if (h.entity === 'measure') return h.field === 'added' ? 'added a live number' : h.field === 'removed' ? 'took a live number off' : h.field === 'headline' ? 'made a live number the headline' : h.field === 'target' ? 'changed a live number\\u2019s target' : 'renamed a live number';   /* wave414 */\n"
    "    return 'changed ' + f;\n  }\n  function restorable(h) {\n    if (h.entity === 'measure') return false;   /* a number comes back from Add a live number */\n")
rep("['goals', 'goal_milestones', 'goal_paths', 'goal_owners', 'goal_comments', 'projects', 'goal_activities', 'goal_year_targets', 'goal_checkpoints'].forEach(",
    "['goals', 'goal_milestones', 'goal_paths', 'goal_owners', 'goal_comments', 'projects', 'goal_activities', 'goal_year_targets', 'goal_checkpoints', 'goal_measures'].forEach(")
rep("    if (!row || !row.id) return;\n    if (table === 'goals') onRemoteRow('goal', row, ev);",
    "    if (!row || !row.id) return;\n"
    "    if (table === 'goal_measures') {   /* wave414: a number someone else put on a goal, renamed or took off */\n"
    "      var gm = byId(S.measures, row.id);\n"
    "      if (row.archived_at) { if (gm) S.measures.splice(S.measures.indexOf(gm), 1); }\n"
    "      else if (gm) Object.assign(gm, row); else S.measures.push(row);\n"
    "      if (S.goalId && String(S.goalId) === String(row.goal_id)) paintNums(row.goal_id); else if (!S.goalId) paintSoon();\n"
    "      if (S.drawer && (S.drawer.kind === 'num' || S.drawer.kind === 'numadd')) paintDrawer();\n"
    "      return;\n"
    "    }\n"
    "    if (table === 'goals') onRemoteRow('goal', row, ev);")
# 11. linking a project: where it landed lights up
rep("      paintYear();\n      closeDrawer();\n      S.goals.forEach(function (x) { paintProjects(x.id); }); paintUnlinked();",
    "      paintYear();\n      closeDrawer();\n"
    "      W414.litProj = unlink ? null : st.project;   /* wave414: where it landed lights up once */\n"
    "      S.goals.forEach(function (x) { paintProjects(x.id); }); paintUnlinked();\n"
    "      if (!unlink) gPicks.forEach(function (mm) { var lm = document.querySelector('#w205 [data-w205ms=\"' + mm + '\"]'); if (lm) { lm.classList.remove('w414lit'); void lm.offsetWidth; lm.classList.add('w414lit'); } });\n"
    "      setTimeout(function () { W414.litProj = null; }, 1100);")
# 12. the page tour
tour = open(D + 'tour414.js', encoding='utf-8').read()
assert all(ord(c) < 128 for c in tour)
cut("      W.tours.orggoals = { __w205: true, tab: 'orggoals', icon: 'target', hash: '#orggoals', steps: [", "      W.tours.strategylib = {", tour)
# 13. the test hook
rep("reached: msReached, state: function () { return W353; } }   /* wave353 */",
    "reached: msReached, state: function () { return W353; } },   /* wave353 */\n"
    "    w414: { state: function () { return W414; }, numbers: numbersCall, setup: setupItems, closePop: closePop, paintNums: paintNums }   /* wave414 */")
pass
open(OUT, 'w', encoding='utf-8').write(seg)
print('wrote', OUT, len(seg), 'bytes')
