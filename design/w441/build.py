import subprocess,hashlib,re,json
s=open('/home/claude/live.html',encoding='utf-8').read()
ed=[]
def e(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:80]); s=s.replace(a,b); ed.append([a,b,n])
e("['todo', 'To do'], ['messages', 'Messages'], ['plan', 'Plan'], ['day', 'Itinerary']","['todo', 'What\\u2019s next'], ['messages', 'Messages'], ['plan', 'Plan'], ['day', 'Itinerary']")
e("    var th = todoHtml(c); if (tb.__h !== th) { tb.innerHTML = th; tb.__h = th; }\n","    var th = todoHtml(c); if (tb.__h !== th) { tb.innerHTML = th; tb.__h = th; }\n    try { if (window.w441) window.w441.event(r, S.tab); } catch (e441) { console.warn('w441', e441); }\n")
e("""if (t[0] === 'todo' && c.todo) n = '<span class="n warn" aria-label="' + c.todo + ' steps for a person now">' + c.todo + '</span>';""","")
e("    if (over) h += '<div class=\"w342cheer in\">'","    if (over && window.w441) h += '<button type=\"button\" class=\"w342btn sm w441play\" data-vm=\"playgo\">Wayfinder can help</button>';\n    if (over) h += '<div class=\"w342cheer in\">'")
e("    var sig = S.pool.length + '|' + schoolsOf(S.pool).length;\n","    if (window.w441) { window.w441.toronto(root); return; }\n    var sig = S.pool.length + '|' + schoolsOf(S.pool).length;\n")
e("    if (el.__h !== html) { el.innerHTML = html; el.__h = html; }\n  }\n  function repaintEvent","    if (el.__h !== html) { el.innerHTML = html; el.__h = html; }\n    try { if (window.w441) window.w441.plays(); } catch (e441) { /* fine */ }\n  }\n  function repaintEvent")
css=re.sub(r'/\*.*?\*/','',open('w441.css').read()); css=re.sub(r'\s*\n\s*','',css)
js=subprocess.run(['npx','--yes','terser','w441.js','-c','-m','--comments','false'],capture_output=True,text=True); assert js.returncode==0,js.stderr
js=js.stdout.strip().replace('</script','<\\/script')
blk='<style id="w441css">'+css+'</style>\n<script>\n/* WA v441 the Volunteer Manager on one design, and Wayfinder where you work (19/12/26). Source: design/w441 in the repo. */\n'+js+'\n</script>\n'
i=s.rindex('</body>'); s=s[:i]+blk+s[i:]
open('cand.html','w',encoding='utf-8').write(s); open('block.html','w').write(blk); json.dump(ed,open('edits.json','w'))
print(len(blk),hashlib.md5(s.encode()).hexdigest())
