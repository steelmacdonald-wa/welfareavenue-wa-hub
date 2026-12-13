/* Per-tab recovery. Drafts never apply inventory changes or generate replacement request IDs. */
(() => {
  'use strict';
  const M=window.WA_STORAGE_MODEL,KEY='wa-hub-storage-work-v1',LIMIT=20;
  const clone=v=>JSON.parse(JSON.stringify(v)),kinds=['take','add','count','settings','create'];
  const movement=k=>['take','add','count'].includes(k),validId=v=>/^\d{1,12}$/.test(String(v));
  const key=(kind,id)=>kind==='create'?'create':String(id)+':'+(movement(kind)?'movement':'settings');
  const names={take:'Take out',add:'Add stock',count:'Physical count',settings:'Item settings',create:'New item'};
  const fieldLimits=kind=>movement(kind)?{quantity:30,note:500}:kind==='settings'?{name:100,unit:80,location:80,threshold:30}:{name:100,location:80,threshold:30,unit:80,initial:30,category:80};
  function base(item){if(!item)return null;return {id:item.id,item:item.item,unit:item.unit,qty_remaining:item.qty_remaining??null,storage_code:item.storage_code,storage_threshold:item.storage_threshold??null,storage_location:item.storage_location||'',category:item.category||'',storage_revision:Number(item.storage_revision||0)};}
  function input(entry){return {kind:entry.kind,id:entry.id??undefined,source:entry.source,request:entry.request,...(movement(entry.kind)?{quantity:entry.fields.quantity,note:entry.fields.note}:{fields:clone(entry.fields)})};}
  function valid(entry){
    if(!entry||!kinds.includes(entry.kind)||typeof entry.request!=='string'||!/^[a-zA-Z0-9-]{8,100}$/.test(entry.request)||typeof entry.source!=='string'||entry.source.length>5000||typeof entry.updated_at!=='string'||!Number.isFinite(Date.parse(entry.updated_at))||!entry.fields||Array.isArray(entry.fields))return false;
    const limits=fieldLimits(entry.kind);if(Object.keys(entry.fields).length!==Object.keys(limits).length||Object.entries(limits).some(([k,n])=>typeof entry.fields[k]!=='string'||entry.fields[k].length>n))return false;
    if(entry.kind==='create')return entry.id==null&&entry.base==null&&entry.source==='';
    const b=entry.base;return validId(entry.id)&&b&&String(b.id)===String(entry.id)&&typeof b.item==='string'&&b.item.length<=100&&typeof b.storage_location==='string'&&b.storage_location.length<=80&&(b.unit==null||typeof b.unit==='string'&&b.unit.length<=80)&&M.code(b.storage_code)&&Number.isSafeInteger(b.storage_revision)&&b.storage_revision>=0&&M.source(b)===entry.source;
  }
  function parse(raw){if(raw==null)return {version:1,entries:{}};let value;try{value=JSON.parse(raw);}catch(_){throw Error('Saved entries could not be read. Their recovery data was not replaced.');}if(value?.version!==1||!value.entries||Array.isArray(value.entries)||typeof value.entries!=='object'||Object.keys(value.entries).length>LIMIT||Object.entries(value.entries).some(([k,e])=>!valid(e)||key(e.kind,e.id)!==k))throw Error('Saved entries need review. Their recovery data was not replaced.');return value;}
  function capture({kind,item,source,request,fields},now=new Date().toISOString()){const entry={kind,id:kind==='create'?null:item.id,base:base(item),source:source||'',request,fields:clone(fields),updated_at:now};if(!valid(entry))throw Error('This entry could not be protected for reload. Keep its fields or copy it before leaving.');return entry;}
  function inspect(entry,data){
    const events=(data.storage_movements||[]).filter(e=>e?.request===entry.request);
    if(events.length){if(events.length!==1||!M.receipt(events[0],input(entry)))return {status:'blocked',message:'This request ID has different or unreadable saved history. The entry is kept; check Activity before recording anything again.'};return {status:'applied',event:events[0]};}
    if(entry.kind==='create')return {status:'pending',current:null};
    const current=data.volunteer_inventory.find(r=>String(r.id)===String(entry.id));if(!current)return {status:'missing',message:'The original item is unavailable. Copy this entry before starting with a current item.'};
    if(current.storage_code!==entry.base.storage_code)return {status:'identity',current,message:'This item’s printed code changed. The old entry is kept; use a current label for a new entry.'};
    return {status:M.source(current)===entry.source?'pending':'changed',current};
  }
  const defaults=item=>({name:item.item,unit:item.unit||'',location:item.storage_location||'',threshold:item.storage_threshold==null?'':String(item.storage_threshold)});
  function compare(entry,current){
    const rows=[],labels={item:'Item name',unit:'Unit',qty_remaining:'Quantity',storage_threshold:'Alert below',storage_location:'Location',storage_code:'Printed code'};
    for(const [field,label]of Object.entries(labels))if(String(entry.base[field]??'')!==String(current[field]??''))rows.push({field,label,before:entry.base[field]??null,current:current[field]??null});
    const original=defaults(entry.base),saved=defaults(current),conflicts=entry.kind==='settings'?Object.keys(original).filter(k=>entry.fields[k]!==original[k]&&saved[k]!==original[k]&&entry.fields[k]!==saved[k]):[];
    return {rows,conflicts,unitChanged:movement(entry.kind)&&String(entry.base.unit||'')!==String(current.unit||''),original,saved};
  }
  function rebase(entry,current,{choices={},unitChecked=false,request}={}){
    if(!current||current.storage_code!==entry.base.storage_code)throw Error('The original printed code no longer matches. Start with a current item.');
    const changes=compare(entry,current);if(changes.unitChanged&&!unitChecked)throw Error('Check that your quantity is expressed in the current recorded unit.');
    const next=clone(entry);if(entry.kind==='settings')for(const field of Object.keys(changes.original)){if(changes.conflicts.includes(field)){if(!['mine','saved'].includes(choices[field]))throw Error('Choose which '+field+' value to keep.');next.fields[field]=choices[field]==='mine'?entry.fields[field]:changes.saved[field];}else if(entry.fields[field]===changes.original[field])next.fields[field]=changes.saved[field];}
    next.base=base(current);next.source=M.source(current);next.request=request;next.updated_at=new Date().toISOString();if(!valid(next))throw Error('The reviewed entry could not be prepared.');return next;
  }
  function create(storage,scope){
    const storageKey=KEY+':'+scope;
    const read=()=>parse(storage.getItem(storageKey));return {read,raw:()=>storage.getItem(storageKey),save(entry){if(!valid(entry))throw Error('The entry could not be protected for reload.');const store=read(),id=key(entry.kind,entry.id);if(!store.entries[id]&&Object.keys(store.entries).length>=LIMIT)throw Error('Twenty entries are already kept in this tab. Save or discard one before protecting another.');store.entries[id]=clone(entry);storage.setItem(storageKey,JSON.stringify(store));return entry;},remove(id,request){const store=read();if(store.entries[id]?.request!==request)return false;delete store.entries[id];if(Object.keys(store.entries).length)storage.setItem(storageKey,JSON.stringify(store));else storage.removeItem(storageKey);return true;}};
  }
  function text(entry){return ['LOCAL STORAGE ENTRY COPY — CHECK ACTIVITY BEFORE REUSING',names[entry.kind],entry.base?.item||entry.fields.name||'New item','Printed code: '+(entry.base?.storage_code||'Not generated'),...Object.entries(entry.fields).map(([k,v])=>k+': '+v),'Request: '+entry.request,'No stock change is established by this copy. Check Activity for its request ID.'].join('\n');}
  window.WA_STORAGE_DRAFTS={KEY,LIMIT,key,names,movement,base,input,valid,parse,capture,inspect,compare,rebase,create,text};
})();
