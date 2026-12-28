#!/usr/bin/env python3
"""wave461: the onboarding plan, one step at a time, on top of the live page.
Usage: build_w461.py <live index.html> <out candidate.html>
Three edits: wave167's line above a week's steps, wave374/376's "waiting" words (three places), the block before </body>."""
import sys, hashlib, json, os
live, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = open(live, encoding='utf-8').read()
block = open(os.path.join(here, 'w461.block.html'), encoding='utf-8').read()
if not block.endswith('\n'): block += '\n'
A1 = "Do each part of a step, tick it, then confirm the step.</span>');"
N1 = "One step at a time: finish the open step and the next one opens.</span>');"
A2 = "'Waiting for the Hub to see the first part.'"
N2 = "'Finish the item above first: the Hub sees it by itself.'"
A3 = "</script>\n</body>\n</html>\n"
N3 = "</script>\n" + block + "</body>\n</html>\n"
edits = [(A1, N1, 1), (A2, N2, 3), (A3, N3, 1)]
for a, n, c in edits:
    assert s.count(a) == c, (a[:50], s.count(a))
    s = s.replace(a, n)
assert s.endswith("</body>\n</html>\n") and 'id="w461css"' in s and s.count('WA v461') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': a, 'new': n, 'count': c} for a, n, c in edits], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
