const fs=require('fs');
let listeners=[]; let sheetCalls=[]; let els={};
global.document={addEventListener:(k,f)=>listeners.push(f),querySelector:(s)=>{ if(s.includes('data-w451ta')) return els.ta; if(s.includes('data-w451err')) return els.err; return null;}};
const S={ui:{}}; const E=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); const I=n=>'<i>'+n+'</i>';
const BY={7:{id:7,full_name:'Ana <b>',notes:null}}; const contact=id=>BY[String(id)]||null;
let updates=[]; let mode='ok';
const db={from:()=>({update:(row)=>({eq:(k,v)=>({select:async()=>{updates.push([row,v]); if(mode==='err') return {error:{message:'boom'}}; if(mode==='rls') return {data:[]}; return {data:[{id:v}]};}})})})};
const actor=()=>'steel@x'; const applyLocal=(id,p)=>Object.assign(BY[String(id)],p); let audits=[]; const audit=(...a)=>audits.push(a);
let toasts=[]; const toastS=m=>toasts.push(m); const contactSheet=id=>sheetCalls.push(String(id)); const repaintBehind=()=>{};
global.setTimeout=(f)=>f();
eval(fs.readFileSync('fn.js','utf8')+'\n;global.notesHtml=notesHtml;global.saveNote=saveNote;');
const assert=require('assert');
let h=notesHtml(BY[7]); assert(h.includes('Add a note')&&h.includes('No notes yet.')&&!h.includes('<b>'));
const click=(attr,val)=>{const t={getAttribute:k=>k===attr?val:null,disabled:false,closest:()=>t}; listeners[0]({target:t,preventDefault(){}}); return t;};
els.ta={value:'',focus(){},setSelectionRange(){}}; els.err={textContent:''};
click('data-w451edit','7'); assert(S.ui.cnote['7']===true); h=notesHtml(BY[7]); assert(h.includes('<textarea')&&h.includes('data-w451save="7"'));
(async()=>{
  els.ta.value='Met at the gala.\nLikes updates by phone.  \n';
  await saveNote('7'); assert.strictEqual(BY[7].notes,'Met at the gala.\nLikes updates by phone.'); assert(S.ui.cnote['7']===false); assert.deepStrictEqual(audits[0],[7,'details',null,'notes']); assert(toasts.length===1);
  h=notesHtml(BY[7]); assert(h.includes('>Edit<')&&h.includes('Met at the gala.'));
  // unchanged: no write
  S.ui.cnote['7']=true; const n=updates.length; await saveNote('7'); assert(updates.length===n&&S.ui.cnote['7']===false);
  // error keeps editor open with message
  S.ui.cnote['7']=true; els.ta.value='x'; mode='err'; await saveNote('7'); assert(els.err.textContent.includes('boom')&&S.ui.cnote['7']===true&&BY[7].notes!=='x');
  mode='rls'; els.err.textContent=''; await saveNote('7'); assert(els.err.textContent.includes('not open to you'));
  // clear note
  mode='ok'; els.ta.value='   '; await saveNote('7'); assert.strictEqual(BY[7].notes,null); assert.deepStrictEqual(updates[updates.length-1][0],{notes:null,updated_by:'steel@x'});
  click('data-w451edit','7'); click('data-w451x','7'); assert(S.ui.cnote['7']===false);
  console.log('all good', sheetCalls.length);
})().catch(e=>{console.error(e);process.exit(1)});
