import json,subprocess
css=open('c.css').read().replace('\n','').replace('\\','\\\\').replace("'","\\'")
js=open('a.js').read().replace('@@B@@',open('b.js').read()).replace('@@CSS@@',css)
open('full.js','w').write(js)
m=subprocess.run(['npx','terser','full.js','-c','-m','--format','ascii_only=true,comments=/wave448/'],capture_output=True,text=True); assert m.returncode==0,m.stderr
s=open('/home/claude/live.html').read()
E=json.load(open('edits.json'))
for x,y in E: assert s.count(x)==1,(s.count(x),x[:90])
for x,y in E: s=s.replace(x,y)
for x,y in [("'The staffing rules, who emails come from, automatic messages, role owners and the page tour'","'Who each event needs, the messages and the community'"),("'Saved to shared inventory after confirmation'","'Saved for everyone when you press the button'")]:
    assert s.count(x)==2; s=s.replace(x,y)
block='<script>\n'+m.stdout.strip()+'\n</script>\n'
i=s.rindex('</body>'); out=s[:i]+block+s[i:]
open('cand.html','w').write(out); open('block.html','w').write(block); print(len(block), block.count('$b$'), all(ord(c)<128 for c in block))
