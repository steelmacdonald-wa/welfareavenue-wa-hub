const {chromium}=require("/home/claude/work/repo/test/node_modules/playwright");const fs=require('fs');
const jobs=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
(async()=>{const b=await chromium.launch({executablePath:"/usr/bin/google-chrome"});
for(const j of jobs){const p=await b.newPage({viewport:{width:j.size,height:j.size},deviceScaleFactor:1});
const r=Math.round(j.size*j.r), m=Math.round(j.size*j.m);
await p.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${j.size}px;height:${j.size}px;border-radius:${r}px;background:${j.bg};display:flex;align-items:center;justify-content:center;overflow:hidden"><div style="width:${m}px;height:${m}px">${j.svg.replace('<svg ','<svg width="100%" height="100%" ')}</div></div></body></html>`);
await p.screenshot({path:j.out,omitBackground:true});await p.close();}
await b.close();})();
