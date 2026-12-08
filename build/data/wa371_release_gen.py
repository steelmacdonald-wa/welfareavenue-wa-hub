import hashlib, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import wa371_c_edits as ce
from wa370_release_gen_lib import T, arr, md5
def apply(a, E):
    b = a
    for o, n in E:
        assert b.count(o) == 1, o[:60]; b = b.replace(o, n)
    return b
def one_edit(a, b, pad=160):
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
    j = 0
    while j < min(len(a), len(b)) - i and a[-1 - j] == b[-1 - j]: j += 1
    while True:
        s, e = max(0, i - pad), j - pad if j - pad > 0 else 0
        o, n = a[s:len(a) - e], b[s:len(b) - e]
        if a.count(o) == 1: return [(o, n)]
        pad *= 2
def block(path, E, old, new, parts, tag, label):
    return T.replace('@EDITS@', arr(E, tag)).replace('@PATH@', path).replace('@NEW@', md5(new)).replace('@OLD@', md5(old)).replace('@LEN@', str(len(new.encode()))).replace('@PARTS@', str(parts)).replace('@TAG@', label)
c0 = open('/tmp/live/c3.html', encoding='utf8').read(); c1 = apply(c0, ce.EDITS)
i0 = open('/tmp/live/idx371.html', encoding='utf8').read(); i1 = open('/tmp/cand371.html', encoding='utf8').read(); IE = one_edit(i0, i1); assert apply(i0, IE) == i1
TAIL = "select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;\n"
head = "-- 07/12/26 - wave371: the Forms tab restyled, and the volunteer's page showing one form at a time. Run once.\n-- A good run ends with live_md5 %s and c_md5 %s. Pages only: nothing in the data changes.\n" % (md5(i1), md5(c1))
open(H + '/wa371_release.sql', 'w', encoding='utf8').write(head + block('c/index.html', ce.EDITS, c0, c1, 1, 'wc371', 'wave371 release') + block('index.html', IE, i0, i1, 10, 'wi371', 'wave371 release') + TAIL)
open(H + '/wa371_undo.sql', 'w', encoding='utf8').write("-- 07/12/26 - wave371, undo (only if needed): puts the two pages back.\n" + block('c/index.html', [(n, o) for o, n in ce.EDITS], c1, c0, 1, 'wc371', 'wave371 undo') + block('index.html', [(n, o) for o, n in IE], i1, i0, 10, 'wi371', 'wave371 undo') + TAIL)
open(H + '/../c/index.html', 'w', encoding='utf8').write(c1)
print('index', md5(i0), '->', md5(i1), 'edit', len(IE[0][0]), '->', len(IE[0][1])); print('c', md5(c0), '->', md5(c1))
