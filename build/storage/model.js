/* Shared stock is read from Supabase; browser storage holds unfinished entries only. */
(() => {
  'use strict';
  const canonical = value => JSON.stringify(value, Object.keys(value).sort());
  const code = value => typeof value === 'string' && /^\d{10}$/.test(value);
  const whole = value => /^(?:0|[1-9]\d*)$/.test(String(value)) && Number(value) <= 1000000 ? Number(value) : null;
  const quantity = value => value == null || String(value).trim() === '' ? null : /^(?:\d+\.?\d*|\.\d+)$/.test(String(value)) && Number(value) <= 1000000 ? Number(value) : null;
  const threshold = value => value == null || value === '' ? null : whole(value);
  const source = item => canonical({id:item.id,name:item.item,unit:item.unit,quantity:quantity(item.qty_remaining),code:item.storage_code,
    threshold:item.storage_threshold ?? null,location:item.storage_location || '',revision:Number(item.storage_revision || 0)});
  function same(left, right) {
    if (left === right) return true;
    if (left == null || right == null || typeof left !== typeof right) return false;
    if (typeof left !== 'object') return false;
    const keys = Object.keys(left).sort();
    return keys.join('|') === Object.keys(right).sort().join('|') && keys.every(key => same(left[key], right[key]));
  }
  const content = input => Object.fromEntries(Object.entries(input).filter(([key,value]) => key !== 'source' && key !== 'request' && value !== undefined));
  function receipt(event, input) {
    return !!event && Number.isSafeInteger(event.item_id) && event.item_id > 0 && typeof event.name === 'string' && typeof event.unit === 'string' && event.id === input.request && event.request === input.request && event.kind === input.kind &&
      (input.kind === 'create' || String(event.item_id) === String(input.id)) && code(event.code) &&
      Number.isSafeInteger(event.record_revision) && event.record_revision > 0 &&
      (event.before === null || quantity(event.before) === event.before) && (event.after === null || quantity(event.after) === event.after) &&
      same(event.input, content(input)) && Number.isFinite(Date.parse(event.at));
  }
  function validate(data) {
    if (data?.schema_version !== 1 || !Array.isArray(data.volunteer_inventory) || !Array.isArray(data.storage_movements))
      throw Error('Storage setup is not available yet. No stock was changed. Ask an administrator to check the inventory migration.');
    const codes = new Set();
    for (const item of data.volunteer_inventory) {
      if (!Number.isSafeInteger(item.id) || item.id <= 0 || !code(item.storage_code) || codes.has(item.storage_code) || typeof item.item !== 'string' || !Number.isSafeInteger(item.storage_revision))
        throw Error('The shared inventory response needs review. No local replacement was created.');
      codes.add(item.storage_code);
    }
    return data;
  }
  function rows(data) {
    return data.volunteer_inventory.map(item => {
      const q = quantity(item.qty_remaining), t = threshold(item.storage_threshold);
      return {item,quantity:q,threshold:t,low:q !== null && t !== null && q < t,out:q === 0,source:source(item)};
    });
  }
  function create({client, onChange = () => {}}) {
    let snapshot = null, queue = Promise.resolve();
    const read = () => {
      if (!snapshot) throw Error('Loading shared inventory…');
      return snapshot;
    };
    function apply(data) {
      snapshot = validate(data);
      onChange(snapshot);
      return snapshot;
    }
    const serial = action => {
      const pending = queue.then(action, action);
      queue = pending.then(() => undefined, () => undefined);
      return pending;
    };
    async function load() {
      const result = await client.rpc('storage_snapshot');
      if (result.error) throw Error(result.error.message || 'Shared inventory is unavailable. Your entries are kept.');
      return apply(result.data);
    }
    return {read, reload:() => serial(load), commit:input => serial(async () => {
      try {
        if (input.kind === 'initialize') { await load(); return {ok:true}; }
        const result = await client.rpc('storage_commit', {p_input:input});
        if (result.error) {
          if (result.error.code === '40001') await load();
          return {ok:false,error:result.error.message || 'Stock could not be verified. Keep this entry and retry the same request.',conflict:result.error.code === '40001'};
        }
        if (result.data?.ok !== true || !receipt(result.data.event,input)) throw Error('The save response could not be verified. Keep this request and check Activity before retrying.');
        const fresh=validate(result.data.snapshot), event=result.data.event;
        const recorded=fresh.volunteer_inventory.find(item=>item.id===event.item_id);
        if(!recorded||recorded.storage_code!==event.code||recorded.unit!==event.unit||recorded.storage_revision<event.record_revision||
           (recorded.storage_revision===event.record_revision&&quantity(recorded.qty_remaining)!==event.after))
          throw Error('The save receipt does not match shared stock. Keep this request and check Activity.');
        apply(fresh);
        return result.data;
      } catch (error) {
        return {ok:false,error:error.message || 'The connection failed. Keep this request; retrying it cannot duplicate stock.'};
      }
    })};
  }
  const escape = value => '"' + (typeof value==='number'&&Number.isFinite(value)?String(value):String(value ?? '').replace(/^\s*[=+@-]/,"'$&")).replaceAll('"','""') + '"';
  const csv = data => [['Item','10-digit code','Unit','Quantity','Low below','Location'],...rows(data).map(r => [r.item.item,r.item.storage_code,r.item.unit,r.quantity,r.threshold,r.item.storage_location])].map(row => row.map(escape).join(',')).join('\r\n');

  const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'});
  function localDay(value){if(typeof value!=='string'||!value)return '';const date=new Date(value);if(!Number.isFinite(date.getTime()))return '';const parts=Object.fromEntries(calendar.formatToParts(date).map(part=>[part.type,part.value]));return parts.year+'-'+parts.month+'-'+parts.day;}
  function activityRows(data,{query='',category='',kind='',from='',to=''}={}){
    const valid=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
    if(from&&!valid(from)||to&&!valid(to))throw Error('Choose a valid start and end date.');
    if(from&&to&&from>to)throw Error('The end date must be on or after the start date.');
    const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=fold(query.trim());
    const items=new Map(data.volunteer_inventory.map(item=>[String(item.id),item]));
    return [...data.storage_movements].reverse().filter(event=>{
      const day=localDay(event.at);
      return (!kind||event.kind===kind)&&(!category||items.get(String(event.item_id))?.category===category)&&
        (!q||fold([event.name,event.code,event.details,event.request,event.by].join(' ')).includes(q))&&
        (!from||day&&day>=from)&&(!to||day&&day<=to);
    });
  }
  const activityCSV=events=>[['Timestamp (UTC)','Item','10-digit code','Action','Before','After','Change','Unit','Recorded by','Note','Request ID','Revision'],...events.map(event=>[
    typeof event.at==='string'&&Number.isFinite(Date.parse(event.at))?new Date(event.at).toISOString():'',event.name,event.code,event.kind,event.before,event.after,
    event.before!=null&&event.after!=null?event.after-event.before:null,event.unit,event.by,event.details,event.request,event.record_revision
  ])].map(row=>row.map(escape).join(',')).join('\r\n');
  window.WA_STORAGE_MODEL = {code,whole,quantity,threshold,source,receipt,rows,create,csv,activityRows,activityCSV};
})();
