-- 12/12/26 - inventory is not its own app: the Storage unit shortcut leaves the apps; the inventory stays in the Volunteer Manager
-- Run once in the Supabase SQL editor. It checks the live page is the one it was built from, makes 5 short changes, checks the result
-- byte for byte against the tested page, and publishes. Any check that fails stops it with nothing changed.
do $rel$
declare v_live text; v_new text; v text; v_old text; v_n int; v_parts int; v_len int; i int;
begin
  select md5(string_agg(content, '' order by part)), string_agg(content, '' order by part), count(*) into v_live, v, v_parts from public.site_files where path = 'index.html';
  if v_live = 'd168f4b76d4f77f218caaaa98e7b4bb9' then raise notice 'This change is already live'; return; end if;
  if v_live <> '17f1a3bf41ff1f5ace85f0ecd8380ea7' then raise exception 'The live page changed since this file was made (now %). Ask for a fresh release file.', v_live; end if;
  v_old := replace($io1$        '<div id="w63bar"><b style="color:#103F39">Staff editing is on:</b> change In or Reorder and it saves when you leave the box. Record current quantities in Storage unit.'$io1$, chr(13), '');
  v_n := (length(v) - length(replace(v, v_old, ''))) / length(v_old);
  if v_n <> 1 then raise exception 'Change 1 was found % times in the page, not once. Nothing was changed.', v_n; end if;
  v := replace(v, v_old, replace($in1$        '<div id="w63bar"><b style="color:#103F39">Staff editing is on:</b> change In or Reorder and it saves when you leave the box. Record current quantities on the Inventory page.'$in1$, chr(13), ''));
  v_old := replace($io2$    storage: { id: 'storage', label: 'Storage unit', color: GREEN, ic: 'box', blurb: 'QR labels, shared stock and low-stock alerts', need: 'volunteering', pages: [], home: '#volunteering/inventory', groups: function () { return []; } },$io2$, chr(13), '');
  v_n := (length(v) - length(replace(v, v_old, ''))) / length(v_old);
  if v_n <> 1 then raise exception 'Change 2 was found % times in the page, not once. Nothing was changed.', v_n; end if;
  v := replace(v, v_old, replace($in2$$in2$, chr(13), ''));
  v_old := replace($io3$  var ORDER = ['hub', 'strategy', 'volunteer', 'programs', 'crm', 'fund', 'studio', 'hr', 'finance', 'admin', 'storage'];   /* the Storage unit shortcut comes last, so it takes no other app's place on Home; Operations Montreal has it under Your apps (TEAM_APPS) */   /* wave225: the Content Studio after Fundraising */   /* wave193: the Fundraising app, before HR and Finance */   /* wave274 (one app): Toronto is a city of the Volunteer Manager, no longer a tile of its own */$io3$, chr(13), '');
  v_n := (length(v) - length(replace(v, v_old, ''))) / length(v_old);
  if v_n <> 1 then raise exception 'Change 3 was found % times in the page, not once. Nothing was changed.', v_n; end if;
  v := replace(v, v_old, replace($in3$  var ORDER = ['hub', 'strategy', 'volunteer', 'programs', 'crm', 'fund', 'studio', 'hr', 'finance', 'admin'];   /* wave225: the Content Studio after Fundraising */   /* wave193: the Fundraising app, before HR and Finance */   /* wave274 (one app): Toronto is a city of the Volunteer Manager, no longer a tile of its own */$in3$, chr(13), ''));
  v_old := replace($io4$  var TEAM_APPS = { marketing: ['studio', 'crm'], fundraising: ['fund', 'crm'], opsmtl: ['volunteer', 'storage'], hr: ['hr'], progdev: ['strategy'], opsto: ['volunteer', 'crm'], board: [] };   /* wave274 (one app): the Toronto team's apps are the Volunteer Manager (it opens Toronto for them) and wave279b's CRM, as the CRM rebuild (wave283) also gives them */$io4$, chr(13), '');
  v_n := (length(v) - length(replace(v, v_old, ''))) / length(v_old);
  if v_n <> 1 then raise exception 'Change 4 was found % times in the page, not once. Nothing was changed.', v_n; end if;
  v := replace(v, v_old, replace($in4$  var TEAM_APPS = { marketing: ['studio', 'crm'], fundraising: ['fund', 'crm'], opsmtl: ['volunteer'], hr: ['hr'], progdev: ['strategy'], opsto: ['volunteer', 'crm'], board: [] };   /* wave274 (one app): the Toronto team's apps are the Volunteer Manager (it opens Toronto for them) and wave279b's CRM, as the CRM rebuild (wave283) also gives them */$in4$, chr(13), ''));
  v_old := replace($io5$  legacy(){this.classic=true;this.dispose();waVolRenderInv();const button=document.createElement('button');button.textContent='Open Storage unit';button.onclick=()=>{this.classic=false;this.show();};document.querySelector('#volunteering .vl-tblwrap')?.before(button);},$io5$, chr(13), '');
  v_n := (length(v) - length(replace(v, v_old, ''))) / length(v_old);
  if v_n <> 1 then raise exception 'Change 5 was found % times in the page, not once. Nothing was changed.', v_n; end if;
  v := replace(v, v_old, replace($in5$  legacy(){this.classic=true;this.dispose();waVolRenderInv();const button=document.createElement('button');button.textContent='Back to the inventory';button.onclick=()=>{this.classic=false;this.show();};document.querySelector('#volunteering .vl-tblwrap')?.before(button);},$in5$, chr(13), ''));
  v_new := md5(v);
  if v_new <> 'd168f4b76d4f77f218caaaa98e7b4bb9' then raise exception 'The built page does not match the tested one (%). Nothing was changed.', v_new; end if;
  v_len := ceil(length(v)::numeric / v_parts)::int;
  for i in 1..v_parts loop
    update public.site_files set content = substr(v, (i - 1) * v_len + 1, v_len), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'Part % of the page is missing. Nothing was changed.', i; end if;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> 'd168f4b76d4f77f218caaaa98e7b4bb9' then raise exception 'The saved page does not match the tested one (%). Nothing was changed.', v_new; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'index.html', 'inventory-no-app', v_live, v_new || ': the Storage unit shortcut leaves the apps; the inventory stays in the Volunteer Manager', 'Claude for Steel (12/12/26)');
  perform public.call_edge('host-sync', '{}'::jsonb);
  raise notice 'Released: %', v_new;
end $rel$;
