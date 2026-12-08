import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import wa372_c_edits as ce
from wa370_release_gen_lib import T, arr, md5
def apply(a, E):
    b = a
    for o, n in E:
        assert b.count(o) == 1, o[:60]; b = b.replace(o, n)
    return b
def line_edits(a, b):
    import difflib
    al, bl = a.split('\n'), b.split('\n'); out = []; cur = a
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, al, bl, autojunk=False).get_opcodes():
        if tag == 'equal': continue
        pad = 1
        while True:
            lo, hi = max(0, i1 - pad), min(len(al), i2 + pad)
            old = '\n'.join(al[lo:hi]); new = '\n'.join(al[lo:i1] + bl[j1:j2] + al[i2:hi])
            if cur.count(old) == 1: break
            pad += 1
        out.append((old, new)); cur = cur.replace(old, new)
    return out
def block(path, E, old, new, parts, tag, label):
    return T.replace('@EDITS@', arr(E, tag)).replace('@PATH@', path).replace('@NEW@', md5(new)).replace('@OLD@', md5(old)).replace('@LEN@', str(len(new.encode()))).replace('@PARTS@', str(parts)).replace('@TAG@', label)
c0 = open('/tmp/live/c4.html', encoding='utf8').read(); c1 = apply(c0, ce.EDITS)
i0 = open('/tmp/live/idx372.html', encoding='utf8').read(); i1 = open('/tmp/cand372.html', encoding='utf8').read(); IE = line_edits(i0, i1); assert apply(i0, IE) == i1
data = open('/tmp/w372/data2.sql', encoding='utf8').read()
TAIL = "select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;\n"
head = "-- 07/12/26 - wave372: the count without Indigenous yes or no, the briefing additions, the role ticks before Confirm, and the two test entries cleared. Run once (safe to run again).\n-- A good run ends with live_md5 %s and c_md5 %s.\n\n" % (md5(i1), md5(c1))
open(H + '/wa372_release.sql', 'w', encoding='utf8').write(head + data + '\n' + block('c/index.html', ce.EDITS, c0, c1, 1, 'wc372', 'wave372 release') + block('index.html', IE, i0, i1, 10, 'wi372', 'wave372 release') + TAIL)
open(H + '/wa372_undo.sql', 'w', encoding='utf8').write("-- 07/12/26 - wave372, undo (only if needed): puts the two pages back. The briefings come back from volunteer_role_guides_bak_wa372; the count's question comes back from the Forms tab (Indigenous, On the form).\n" + block('c/index.html', [(n, o) for o, n in ce.EDITS], c1, c0, 1, 'wc372', 'wave372 undo') + block('index.html', [(n, o) for o, n in IE], i1, i0, 10, 'wi372', 'wave372 undo') + TAIL)
open(H + '/../c/index.html', 'w', encoding='utf8').write(c1)
print('index', md5(i0), '->', md5(i1), 'edits', [(len(o), len(n)) for o, n in IE]); print('c', md5(c0), '->', md5(c1))
