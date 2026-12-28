#!/usr/bin/env python3
"""wave462: catch up on your onboarding (the pop-up for missed steps), on top of the live page.
Usage: build_w462.py <live index.html> <out candidate.html>. Two edits: wave377's Welcome back stands aside, and the block before </body>."""
import sys, hashlib, json, os
live, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = open(live, encoding='utf-8').read()
block = open(os.path.join(here, 'w462.block.html'), encoding='utf-8').read()
if not block.endswith('\n'): block += '\n'
A = "</script>\n</body>\n</html>\n"
N = "</script>\n" + block + "</body>\n</html>\n"
# wave377's Welcome back stands aside while the catch-up pop-up has something to ask
A2 = "    if (!R.length && !needApp) return false;\n    S.onlyApp = !R.length;"
N2 = "    if (!R.length && !needApp) return false;\n    try { if (!force && window.w462 && window.w462.has()) return false; } catch (x462) { /* wave462: no catch-up pop-up, carry on */ }\n    S.onlyApp = !R.length;"
assert s.count(A) == 1 and s.endswith(A) and s.count(A2) == 1
s = s.replace(A2, N2).replace(A, N)
assert 'id="w462css"' in s and s.count('WA v462') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': A2, 'new': N2, 'count': 1}, {'old': A, 'new': N, 'count': 1}], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
