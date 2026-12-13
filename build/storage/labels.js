/* Print existing item identities in small, reviewed batches; no stock writes. */
(() => {
  'use strict';
  const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const LIMIT=48;
function labelSVG(item){const qr=qrcode(0,'M');qr.addData(item.storage_code,'Numeric');qr.make();const n=qr.getModuleCount(),scale=232/(n+8),offset=(320-n*scale)/2;let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(offset+x*scale).toFixed(3)+' '+(24+(y+4)*scale).toFixed(3)+'h'+scale.toFixed(3)+'v'+scale.toFixed(3)+'h-'+scale.toFixed(3)+'z';return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="370" viewBox="0 0 320 370" role="img" aria-label="QR code '+E(item.storage_code)+'"><rect width="320" height="370" rx="8" fill="white"/><path d="'+path+'" fill="#103f39"/><text x="160" y="281" text-anchor="middle" font-family="monospace" font-size="22" font-weight="bold" fill="#103f39">'+E(item.storage_code)+'</text><text x="160" y="311" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#103f39">'+E(item.item.slice(0,36))+'</text><text x="160" y="333" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#596f56">'+E(String(item.unit||'').slice(0,45))+'</text><text x="160" y="354" text-anchor="middle" font-family="sans-serif" font-size="8" letter-spacing="1" fill="#87917c">WELFARE AVENUE · STORAGE UNIT</text></svg>';}
  function create(root){
    const $=id=>root.querySelector('#'+id),dialog=$('su-labels');
    let rows=[],selected=new Set(),previous=null;
    const eligible=row=>window.WA_STORAGE_MODEL.code(row.item.storage_code)&&!!String(row.item.unit||'').trim();
    function paint(){
      const available=rows.filter(eligible),full=selected.size>=LIMIT;
      $('su-label-list').innerHTML=rows.map(row=>'<label class="label-choice"><input type="checkbox" data-label-id="'+E(row.item.id)+'"'+(selected.has(row.item.id)?' checked':'')+(!eligible(row)||full&&!selected.has(row.item.id)?' disabled':'')+'><span><b>'+E(row.item.item)+'</b><small>'+E(row.item.storage_code)+' · '+E(row.item.unit||'Unit needed before printing')+' · '+E(row.item.storage_location||'Location not recorded')+'</small></span></label>').join('')||'<p class="empty">No items match this view. Close and change the inventory filters.</p>';
      $('su-label-selected').textContent=selected.size+' selected · up to '+LIMIT+' per batch';
      $('su-label-all').textContent=available.length>LIMIT?'Select first '+LIMIT:'Select all eligible';
      $('su-label-all').disabled=!available.length;$('su-label-none').disabled=!selected.size;$('su-label-preview').disabled=!selected.size;
    }
    function picker(){dialog.dataset.preview='false';$('su-label-picker').hidden=false;$('su-label-sheet').hidden=true;$('su-label-back').hidden=true;$('su-label-print').hidden=true;$('su-label-preview').hidden=false;paint();}
    function open(value){rows=value;selected=new Set();previous=document.activeElement;picker();dialog.showModal();$('su-label-all').focus();}
    function preview(){
      const chosen=rows.filter(row=>selected.has(row.item.id)&&eligible(row));if(!chosen.length||chosen.length>LIMIT)return;
      $('su-label-sheet').innerHTML=chosen.map(row=>'<div class="print-label">'+labelSVG(row.item)+'</div>').join('');
      dialog.dataset.preview='true';$('su-label-picker').hidden=true;$('su-label-sheet').hidden=false;$('su-label-back').hidden=false;$('su-label-print').hidden=false;$('su-label-print').textContent='Print '+chosen.length+' label'+(chosen.length===1?'':'s');$('su-label-preview').hidden=true;$('su-label-print').focus();
    }
    function click(e){const b=e.target.closest('button');if(!b||b.disabled)return;
      if(b.id==='su-label-close')dialog.close();
      if(b.id==='su-label-all'){selected=new Set(rows.filter(eligible).slice(0,LIMIT).map(row=>row.item.id));paint();}
      if(b.id==='su-label-none'){selected.clear();paint();}
      if(b.id==='su-label-preview')preview();
      if(b.id==='su-label-back')picker();
      if(b.id==='su-label-print'&&dialog.dataset.preview==='true')window.print();
    }
    function change(e){const input=e.target;if(!input.hasAttribute('data-label-id'))return;const id=Number(input.dataset.labelId),row=rows.find(r=>r.item.id===id);if(!row||!eligible(row))return;if(input.checked&&selected.size<LIMIT)selected.add(id);else selected.delete(id);paint();root.querySelector('[data-label-id="'+id+'"]').focus();}
    function closed(){if(previous?.isConnected)previous.focus();}
    dialog.addEventListener('click',click);dialog.addEventListener('change',change);dialog.addEventListener('close',closed);
    return {open,dispose(){dialog.removeEventListener('click',click);dialog.removeEventListener('change',change);dialog.removeEventListener('close',closed);if(dialog.open)dialog.close();}};
  }
  window.WA_STORAGE_LABELS={svg:labelSVG,create,LIMIT};
})();
