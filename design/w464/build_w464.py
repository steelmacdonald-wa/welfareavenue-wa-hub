#!/usr/bin/env python3
"""wave464: teammates' faces on a contact's touchpoints and the External kind, on top of the live page.
Usage: build_w464.py <live index.html> <out candidate.html>"""
import sys, hashlib, json, os
live, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = open(live, encoding='utf-8').read()
block = open(os.path.join(here, 'w464.block.html'), encoding='utf-8').read()
if not block.endswith('\n'): block += '\n'
OLDROW = "return '<div class=\"w394wp\"><span class=\"w394ini\">' + E(first(w.em).charAt(0)) + '</span><span><b>' + E(first(w.em)) + '</b><small>' + plural(w.n, 'touchpoint', 'touchpoints') + ' \\u00b7 last ' + E(fmtDay(w.last)) + '</small></span></div>';"
NEWROW = "if (window.w464) return window.w464.who(w.em, plural(w.n, 'touchpoint', 'touchpoints') + ' \\u00b7 last ' + fmtDay(w.last)); " + OLDROW
A2 = "(x.by ? '<span>' + E(x.by) + '</span>' : '') + (x.rp ?"
N2 = "(x.by ? (x.em && window.w464 ? window.w464.by(x.em, x.by) : '<span>' + E(x.by) + '</span>') : '') + (x.rp ?"
A3 = "st: sent ? (x.meta.status || 'sent') : '', by: hubForm ?"
N3 = "st: sent ? (x.meta.status || 'sent') : '', em: (!sent && !hubForm && !system && /@/.test(String(x.created_by || '')) ? lower(x.created_by) : ''), by: hubForm ?"
A4 = "staff: ['Staff', GREEN], alumni: ['Alumni', '#8C6A2E'], board: ['Board', '#4A4F57']\n"
N4 = "staff: ['Staff', GREEN], alumni: ['Alumni', '#8C6A2E'], board: ['Board', '#4A4F57'], external: ['External', '#5B6470']\n"
A5 = "var KIND_ORDER = ['volunteer', 'donor', 'partner', 'supporter', 'staff', 'alumni', 'board'];"
N5 = "var KIND_ORDER = ['volunteer', 'donor', 'partner', 'supporter', 'staff', 'alumni', 'board', 'external'];"
A6 = "var KIND_HAND = ['donor', 'partner', 'supporter', 'board'];"
N6 = "var KIND_HAND = ['donor', 'partner', 'supporter', 'board', 'external'];"
A7 = "staff: 'Staff', alumni: 'Alumni', board: 'Board' }[k] || 'Contact'; }"
N7 = "staff: 'Staff', alumni: 'Alumni', board: 'Board', external: 'External contact' }[k] || 'Contact'; }"
A8 = "</script>\n</body>\n</html>\n"
N8 = "</script>\n" + block + "</body>\n</html>\n"
A9 = "'\\u2019s inbox \\u00b7 summed up by the Hub'"
N9 = "'\\u2019s inbox' + (x.summary ? ' \\u00b7 summed up by the Hub' : '')"
A10 = "lastT ? 'by ' + first(lastT.created_by) :"
N10 = "lastT ? 'by ' + (window.w464 ? window.w464.name(lastT.created_by) : first(lastT.created_by)) :"
edits = [(A9, N9, 1), (A10, N10, 1), (OLDROW, NEWROW, 2), (A2, N2, 2), (A3, N3, 1), (A4, N4, 1), (A5, N5, 1), (A6, N6, 1), (A7, N7, 1), (A8, N8, 1)]
for a, n, c in edits:
    assert s.count(a) == c, (a[:60], s.count(a))
    s = s.replace(a, n)
assert s.endswith("</body>\n</html>\n") and 'id="w464css"' in s and s.count('WA v464') == 1
open(out, 'w', encoding='utf-8', newline='').write(s)
b = s.encode('utf-8')
json.dump({'edits': [{'old': a, 'new': n, 'count': c} for a, n, c in edits], 'md5': hashlib.md5(b).hexdigest(), 'len': len(b)}, open(out + '.edits.json', 'w'))
print(hashlib.md5(b).hexdigest(), len(b))
