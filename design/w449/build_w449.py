#!/usr/bin/env python3
"""wave449: the info@ routing panel on top of the live page.
Usage: build_w449.py <live index.html> <out candidate.html>
Three edits: the button in wave385's inbox bar, the click in wave385's handler, the block before </body>."""
import sys, hashlib, json, os
live, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = open(live, encoding='utf-8').read()
block = open(os.path.join(here, 'w449.block.html'), encoding='utf-8').read()
if not block.endswith('\n'): block += '\n'
A1 = "      + (lead ? '<button type=\"button\" class=\"w385gear\" data-w385gear title="
N1 = "      + (window.w449 ? window.w449.button(d) : '')   /* wave449: who gets the team's info@ emails */\n" + A1
A2 = "      if (t.closest('[data-w385gear]')) { openSet(d); return; }"
N2 = "      if (t.closest('[data-w449open]')) { if (window.w449) window.w449.open(d); return; }   /* wave449 */\n" + A2
A3 = "</script>\n</body>\n</html>\n"
N3 = "</script>\n" + block + "</body>\n</html>\n"
edits = [(A1, N1), (A2, N2), (A3, N3)]
for a, n in edits:
    assert s.count(a) == 1, (a[:50], s.count(a))
    s = s.replace(a, n)
assert s.endswith(A3[len("</script>\n"):]) and 'id="w449css"' in s and s.count('WA v449') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': a, 'new': n} for a, n in edits], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
