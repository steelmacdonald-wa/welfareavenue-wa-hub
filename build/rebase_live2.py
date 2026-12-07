#!/usr/bin/env python3
"""Re-base build/src on the live Hub page (06/12/26, wave366).

rebase_live.py dates from wave117 and expects the build-time remaps that the wave134 audit removed.
This one splits the live page at every wave header ("/* ====\n   WA v<n> ..."), writes each block to the
segment whose own header carries the same wave number (in order), names blocks the repo does not have
<n>_wave<n>.seg, rewrites MANIFEST.txt in the live order (a segment's # notes move with it) and ends by
checking that the plain build reproduces the live page byte for byte.

  python3 rebase_live2.py live.html
"""
import hashlib, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'src')
H = re.compile(r'^/\* =+\n\s+WA v(\d+[a-z]*)', re.M)
rd = lambda p: open(p, encoding='utf-8', newline='').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)

live = rd(sys.argv[1])
lines = [l.rstrip('\n') for l in open(os.path.join(SRC, 'MANIFEST.txt'), encoding='utf-8')]
notes, names, pend = {}, [], []
for l in lines:
    if not l.strip(): continue
    if l.startswith('#'): pend.append(l); continue
    names.append(l.strip()); notes[l.strip()] = pend; pend = []
trailing_notes = pend
tail = rd(os.path.join(SRC, '999_tail.seg'))
assert live.endswith(tail), 'the live page does not end with 999_tail'
body = live[:len(live) - len(tail)]
starts = [m.start() for m in H.finditer(body)]
ids = [m.group(1) for m in H.finditer(body)]
blocks = [body[a:b] for a, b in zip(starts, starts[1:] + [len(body)])]
# repo segments: their own header ids
repo = []
for n in names:
    if n in ('000_head_base', '999_tail'): continue
    hs = H.findall(rd(os.path.join(SRC, n + '.seg')))
    repo.append([n, hs[0] if hs else None, len(hs), False])
out, changed, added, i = [('000_head_base', body[:starts[0]])], [], [], 0
while i < len(blocks):
    wid = ids[i]
    cand = next((r for r in repo if not r[3] and r[1] == wid), None)
    if cand:
        k = cand[2]; text = ''.join(blocks[i:i + k]); cand[3] = True; name = cand[0]; i += k
    else:
        name = '%s_wave%s' % (wid, wid); n2 = 2
        while any(o[0] == name for o in out) or name in names: name = '%s_wave%s_%d' % (wid, wid, n2); n2 += 1
        text = blocks[i]; i += 1; added.append((name, len(text.encode())))
    out.append((name, text))
out.append(('999_tail', tail))
lost = [r[0] for r in repo if not r[3]]
for name, text in out:
    p = os.path.join(SRC, name + '.seg')
    if not os.path.exists(p) or rd(p) != text:
        if os.path.exists(p): changed.append(name)
        wr(p, text)
man = []
for name, _ in out:
    man += notes.get(name, []) + [name]
if lost: man += ['# not in the live page at the %s re-base (kept for reference, not built):' % 'wave366'] + ['# ' + n for n in lost]
wr(os.path.join(SRC, 'MANIFEST.txt'), '\n'.join(man + trailing_notes) + '\n')
built = ''.join(t for _, t in out)
print('blocks', len(blocks), 'changed', len(changed), 'added', added, 'lost', lost)
print('match' if built == live else 'MISMATCH', hashlib.md5(built.encode()).hexdigest(), hashlib.md5(live.encode()).hexdigest())
