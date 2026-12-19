import json,subprocess # New applicants
js=open('c.js').read().replace('@@CSS@@',open('c.css').read().replace('\n','').replace('\\','\\\\').replace("'","\\'"))
open('full.js','w').write(js)
m=subprocess.run(['npx','terser','full.js','-c','-m','--format','ascii_only=true,comments=/wave444/'],capture_output=True,text=True); assert m.returncode==0,m.stderr
open('min.js','w').write(m.stdout)
s=open('/home/claude/live.html').read()
for x,y in json.load(open('edits.json')):
    assert s.count(x)==1,x
    s=s.replace(x,y)
block='<script>\n'+m.stdout.strip()+'\n</script>\n'
i=s.rindex('</body>'); out=s[:i]+block+s[i:]
open('cand.html','w').write(out); open('block.html','w').write(block); print(len(block), block.count('$b$'), all(ord(c)<128 for c in block), out.count('</body>'))
