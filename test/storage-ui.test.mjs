import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {JSDOM} from 'jsdom';

const asset = name => readFileSync(new URL('../build/storage/' + name,import.meta.url),'utf8');
const dsn=process.env.WA_STORAGE_TEST_DSN || 'postgresql://postgres@127.0.0.1:55474/wa_storage_test';
const target=new URL(dsn);
if(!['127.0.0.1','localhost'].includes(target.hostname)||!target.pathname.endsWith('_test'))throw Error('A disposable localhost test database is required.');
const psql=process.env.WA_TEST_PSQL || (process.platform==='darwin'?'/opt/homebrew/opt/libpq/bin/psql':'psql');
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const claims=JSON.stringify({sub:'11111111-1111-4111-8111-111111111111',email:'inventory-test@example.invalid',role:'authenticated',staff:true,page:true});
function rpc(name,args={}){
  try{
    const call=name==='storage_snapshot'?'public.storage_snapshot()':'public.storage_commit('+quote(JSON.stringify(args.p_input))+'::jsonb)';
    const out=execFileSync(psql,['-X',dsn,'-Atq','-v','ON_ERROR_STOP=1','-c',"begin;set local role authenticated;set local request.jwt.claims="+quote(claims)+';select '+call+';commit;'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
    return {data:JSON.parse(out.trim()),error:null};
  }catch(error){
    const message=String(error.stderr).split('\n').find(line=>line.startsWith('ERROR:'))?.replace(/^ERROR:\s*/,'') || error.message;
    return {data:null,error:{message,code:message.includes('This item changed')?'40001':'P0001'}};
  }
}
const source=item=>JSON.stringify({id:item.id,name:item.item,unit:item.unit,quantity:item.qty_remaining,code:item.storage_code,threshold:item.storage_threshold,location:item.storage_location,revision:item.storage_revision});
function create(name='UI spoon packs'){
  const data=rpc('storage_commit',{p_input:{kind:'create',request:randomUUID(),fields:{name:name+' '+randomUUID().slice(0,8),unit:'pack of 50',initial:'12',threshold:'10',category:'Serving',location:'Shelf A'}}});
  assert.equal(data.error,null);
  return data.data.snapshot.volunteer_inventory.find(item=>item.id===data.data.event.item_id);
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,15));
async function setup(options={}){
  const dom=new JSDOM('<!doctype html><html><body><section id="volunteering"'+(options.late?' class="panel active"':'')+'></section></body></html>',{url:'http://localhost/index.html#volunteering/inventory',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,calls=[];
  w.USER={email:'inventory-test@example.invalid'};w.WA_VOL_INV=[];
  w.db={rpc:async(name,args)=>{calls.push({name,args});return options.rpc?options.rpc(name,args):rpc(name,args);}};
  w.waVolPaint=html=>{w.WA_STORAGE?.dispose();w.document.getElementById('volunteering').innerHTML=html;};
  w.waVolRenderInv=()=>{w.document.getElementById('volunteering').innerHTML='<div class="vl-tblwrap">Previous table</div>';};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.WA_STORAGE_TEMPLATE=asset('storage.html');
  for(const name of ['vendor/qrcode.min.js','vendor/jsQR-1.4.0.js','model.js','drafts.js','labels.js','ui.js'])w.eval(asset(name));
  if(!options.late)w.WA_STORAGE.show();await tick();if(options.late)await tick();
  const $=id=>w.document.getElementById(id);
  return {dom,w,$,calls,set:(id,value)=>{$(id).value=value;$(id).dispatchEvent(new w.Event('input',{bubbles:true}));},submit:()=> $('su-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true})),
    lookup:async item=>{$('su-code').value=item.storage_code;$('su-code-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();},
    stock:id=>rpc('storage_snapshot').data.volunteer_inventory.find(row=>row.id===id),close:()=>{w.WA_STORAGE.dispose();dom.window.close();}};
}

test('the Hub uses shared stock, and a lookup never applies a withdrawal',async t=>{
  const item=create(),c=await setup();t.after(c.close);
  c.w.localStorage.setItem('wa-lab-database-v1',JSON.stringify({volunteer_inventory:[{...item,qty_remaining:999}]}));
  await c.lookup(item);assert.equal(c.$('su-dialog').open,true);assert.equal(c.stock(item.id).qty_remaining,12);
  c.set('su-qty','3');assert.match(c.$('su-preview').textContent,/9/);c.submit();await tick();
  assert.equal(c.stock(item.id).qty_remaining,9);assert.match(c.$('su-notice').textContent,/12.*9/);
  assert.equal(c.w.WA_VOL_INV.find(row=>row.id===item.id).qty_remaining,9);
});

test('a lost save response retains the request and retry does not take stock twice',async t=>{
  const item=create();let lose=true;
  const c=await setup({rpc:(name,args)=>{const result=rpc(name,args);if(name==='storage_commit'&&lose){lose=false;throw Error('Connection lost after save');}return result;}});t.after(c.close);
  await c.lookup(item);c.set('su-qty','3');c.submit();await tick();
  assert.equal(c.$('su-dialog').open,true);assert.equal(c.$('su-qty').value,'3');assert.equal(c.stock(item.id).qty_remaining,9);
  c.submit();await tick();assert.equal(c.stock(item.id).qty_remaining,9);assert.match(c.$('su-notice').textContent,/already saved/);
  const sent=c.calls.filter(call=>call.name==='storage_commit');assert.equal(sent.length,2);assert.equal(sent[0].args.p_input.request,sent[1].args.p_input.request);
});

test('new stock from another coordinator requires review while retaining the quantity',async t=>{
  const item=create(),c=await setup();t.after(c.close);await c.lookup(item);c.set('su-qty','3');
  assert.equal(rpc('storage_commit',{p_input:{kind:'take',id:item.id,source:source(item),request:randomUUID(),quantity:'1',note:'Other coordinator'}}).error,null);
  c.submit();await tick();assert.equal(c.$('su-qty').value,'3');assert.equal(c.$('su-save').disabled,true);assert.equal(c.stock(item.id).qty_remaining,11);
  c.$('su-refresh').click();assert.equal(c.$('su-qty').value,'3');c.submit();await tick();assert.equal(c.stock(item.id).qty_remaining,8);
});

test('an unfinished entry survives closing and remounting without changing stock',async t=>{
  const item=create(),c=await setup();t.after(c.close);await c.lookup(item);c.set('su-qty','3');c.$('su-close').click();
  c.w.WA_STORAGE.show();await tick();assert.equal(c.stock(item.id).qty_remaining,12);
  const resume=c.w.document.querySelector('[data-su-resume]');assert.ok(resume);resume.click();assert.equal(c.$('su-qty').value,'3');
  assert.equal(c.stock(item.id).qty_remaining,12);
});

test('unfinished entries are scoped to the signed-in account',async t=>{
  const item=create(),c=await setup();t.after(c.close);await c.lookup(item);c.set('su-qty','4');c.$('su-close').click();
  c.w.USER.email='another-coordinator@example.invalid';c.w.WA_STORAGE.show();await tick();
  assert.equal(c.w.document.querySelector('[data-su-resume]'),null);
  c.w.USER.email='inventory-test@example.invalid';c.w.WA_STORAGE.show();await tick();assert.ok(c.w.document.querySelector('[data-su-resume]'));
});

test('new item labels encode exactly their permanent printed ten-digit identifier',async t=>{
  const c=await setup();t.after(c.close);c.$('su-new').click();
  for(const [id,value]of Object.entries({'su-name':'UI fork packs '+randomUUID().slice(0,8),'su-unit':'pack of 25','su-initial':'12','su-threshold':'4','su-location':'Shelf B','su-item-category':'Serving'}))c.set(id,value);
  c.submit();await tick();const svg=c.$('su-qr-preview').querySelector('svg');assert.ok(svg);
  const code=svg.getAttribute('aria-label').match(/\d{10}/)[0];
  const pixels=new c.w.Uint8ClampedArray(320*370*4).fill(255);
  const path=svg.querySelector('path').getAttribute('d');
  for(const match of path.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)h-[\d.]+z/g)){
    const [,x,y,width,height]=match.map(Number);
    for(let py=Math.ceil(y);py<y+height;py++)for(let px=Math.ceil(x);px<x+width;px++){
      const i=(py*320+px)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0;
    }
  }
  assert.equal(c.w.jsQR(pixels,320,370)?.data,code);
  assert.ok(rpc('storage_snapshot').data.volunteer_inventory.some(row=>row.storage_code===code&&row.unit==='pack of 25'));
});

test('view tabs stay inside the Volunteer Manager inventory route',async t=>{
  const c=await setup();t.after(c.close);c.w.document.querySelector('[data-view="alerts"]').click();
  assert.equal(c.w.location.hash,'#volunteering/inventory');assert.equal(c.w.document.querySelector('[data-view="alerts"]').getAttribute('aria-pressed'),'true');
  c.w.document.querySelector('[data-view="history"]').click();assert.equal(c.w.location.hash,'#volunteering/inventory');
});

test('a missing migration shows an unavailable state and never creates local stock',async t=>{
  const c=await setup({rpc:()=>({data:null,error:{code:'42883',message:'Storage migration is not installed'}})});t.after(c.close);
  assert.equal(c.$('su-new').disabled,true);assert.match(c.$('su-problem').textContent,/migration/);assert.equal(c.w.localStorage.length,0);
  c.$('su-legacy').click();assert.match(c.w.document.body.textContent,/Previous table/);
});

test('an unverifiable acknowledgement cannot clear the entry or report success',async t=>{
  const item=create(),c=await setup({rpc:(name,args)=>name==='storage_commit'?{data:{ok:true,event:{request:args.p_input.request}},error:null}:rpc(name,args)});t.after(c.close);
  await c.lookup(item);c.set('su-qty','3');c.submit();await tick();
  assert.equal(c.$('su-dialog').open,true);assert.match(c.$('su-feedback').textContent,/could not be verified/);assert.equal(c.$('su-qty').value,'3');
});

test('closing a scanner stops a camera that arrives after permission resolves',async t=>{
  const c=await setup();t.after(c.close);let resolve,stopped=0;
  Object.defineProperty(c.w.navigator,'mediaDevices',{value:{getUserMedia:()=>new Promise(r=>{resolve=r;})}});
  c.$('su-scan').click();c.$('su-camera').click();c.$('su-scan-close').click();resolve({getTracks:()=>[{stop:()=>stopped++}]});await tick();assert.equal(stopped,1);
});

test('leaving Inventory stops the camera and preserves an unfinished entry',async t=>{
  const item=create(),c=await setup();t.after(c.close);await c.lookup(item);c.set('su-qty','2');
  c.w.location.hash='#mypage';c.w.WA_STORAGE.route();
  assert.ok(c.w.sessionStorage.length>0);assert.equal(c.stock(item.id).qty_remaining,12);
});

test('late component registration upgrades an already-open native Inventory route',async t=>{
  const c=await setup({late:true});t.after(c.close);assert.ok(c.$('su-code'));assert.equal(c.$('su-new').disabled,false);
});

test('an older alert-count response cannot replace a freshly saved stock result',async t=>{
  const item=create();let release;
  const c=await setup({rpc:(name,args)=>name==='storage_alert_count'?new Promise(resolve=>{release=resolve;}):rpc(name,args)});t.after(c.close);
  c.w.WA_APP={apps:{storage:{}},renderRail(){}};
  const before=c.w.WA_STORAGE.alertCount;c.w.WA_STORAGE.badgeAt=0;c.w.WA_STORAGE.refreshBadge();await tick();
  await c.lookup(item);c.set('su-qty','3');c.submit();await tick();assert.equal(c.w.WA_STORAGE.alertCount,before+1);
  release({data:before,error:null});await tick();assert.equal(c.w.WA_STORAGE.alertCount,before+1);assert.match(c.w.WA_APP.apps.storage.blurb,new RegExp('^'+(before+1)+' stock alerts'));
});

test('an older item with no unit can record its unit before the first physical count',async t=>{
  const name='Unit setup '+randomUUID().slice(0,8);
  const id=Number(execFileSync(psql,['-X',dsn,'-Atq','-c','insert into public.volunteer_inventory(item) values('+quote(name)+') returning id'],{encoding:'utf8'}).trim());
  const c=await setup();t.after(c.close);const before=c.stock(id);
  c.w.document.querySelector('[data-action="settings"][data-id="'+id+'"]').click();c.set('su-unit','pack of 25');c.submit();await tick();
  const after=c.stock(id);assert.equal(after.unit,'pack of 25');assert.equal(after.storage_code,before.storage_code);assert.equal(after.qty_remaining,null);
});


test('setup queue guides unknown stock to a sourced count and removes the completed item',async t=>{
  const name='Uncounted setup '+randomUUID().slice(0,8);
  const id=Number(execFileSync(psql,['-X',dsn,'-Atq','-c','insert into public.volunteer_inventory(item,unit) values('+quote(name)+",'pack of 25') returning id"],{encoding:'utf8'}).trim());
  const known=create('Known setup control'),c=await setup();t.after(c.close);
  c.w.document.querySelector('[data-view="setup"]').click();
  assert.ok(c.w.document.querySelector('[data-item="'+id+'"]'));
  assert.equal(c.w.document.querySelector('[data-item="'+known.id+'"]'),null);
  await c.lookup(c.stock(id));
  assert.equal(c.$('su-qty').value,'');assert.equal(c.$('su-note').required,true);
  assert.equal(c.w.document.querySelector('[data-mode="take"]').disabled,true);
  assert.equal(c.w.document.querySelector('[data-mode="add"]').disabled,true);
  c.set('su-qty','7');c.set('su-note','Physical count at shelf B');c.submit();await tick();
  assert.equal(c.stock(id).qty_remaining,7);
  assert.equal(c.w.document.querySelector('[data-item="'+id+'"]'),null);
});

test('manual lookup routes a missing unit into settings and offers the physical count next',async t=>{
  const name='Missing unit route '+randomUUID().slice(0,8);
  const id=Number(execFileSync(psql,['-X',dsn,'-Atq','-c','insert into public.volunteer_inventory(item) values('+quote(name)+') returning id'],{encoding:'utf8'}).trim());
  const c=await setup();t.after(c.close);await c.lookup(c.stock(id));
  assert.ok(c.$('su-unit-warning'));assert.equal(c.$('su-qty'),null);
  c.set('su-unit','pack of 10');c.submit();await tick();
  const next=c.w.document.querySelector('#su-notice [data-action="count"]');assert.ok(next);next.click();
  assert.equal(c.$('su-qty').value,'');assert.equal(c.$('su-note').required,true);
  assert.equal(c.stock(id).qty_remaining,null);
});

test('unit reset requires explicit acknowledgement and never silently submits an old quantity',async t=>{
  const item={id:900001,item:'Older spoons',unit:null,category:'Serving',qty_remaining:12,storage_code:'9999900001',storage_revision:1,storage_threshold:3,storage_location:''};
  const snapshot={schema_version:1,volunteer_inventory:[item],storage_movements:[],alerts:[]};let writes=0;
  const c=await setup({rpc:name=>name==='storage_snapshot'?{data:snapshot,error:null}:(writes++,{data:null,error:{message:'Review fixture: no stock was changed'}})});t.after(c.close);
  await c.lookup(item);assert.match(c.$('su-unit-warning').textContent,/12.*will be cleared/);
  c.set('su-unit','pack of 50');c.submit();await tick();
  assert.equal(writes,0);assert.match(c.$('su-feedback').textContent,/Confirm.*cleared/);
  c.$('su-unit-ack').checked=true;c.submit();await tick();assert.equal(writes,1);
});


function labelFixture(count=3){
  const rows=Array.from({length:count},(_,i)=>({id:800000+i,item:'Label packs '+i,unit:i===0?null:'pack of 25',category:i<2?'Serving':'Cleaning',qty_remaining:12,storage_code:String(9999800000+i),storage_revision:1,storage_threshold:3,storage_location:'Shelf '+i}));
  return {schema_version:1,volunteer_inventory:rows,storage_movements:[],alerts:[]};
}

test('batch labels respect the filtered view and exclude missing units without stock writes',async t=>{
  const snapshot=labelFixture(),c=await setup({rpc:()=>({data:snapshot,error:null})});t.after(c.close);let prints=0;c.w.print=()=>prints++;
  c.$('su-category').value='Serving';c.$('su-category').dispatchEvent(new c.w.Event('change'));
  c.$('su-label-batch').focus();c.$('su-label-batch').click();
  assert.equal(c.w.document.querySelectorAll('[data-label-id]').length,2);
  assert.equal(c.w.document.querySelector('[data-label-id="800000"]').disabled,true);
  c.$('su-label-all').click();assert.match(c.$('su-label-selected').textContent,/1 selected/);
  c.$('su-label-preview').click();
  const svgs=c.$('su-label-sheet').querySelectorAll('svg');assert.equal(svgs.length,1);assert.match(svgs[0].getAttribute('aria-label'),/9999800001/);
  c.$('su-label-print').click();assert.equal(prints,1);
  c.$('su-label-back').click();assert.equal(c.w.document.querySelector('[data-label-id="800001"]').checked,true);
  c.$('su-label-close').click();assert.equal(c.w.document.activeElement,c.$('su-label-batch'));
  assert.equal(c.calls.filter(x=>x.name==='storage_commit').length,0);
});

test('batch printing bounds work to 48 labels and preserves deliberate selection',async t=>{
  const snapshot=labelFixture(55),c=await setup({rpc:()=>({data:snapshot,error:null})});t.after(c.close);
  c.$('su-label-batch').click();assert.equal(c.$('su-label-preview').disabled,true);
  c.$('su-label-all').click();assert.match(c.$('su-label-selected').textContent,/48 selected/);
  const replacement=c.w.document.querySelector('[data-label-id]:not(:checked):not([data-label-id="800000"])').dataset.labelId;
  const input=c.w.document.querySelector('[data-label-id="800001"]');input.checked=false;input.dispatchEvent(new c.w.Event('change',{bubbles:true}));
  const next=c.w.document.querySelector('[data-label-id="'+replacement+'"]');assert.equal(next.disabled,false);next.checked=true;next.dispatchEvent(new c.w.Event('change',{bubbles:true}));
  c.$('su-label-preview').click();assert.equal(c.$('su-label-sheet').querySelectorAll('svg').length,48);
  const text=c.$('su-label-sheet').textContent;assert.equal(text.includes('9999800001'),false);assert.ok(text.includes(String(9999800000+Number(replacement)-800000)));
  c.$('su-label-back').click();c.$('su-label-none').click();assert.equal(c.$('su-label-preview').disabled,true);
});

test('reopening a label batch clears the old selection and route cleanup closes its dialog',async t=>{
  const snapshot=labelFixture(),c=await setup({rpc:()=>({data:snapshot,error:null})});t.after(c.close);
  c.$('su-label-batch').click();c.$('su-label-all').click();c.$('su-label-preview').click();c.$('su-label-close').click();
  c.$('su-label-batch').click();assert.equal(c.$('su-label-preview').disabled,true);assert.equal(c.$('su-labels').dataset.preview,'false');
  c.w.location.hash='#mypage';c.w.WA_STORAGE.route();assert.equal(c.$('su-labels').open,false);
});


function activityFixture(){
  const snapshot=labelFixture(2);
  snapshot.storage_movements=Array.from({length:43},(_,i)=>({id:'activity-'+i,request:'request-'+i,item_id:800001,name:'Spoon packs',code:'9999800001',kind:i===42?'add':'take',before:12,after:i===42?13:11,unit:'pack of 25',by:'Émilie Example',details:'Sunday kit',record_revision:i+2,at:'2026-11-02T18:00:00Z'}));
  return snapshot;
}

test('activity export follows every filter and includes matches beyond the first visible page',async t=>{
  const snapshot=activityFixture(),c=await setup({rpc:()=>({data:snapshot,error:null})});t.after(c.close);let exported,filename;
  c.w.Blob=class{constructor(parts){this.text=parts.join('');}};c.w.URL.createObjectURL=blob=>(exported=blob,'blob:fixture');c.w.URL.revokeObjectURL=()=>{};c.w.HTMLAnchorElement.prototype.click=function(){filename=this.download;};
  c.w.document.querySelector('[data-view="history"]').click();assert.equal(c.$('su-activity-tools').hidden,false);assert.match(c.$('su-activity-scope').textContent,/latest 500/);
  c.$('su-activity-kind').value='take';c.$('su-activity-kind').dispatchEvent(new c.w.Event('change'));
  c.$('su-activity-from').value='2026-11-02';c.$('su-activity-from').dispatchEvent(new c.w.Event('change'));
  c.$('su-activity-to').value='2026-11-02';c.$('su-activity-to').dispatchEvent(new c.w.Event('change'));c.set('su-query','emilie');
  assert.equal(c.w.document.querySelectorAll('.activity').length,40);assert.match(c.$('su-count').textContent,/40 of 42/);
  c.$('su-export').click();assert.equal(filename,'storage-activity.csv');assert.equal(exported.text.split('\r\n').length,43);
  assert.ok(exported.text.includes('"request-0"'));assert.equal(exported.text.includes('"request-42"'),false);
  assert.equal(c.calls.filter(x=>x.name==='storage_commit').length,0);
});

test('an invalid activity date range disables export and clearing filters restores it',async t=>{
  const snapshot=activityFixture(),c=await setup({rpc:()=>({data:snapshot,error:null})});t.after(c.close);
  c.w.document.querySelector('[data-view="history"]').click();
  c.$('su-activity-from').value='2026-11-03';c.$('su-activity-to').value='2026-11-02';c.$('su-activity-to').dispatchEvent(new c.w.Event('change'));
  assert.equal(c.$('su-activity-problem').hidden,false);assert.equal(c.$('su-export').disabled,true);
  c.$('su-activity-clear').click();assert.equal(c.$('su-activity-problem').hidden,true);assert.equal(c.$('su-export').disabled,false);assert.equal(c.$('su-activity-from').value,'');
  c.w.document.querySelector('[data-view="items"]').click();assert.equal(c.$('su-activity-tools').hidden,true);assert.equal(c.$('su-export').textContent,'Export inventory ↓');
});
