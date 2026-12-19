const { chromium } = require('playwright'); const fs=require('fs');
const R=require('path').join(__dirname,'..')+'/';
const PAGE=fs.readFileSync(R+'build/give/index.html','utf8');
const H=fs.readFileSync(R+'build/site/_headers','utf8').split('\n');
const CSP=(H[H.indexOf('/give/*')+1]||'').replace(/^\s*Content-Security-Policy:\s*/,'');
(async()=>{
  const b=await chromium.launch(); 
  for (const sc of [{name:'complete',body:{complete:true,waiting:false}},{name:'waiting',body:{complete:true,waiting:true}},{name:'unfinished',body:{complete:false,waiting:false}}]) {
    const ctx=await b.newContext(); const page=await ctx.newPage(); const hits=[], csp=[], errs=[];
    page.on('console',m=>{ if(/Content Security Policy/.test(m.text())) csp.push(m.text().slice(0,160)); });
    page.on('pageerror',e=>errs.push(String(e)));
    page.on('request',r=>{ const u=r.url(); if(/conversion\/11436485356|pagead\/(1p-)?conversion/.test(u)) hits.push(u); });
    await page.route('https://hub.welfareavenue.com/give**', r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',headers:{'Content-Security-Policy':CSP},body:PAGE}));
    await page.route('https://fonts.googleapis.com/**', r=>r.fulfill({status:200,contentType:'text/css',body:''}));
    await page.route('https://zwnmulmnvopclzcvytce.supabase.co/functions/v1/donate**', r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(Object.assign({ok:true,paid:true,frequency:'once',amount:51.81,currency:'CAD',first_name:'Test',thanks:'Thanks',receipt_note:'',monthly_note:'',org:{},lang:'en',fr:{}},sc.body))}));
    const sid='cs_live_'+'a1B2'.repeat(15);
    await page.goto('https://hub.welfareavenue.com/give/thanks?session_id='+sid); await page.waitForTimeout(6000);
    const n1=hits.length; await page.reload(); await page.waitForTimeout(5000);
    const u=hits[0]?new URL(hits[0]):null;
    console.log(sc.name, n1, hits.length); hits.forEach(h=>{const x=new URL(h); console.log('  ',x.host+x.pathname.slice(0,60), 'label='+x.searchParams.get('label'),'value='+x.searchParams.get('value'),'cur='+x.searchParams.get('currency_code'),'oidlen='+(x.searchParams.get('oid')||'').length);});
    await ctx.close();
  }
  await b.close();
})();
