import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const context={window:{},Intl,Date};runInNewContext(readFileSync(new URL('../build/storage/model.js',import.meta.url),'utf8'),context);
const M=context.window.WA_STORAGE_MODEL;
const event=(extra={})=>({name:'Spoon packs',item_id:1,code:'1000000001',kind:'take',before:3,after:0,unit:'pack of 50',by:'Alex Example',details:'Sunday kit',request:'request-one',record_revision:2,at:'2026-11-02T18:00:00Z',...extra});
const data=events=>({volunteer_inventory:[{id:1,category:'Serving'},{id:2,category:'Cleaning'}],storage_movements:events});

test('activity search combines category, action, actor, notes and accent folding',()=>{
  const records=data([event(),event({item_id:2,name:'Gloves',kind:'add'}),event({by:'Émilie Example',request:'found',details:'Back shelf'})]);
  const matched=M.activityRows(records,{category:'Serving',kind:'take',query:'emilie'});
  assert.equal(matched.length,1);assert.equal(matched[0].request,'found');
  assert.equal(M.activityRows(records,{query:'back shelf'}).length,1);
  assert.equal(M.activityRows(records,{query:'1000000001'}).length,3);
});

test('activity date bounds use inclusive Toronto calendar days across the clock change',()=>{
  const records=data([
    event({request:'october',at:'2026-11-01T03:59:59Z'}),
    event({request:'first-hour',at:'2026-11-01T05:30:00Z'}),
    event({request:'repeated-hour',at:'2026-11-01T06:30:00Z'}),
    event({request:'last-second',at:'2026-11-02T04:59:59Z'}),
    event({request:'november2',at:'2026-11-02T05:00:00Z'})
  ]);
  const matched=M.activityRows(records,{from:'2026-11-01',to:'2026-11-01'});
  assert.equal(matched.map(row=>row.request).join(','),'last-second,repeated-hour,first-hour');
});

test('reversed and invalid date ranges fail explicitly instead of returning a misleading export',()=>{
  for(const range of [{from:'2026-11-03',to:'2026-11-02'},{from:'2026-02-30'},{to:'not-a-date'}])assert.throws(()=>M.activityRows(data([]),range),/date/);
});

test('filtering and empty results leave the loaded server history intact',()=>{
  const records=data([event(),event({kind:'add'})]),before=JSON.stringify(records);
  assert.equal(M.activityRows(records,{query:'missing'}).length,0);
  assert.equal(M.activityRows(records).length,2);assert.equal(JSON.stringify(records),before);
});

test('activity CSV keeps zero distinct from unknown and signed numeric changes usable',()=>{
  const csv=M.activityCSV([event(),event({before:null,after:0})]);
  const lines=csv.split('\r\n');assert.match(lines[1],/"3","0","-3"/);assert.match(lines[2],/"","0",""/);
});

test('CSV neutralizes formula-like user text and quotes delimiters and line breaks',()=>{
  const csv=M.activityCSV([event({name:'=SUM(1,2)',by:' +actor',details:'"quoted"\nsecond line',request:'@request'})]);
  assert.ok(csv.includes('"\'=SUM(1,2)"'));assert.ok(csv.includes('"\' +actor"'));assert.ok(csv.includes('"\'@request"'));
  assert.ok(csv.includes('"""quoted""\nsecond line"'));
});

test('exported UTC timestamps preserve the instant for non-UTC server receipt offsets',()=>{
  assert.ok(M.activityCSV([event({at:'2026-11-02T13:00:00-05:00'})]).includes('"2026-11-02T18:00:00.000Z"'));
});
