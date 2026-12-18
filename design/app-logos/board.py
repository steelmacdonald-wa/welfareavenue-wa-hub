import sys, json; sys.path.insert(0,'/home/claude/w413'); from apps import *
src = open('/home/claude/hublogo/gen.py').read().split("files, boards = {}, {}")[0]; ns = {}; exec(src, ns)
HF, BF, head, foot = ns['HF'], ns['BF'], ns['head'], ns['foot']
def tile(k, bg, size):
    r = round(size * .225); bd = 'box-shadow: inset 0 0 0 1px rgba(16,63,57,.16);' if bg == C else ''
    sc = .84 if k == 'hub' else 1.0
    inner = svg(k).replace('<svg ', f'<svg role="img" aria-label="{k} app logo" width="{round(size*sc)}" height="{round(size*sc)}" ')
    return f'<div style="width: {size}px; height: {size}px; border-radius: {r}px; background: {bg}; {bd} overflow: hidden; display: flex; align-items: center; justify-content: center; flex: none">{inner}</div>'
W, H = 1300, 800
cards = ''
for k, n, bg, f, why in APPS:
    cards += f'''<div style="background: {C}; border-radius: 18px; border: 1px solid rgba(16,63,57,.12); padding: 18px; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; gap: 14px; align-items: flex-end">{tile(k, bg, 96)}<div style="display: flex; gap: 8px; align-items: flex-end">{tile(k, bg, 40)}{tile(k, bg, 24)}</div></div>
<div style="{HF}; font-weight: 600; font-size: 24px; text-transform: uppercase; color: {G}; line-height: 1">{n}</div>
<p style="margin: 0; font-size: 13px; line-height: 1.45; color: rgba(31,32,30,.78)">{why}</p></div>'''
body = f'''<div style="width: {W}px; height: {H}px; box-sizing: border-box; background: #F4EEE3; padding: 44px 48px; display: flex; flex-direction: column; gap: 22px; {BF}; color: {K}">
<div style="font-size: 12px; font-weight: 700; letter-spacing: 3px; color: {P}">THE APPS</div>
<h1 style="margin: 0; {HF}; font-weight: 600; font-size: 52px; line-height: 1; text-transform: uppercase; color: {G}">A logo for every app</h1>
<div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px">{cards}</div>
<p style="margin: 0; font-size: 14px; line-height: 1.5; color: rgba(31,32,30,.78)">Only the five brand colours, two tiles of each. Every mark carries a piece of the work: the meals, the people we serve, the team, the hearts from our doodles.</p>
</div>
'''
open('/home/claude/hublogo/project/AppLogos.dc.html', 'w').write(head.format(title='A logo for every app') + body + foot.format(w=W, h=H))
cv = json.load(open('/home/claude/hublogo/project/canvas.json'))
cv['boards']['AppLogos.dc.html'] = {"x": 0, "y": 3040, "w": W, "h": H, "title": "A logo for every app"}
if 'AppLogos.dc.html' not in cv['order']: cv['order'].append('AppLogos.dc.html')
json.dump(cv, open('/home/claude/hublogo/project/canvas.json', 'w'), indent=1)
print('ok')
