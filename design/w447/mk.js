const fs=require('fs');const {launch,fresh}=require('/home/claude/w441/boot');const D=require('./designs');const fx=require('/home/claude/w441/fx.json');
(async()=>{const b=await launch();const f=await fresh(b,{candidate:'/home/claude/live.html',fixture:fx,hash:'#mypage',rpcs:{is_wa_staff:true},wait:2500});
console.log(await f.ev(()=>Object.keys(w202.MAIL202)));
const out=await f.ev(D=>{const M=w202.MAIL202,o={};for(const k in D){const d=M.clean?M.clean(D[k].design):D[k].design;const r=(M.render||M.html||M.toHtml)(d);o[k]={design:d,html:typeof r==='string'?r:r.html,text:M.renderText(d)}}return o},D);
for(const k in out)Object.assign(out[k],{name:D[k].name,subject:D[k].subject,preheader:D[k].preheader});fs.writeFileSync('out.json',JSON.stringify(out));console.log(Object.keys(out).map(k=>[k,out[k].html.length,(out[k].text||'').length]),f.errs);await b.close()})()
