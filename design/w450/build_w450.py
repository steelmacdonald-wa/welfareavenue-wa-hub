#!/usr/bin/env python3
"""wave450: the HR team edits the Avenue Academy like a leader does, on top of the live page.
Usage: build_w450.py <live index.html> <out candidate.html>
Two edits, no new block: wave122's isLeader (the Academy: Add a training, Edit, Retire, Assign, SOPs, the HR links)
and wave43's wa43CanEdit (the older training surfaces: the HR centre's training board and the classic view).
The rule is the one the database already has for assigning (wa169_can_assign): admins, leaders and the HR access profile."""
import sys, hashlib, json
live, out = sys.argv[1], sys.argv[2]
s = open(live, encoding='utf-8').read()
A1 = "  function isLeader() { var r = role(); return r === 'admin' || r === 'leader'; }\n  function tabVisible(id) {"
N1 = ("  /* WA v450 (22/12/26): the HR team (its access profile) keeps the Avenue Academy up to date like a leader does: add, edit, retire, assign */\n"
      "  function hrEditor() { try { var r = role(); return typeof WA40_MINE !== 'undefined' && !!WA40_MINE && WA40_MINE.profile === 'hr' && r !== 'blocked' && r !== 'viewer' && r !== 'board'; } catch (e) { return false; } }\n"
      "  function isLeader() { var r = role(); return r === 'admin' || r === 'leader' || hrEditor(); }\n  function tabVisible(id) {")
A2 = "        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader';\n      }\n    } catch (e) { /* fall through */ }\n    return false;\n  }\n  function wa43Decorate() {"
N2 = ("        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader' || (WA40_MINE.profile === 'hr' && WA40_MINE.role !== 'viewer' && WA40_MINE.role !== 'blocked');   /* wave450: the HR team too */\n"
      "      }\n    } catch (e) { /* fall through */ }\n    return false;\n  }\n  function wa43Decorate() {")
edits = [(A1, N1), (A2, N2)]
for a, n in edits:
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, n)
assert s.count('WA v450') == 1 and s.count('function hrEditor()') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': a, 'new': n} for a, n in edits], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
