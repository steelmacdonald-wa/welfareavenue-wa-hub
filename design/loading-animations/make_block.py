import subprocess,sys
src,out=sys.argv[1],sys.argv[2]
subprocess.run(['node_modules/.bin/terser',src,'-c','passes=2','-m','--ascii-only','-o','/tmp/_m.js'],check=True)
m=open('/tmp/_m.js',encoding='utf-8').read()
m=''.join(ch if ord(ch)<128 else ('\\u%04x'%ord(ch) if ord(ch)<0x10000 else ''.join('\\u%04x'%u for u in divmod(ord(ch)-0x10000,0x400) and [0xD800+((ord(ch)-0x10000)>>10),0xDC00+((ord(ch)-0x10000)&0x3FF)])) for ch in m)
c=open('comment.txt').read()
b='<script>\n'+c+m.rstrip('\n')+'\n</script>\n'
open(out,'w').write(b)
