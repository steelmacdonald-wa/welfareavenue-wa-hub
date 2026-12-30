#!/usr/bin/env python3
"""wave465: Home's Waiting on you card, several emails at once in the inbox, recent files. On top of the live page (wave464).
Usage: build_w465.py <live index.html> <out candidate.html>"""
import sys, hashlib, json, os
live, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = open(live, encoding='utf-8').read()
block = open(os.path.join(here, 'w465.block.html'), encoding='utf-8').read()
if not block.endswith('\n'): block += '\n'
E = []
E.append(("  var REPLY_P = 0.55;\n  var S = { owner: null, ownerAt: 0,", "  var REPLY_P = 0.7;   /* wave465: fewer emails offered that are not the person's to answer (was 0.55) */\n  var S = { multi: false, picked: {}, owner: null, ownerAt: 0,", 1))
E.append(("    var o = S.owner; if (!o) return '';\n    var nr = toReply().length, nt = forTeam().length, ns = sortedToday().length;", "    var o = S.owner; if (!o) return '';\n    if (window.w465) return window.w465.card({ owner: o, reply: toReply(), team: forTeam().length, ago: ago });   /* wave465: Waiting on you */\n    var nr = toReply().length, nt = forTeam().length, ns = sortedToday().length;", 1))
E.append(("openSheet(tab0); return; }", "openSheet(tab0, el.getAttribute('data-w170gid') || null); return; }", 1))
E.append(("    return '<button type=\"button\" class=\"w170it' + (S.sel === x.gmail_id ? ' on' : '') + (done ? ' dim' : '') + '\" data-w170sel=\"' + E(x.gmail_id) + '\">", "    if (S.multi && !done) return '<button type=\"button\" class=\"w170it w465pk' + (S.picked[x.gmail_id] ? ' on' : '') + '\" data-w465pick=\"' + E(x.gmail_id) + '\" aria-pressed=\"' + (S.picked[x.gmail_id] ? 'true' : 'false') + '\"><span class=\"w465cb\" aria-hidden=\"true\"></span><span class=\"tx\"><b>' + E(who) + '</b><span class=\"s\">' + E(x.subject || '(no subject)') + '</span><span class=\"m\"><span>' + E(ago(x.received_at)) + '</span>' + chips.join('') + '</span></span></button>';   /* wave465: picking several */\n    return '<button type=\"button\" class=\"w170it' + (S.sel === x.gmail_id ? ' on' : '') + (done ? ' dim' : '') + '\" data-w170sel=\"' + E(x.gmail_id) + '\">", 1))
BAR = '''  /* wave465: several emails at once. The bar above the list: Select several, then Select all, how many, the action, Cancel */
  function open465(list) { return list.filter(function (x) { return S.tab === 'reply' ? !x.reply_state : !x.team_state; }); }
  function bar465(list) {
    var open = open465(list); if (open.length < 2) return '';
    var n = open.filter(function (x) { return S.picked[x.gmail_id]; }).length, act = S.tab === 'reply' ? 'No reply needed' : 'Keep with me';
    if (!S.multi) return '<div class="w465bar"><span>' + open.length + ' waiting</span><button type="button" class="w170lnk" data-w465multi="1">Select several</button></div>';
    return '<div class="w465bar on"><button type="button" class="w170lnk" data-w465all="1">' + (n === open.length ? 'Select none' : 'Select all') + '</button><span>' + n + ' selected</span><button type="button" class="w170btn sm" data-w465go="1"' + (n && !S.busy.bulk ? '' : ' disabled') + '>' + (S.busy.bulk ? 'Working\\u2026' : act) + '</button><button type="button" class="w170lnk" data-w465multi="0">Cancel</button></div>';
  }
  function bulk465() {
    var tab = S.tab, what = tab === 'reply' ? 'reply_dismiss' : 'team_dismiss', patch = tab === 'reply' ? { reply_state: 'dismissed' } : { team_state: 'dismissed' };
    var ids = Object.keys(S.picked); if (!ids.length || S.busy.bulk) return;
    S.busy.bulk = true; render(); var ok = 0, bad = 0;
    var step = function (i) {
      if (i >= ids.length) { S.busy.bulk = false; S.multi = false; S.picked = {}; var l = listFor(S.tab); S.sel = !phone() && l.length ? l[0].gmail_id : null; T(ok + (tab === 'reply' ? ' marked no reply needed' : ' kept with you') + (bad ? ', ' + bad + ' not saved' : '')); render(); ensureDetail(); paintCard(); return; }
      fn({ action: 'done', gmail_id: ids[i], what: what }).then(function () { patchRow(ids[i], patch); ok++; }, function () { bad++; }).then(function () { step(i + 1); });
    };
    step(0);
  }
  function listHtml() {
'''
E.append(("  function listHtml() {\n    if (S.tab !== 'reply' && S.tab !== 'team') return '';", BAR + "    if (S.tab !== 'reply' && S.tab !== 'team') return '';", 1))
E.append(("\">' + (S.rows === null ? '<div class=\"w170empty\">Loading your inbox\\u2026</div>' : (list.length ? list.map(itemHtml).join('') : empty))", "\">' + (S.rows === null ? '' : bar465(list)) + (S.rows === null ? '<div class=\"w170empty\">Loading your inbox\\u2026</div>' : (list.length ? list.map(itemHtml).join('') : empty))", 1))
E.append(("S.tab = el.getAttribute('data-w170tab'); S.showDone = false;", "S.tab = el.getAttribute('data-w170tab'); S.showDone = false; S.multi = false; S.picked = {};", 1))
H = '''    if ((el = t.closest('[data-w465multi]'))) { e.preventDefault(); S.multi = el.getAttribute('data-w465multi') === '1'; S.picked = {}; render(); return; }
    if ((el = t.closest('[data-w465pick]'))) { e.preventDefault(); var g5 = el.getAttribute('data-w465pick'); if (S.picked[g5]) delete S.picked[g5]; else S.picked[g5] = true; var sc5 = document.querySelector('#w170sheet .w170list'), y5 = sc5 ? sc5.scrollTop : 0; render(); sc5 = document.querySelector('#w170sheet .w170list'); if (sc5) sc5.scrollTop = y5; return; }
    if ((el = t.closest('[data-w465all]'))) { e.preventDefault(); var o5 = open465(listFor(S.tab)), a5 = o5.length && o5.every(function (x) { return S.picked[x.gmail_id]; }); S.picked = {}; if (!a5) o5.forEach(function (x) { S.picked[x.gmail_id] = true; }); render(); return; }
    if ((el = t.closest('[data-w465go]'))) { e.preventDefault(); bulk465(); return; }
'''
E.append(("    if ((el = t.closest('[data-w170done]'))) { e.preventDefault(); S.showDone = !S.showDone; render(); return; }", H + "    if ((el = t.closest('[data-w170done]'))) { e.preventDefault(); S.showDone = !S.showDone; render(); return; }", 1))
E.append(("  function refreshCard(force) {\n", "  window.w170paint = function () { try { var el0 = document.getElementById('w170card'); if (el0) el0.__h = ''; paintCard(); } catch (e0) { /* fine */ } };   /* wave465: its block draws the card again once it has loaded */\n  function refreshCard(force) {\n", 1))
E.append(("</script>\n</body>\n</html>\n", "</script>\n" + block + "</body>\n</html>\n", 1))
for a, n, c in E:
    assert s.count(a) == c, (a[:70], s.count(a))
    s = s.replace(a, n)
assert s.endswith("</body>\n</html>\n") and 'id="w465css"' in s and s.count('WA v465') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': a, 'new': n, 'count': c} for a, n, c in E], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
