do $outer$
declare o text := ''; v_mem text; v_board text; v_none text; v_uid uuid; snap jsonb; it jsonb; r jsonb; n int; v_tok text;
begin
  execute $mig$-- Shared QR inventory. Apply in staging before shipping the Storage UI.
-- Existing Volunteer Manager inventory remains the single stock table.

create sequence if not exists public.storage_item_codes minvalue 1000000000 maxvalue 9999999999 start 1000000000 no cycle;
alter table public.volunteer_inventory add column if not exists storage_code text;
alter table public.volunteer_inventory add column if not exists storage_threshold integer check (storage_threshold between 0 and 1000000);
alter table public.volunteer_inventory add column if not exists storage_location text not null default '';
alter table public.volunteer_inventory add column if not exists storage_revision bigint not null default 0;
update public.volunteer_inventory set storage_code = nextval('public.storage_item_codes')::text where storage_code is null;
alter table public.volunteer_inventory alter column storage_code set not null;
create unique index if not exists storage_inventory_code_unique on public.volunteer_inventory(storage_code);

create table if not exists public.storage_activity (
  request uuid primary key,
  item_id bigint not null references public.volunteer_inventory(id) on delete restrict,
  actor_id uuid,
  receipt jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists storage_activity_item_time on public.storage_activity(item_id, created_at desc);
create unique index if not exists storage_activity_one_undo on public.storage_activity((receipt->>'undo_of')) where receipt->>'undo_of' is not null;
create table if not exists public.storage_alerts (
  item_id bigint primary key references public.volunteer_inventory(id) on delete cascade,
  reason text not null check (reason in ('low','out')),
  opened_at timestamptz not null default clock_timestamp(),
  resolved_at timestamptz
);

create or replace function public.storage_can_use() returns boolean
language sql stable security definer set search_path = '' as $$
  -- The Hub's rule for a page (as signoff_staff_ok and the CRM tables): wa_page_ok is null when the person's profile has
  -- not decided the page, and an undecided page follows the built-in gate (staff). Only a profile that says no is refused.
  select auth.role()='authenticated' and auth.uid() is not null and public.is_wa_staff() and coalesce(public.wa_page_ok('volunteering'), true)
$$;

create or replace function public.storage_quantity(p text) returns numeric
language sql immutable set search_path = '' as $$
  select case when btrim(p) ~ '^[0-9]{1,7}(\.[0-9]+)?$'
    then case when btrim(p)::numeric between 0 and 1000000 then btrim(p)::numeric else null end else null end
$$;

create or replace function public.storage_source(p public.volunteer_inventory) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id',p.id,'name',p.item,'unit',p.unit,'quantity',public.storage_quantity(p.qty_remaining::text),
    'code',p.storage_code,'threshold',p.storage_threshold,'location',p.storage_location,'revision',p.storage_revision)
$$;

create or replace function public.storage_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if TG_OP = 'UPDATE' and (to_jsonb(new) - array['updated_at','reorder_needed','qty_in']) = (to_jsonb(old) - array['updated_at','reorder_needed','qty_in']) then return new; end if;
  if auth.role() in ('anon','authenticated') and not public.storage_can_use() then raise exception using errcode='42501',message='Inventory access is required.'; end if;
  if (TG_OP='INSERT' and nullif(btrim(new.qty_remaining::text),'') is not null
      or TG_OP='UPDATE' and new.qty_remaining is distinct from old.qty_remaining)
      and nullif(current_setting('wa_storage.request',true),'') is null then
    raise exception 'Use Storage unit to record current quantities. Direct count writes are disabled.';
  end if;
  if TG_OP = 'INSERT' then
    -- A caller cannot select or reassign a printed identity.
    new.storage_code := nextval('public.storage_item_codes')::text;
    new.storage_revision := 1;
  else
    if new.storage_code is distinct from old.storage_code then raise exception 'Printed item codes cannot be changed.'; end if;
    if new.unit is distinct from old.unit and nullif(btrim(old.unit),'') is not null then raise exception 'Create a new item type for a different unit.'; end if;
    new.storage_revision := old.storage_revision + 1;
  end if;
  if new.qty_remaining is not null and nullif(btrim(new.qty_remaining::text),'') is not null
    and (TG_OP='INSERT' or new.qty_remaining is distinct from old.qty_remaining)
    and public.storage_quantity(new.qty_remaining::text) is null then raise exception 'Use a nonnegative quantity up to 1,000,000.'; end if;
  if new.storage_code !~ '^[0-9]{10}$' then raise exception 'Item codes must have ten digits.'; end if;
  if char_length(new.storage_location)>80 or char_length(new.item)>100 or char_length(new.unit)>80 then raise exception 'The item name, unit or location is too long.'; end if;
  return new;
end $$;

create or replace function public.storage_after_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_request uuid := nullif(current_setting('wa_storage.request',true),'')::uuid;
  v_input jsonb := coalesce(nullif(current_setting('wa_storage.input',true),'')::jsonb,'{}');
  v_before numeric; v_after numeric := public.storage_quantity(new.qty_remaining::text); v_receipt jsonb;
begin
  if TG_OP='UPDATE' and new.storage_revision = old.storage_revision then return new; end if;
  if TG_OP='UPDATE' then v_before := public.storage_quantity(old.qty_remaining::text); end if;
  v_request := coalesce(v_request, gen_random_uuid());
  v_receipt := jsonb_build_object('id',v_request,'request',v_request,'item_id',new.id,'code',new.storage_code,
    'name',new.item,'unit',new.unit,'kind',coalesce(v_input->>'kind','legacy'),'before',v_before,'after',v_after,
    'delta',v_after-v_before,'record_revision',new.storage_revision,'at',clock_timestamp(),
    'by',coalesce(auth.jwt()->>'email','Inventory maintenance'),'input',v_input - 'source' - 'request',
    'details',case when v_input->>'kind'='create' then 'Opening stock' else coalesce(v_input->>'note','') end,
    'undo_of',v_input->>'event','event_id',v_input->>'event_id',
    'source_before',case when TG_OP='UPDATE' then public.storage_source(old) else null end,'source_after',public.storage_source(new));
  insert into public.storage_activity(request,item_id,actor_id,receipt) values(v_request,new.id,auth.uid(),v_receipt);
  if v_after=0 or (v_after is not null and new.storage_threshold is not null and v_after < new.storage_threshold) then
    insert into public.storage_alerts(item_id,reason) values(new.id,case when v_after=0 then 'out' else 'low' end)
    on conflict(item_id) do update set reason=excluded.reason,
      opened_at=case when storage_alerts.resolved_at is not null then clock_timestamp() else storage_alerts.opened_at end,resolved_at=null;
  else
    update public.storage_alerts set resolved_at=clock_timestamp() where item_id=new.id and resolved_at is null;
  end if;
  return new;
end $$;
drop trigger if exists storage_before_write on public.volunteer_inventory;
create trigger storage_before_write before insert or update on public.volunteer_inventory for each row execute function public.storage_before_write();
drop trigger if exists storage_after_write on public.volunteer_inventory;
create trigger storage_after_write after insert or update on public.volunteer_inventory for each row execute function public.storage_after_write();

create or replace function public.storage_snapshot() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.storage_can_use() then raise exception using errcode='42501',message='Inventory access is required.'; end if;
  return jsonb_build_object('schema_version',1,'can_write',true,
    'volunteer_inventory',(select coalesce(jsonb_agg(to_jsonb(i)||jsonb_build_object('qty_remaining',public.storage_quantity(i.qty_remaining::text)) order by i.sort nulls last,i.id),'[]') from public.volunteer_inventory i),
    'storage_movements',(select coalesce(jsonb_agg(a.receipt order by a.created_at,a.request),'[]') from (select * from public.storage_activity order by created_at desc,request desc limit 500) a),
    'alerts',(select coalesce(jsonb_agg(to_jsonb(a)),'[]') from public.storage_alerts a where a.resolved_at is null));
end $$;

create or replace function public.storage_alert_count() returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.storage_can_use() then raise exception using errcode='42501',message='Inventory access is required.'; end if;
  return (select count(*)::integer from public.storage_alerts where resolved_at is null);
end $$;

create or replace function public.storage_commit(p_input jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_kind text := p_input->>'kind'; v_request uuid; v_id bigint; v_qty numeric; v_after numeric;
  v_item public.volunteer_inventory; v_previous public.storage_activity; v_fields jsonb := p_input->'fields';
  v_receipt jsonb; v_name text; v_unit text; v_threshold integer; v_note text := coalesce(p_input->>'note',''); v_event bigint;
begin
  if not public.storage_can_use() then raise exception using errcode='42501',message='Inventory access is required.'; end if;
  if p_input is null or jsonb_typeof(p_input)<>'object' or octet_length(p_input::text)>12000 then raise exception 'Invalid inventory request.'; end if;
  if v_kind not in ('create','settings','take','add','count','undo') or v_kind is null then raise exception 'Choose a supported inventory action.'; end if;
  v_request := (p_input->>'request')::uuid;
  if v_request is null then raise exception 'A request ID is required.'; end if;
  -- Serialize duplicates before any mutation, including simultaneous creation retries.
  perform pg_advisory_xact_lock(hashtextextended(v_request::text,0));
  select * into v_previous from public.storage_activity where request=v_request;
  if found then
    if v_previous.actor_id is distinct from auth.uid() or v_previous.receipt->'input' is distinct from (p_input-'source'-'request') then
      raise exception 'This request ID belongs to a different inventory action.';
    end if;
    return jsonb_build_object('ok',true,'changed',false,'event',v_previous.receipt,'snapshot',public.storage_snapshot());
  end if;
  if char_length(v_note)>500 then raise exception 'Use a note of at most 500 characters.'; end if;
  if nullif(p_input->>'event_id','') is not null then
    v_event := (p_input->>'event_id')::bigint;
    if not exists(select 1 from public.volunteer_events where id=v_event) then raise exception 'The selected event is unavailable.'; end if;
  end if;
  if v_kind in ('create','settings') then
    if jsonb_typeof(v_fields)<>'object' then raise exception 'Item fields are required.'; end if;
    v_name := btrim(v_fields->>'name');
    if nullif(v_name,'') is null or char_length(v_name)>100 or char_length(coalesce(v_fields->>'location',''))>80 or char_length(coalesce(v_fields->>'category',''))>80 then raise exception 'Check the item name, category and location.'; end if;
    if nullif(v_fields->>'threshold','') is not null then
      if (v_fields->>'threshold') !~ '^[0-9]{1,7}$' then raise exception 'Use a whole threshold or leave it blank.'; end if;
      v_threshold := (v_fields->>'threshold')::integer;
      if v_threshold>1000000 then raise exception 'Threshold must be at most 1,000,000.'; end if;
    end if;
  end if;
  if v_kind='create' then
    v_unit := btrim(v_fields->>'unit');
    if nullif(v_unit,'') is null or char_length(v_unit)>80 then raise exception 'Record a unit, such as pack of 50.'; end if;
    if coalesce(v_fields->>'initial','') !~ '^[0-9]{1,7}$' then raise exception 'Use a whole opening quantity.'; end if;
    v_qty := (v_fields->>'initial')::numeric;
    if v_qty>1000000 then raise exception 'Quantity must be at most 1,000,000.'; end if;
    perform pg_advisory_xact_lock(hashtextextended(lower(v_name)||'|'||lower(v_unit),1));
    if exists(select 1 from public.volunteer_inventory where lower(btrim(item))=lower(v_name) and lower(btrim(unit))=lower(v_unit)) then raise exception 'That item and unit already exist. Add stock to its current record.'; end if;
  else
    v_id := (p_input->>'id')::bigint;
    select * into v_item from public.volunteer_inventory where id=v_id for update;
    if not found then raise exception 'This stock item is unavailable.'; end if;
    if (p_input->>'source')::jsonb is distinct from public.storage_source(v_item) then
      raise exception using errcode='40001',message='This item changed. Review the current stock before saving; your entry is kept.';
    end if;
    if v_kind='settings' then
      if nullif(btrim(v_item.unit),'') is null and (nullif(btrim(v_fields->>'unit'),'') is null or char_length(v_fields->>'unit')>80) then raise exception 'Record a unit before saving this item.'; end if;
      if nullif(btrim(v_item.unit),'') is not null and v_fields ? 'unit' and v_fields->>'unit' is distinct from v_item.unit then raise exception 'Create a new item type for a different unit.'; end if;
    end if;
    if v_kind in ('take','add','count') then
      if coalesce(p_input->>'quantity','') !~ '^[0-9]{1,7}$' then raise exception 'Use a whole quantity.'; end if;
      v_qty := (p_input->>'quantity')::numeric;
      if v_qty>1000000 or (v_qty=0 and v_kind<>'count') then raise exception 'Use a positive quantity up to 1,000,000. A count may be zero.'; end if;
      if nullif(btrim(v_item.unit),'') is null then raise exception 'Record a unit before changing stock.'; end if;
      if v_kind='count' then
        if nullif(btrim(v_note),'') is null then raise exception 'Add the source of this physical count.'; end if;
        v_after := v_qty;
      else
        v_after := public.storage_quantity(v_item.qty_remaining::text);
        if v_after is null then raise exception 'The current quantity is unknown. Record a physical count first.'; end if;
        v_after := v_after + case when v_kind='take' then -v_qty else v_qty end;
      end if;
      if v_after<0 then raise exception 'There is not enough stock. Nothing was taken out.'; end if;
      if v_after>1000000 then raise exception 'The resulting quantity exceeds 1,000,000.'; end if;
    elsif v_kind='undo' then
      select * into v_previous from public.storage_activity where request=(p_input->>'event')::uuid and item_id=v_id;
      if not found or v_previous.receipt->>'kind' not in ('take','add','count') or (v_previous.receipt->>'record_revision')::bigint<>v_item.storage_revision then
        raise exception 'A later item edit prevents Undo. Record a new adjustment instead.';
      end if;
      v_after := (v_previous.receipt->>'before')::numeric;
    end if;
  end if;
  perform set_config('wa_storage.request',v_request::text,true);
  perform set_config('wa_storage.input',p_input::text,true);
  if v_kind='create' then
    insert into public.volunteer_inventory(item,unit,category,qty_remaining,storage_threshold,storage_location)
      values(v_name,v_unit,coalesce(v_fields->>'category',''),v_qty::text,v_threshold,coalesce(v_fields->>'location','')) returning id into v_id;
  elsif v_kind='settings' then
    update public.volunteer_inventory set item=v_name,
      unit=case when nullif(btrim(unit),'') is null then nullif(btrim(v_fields->>'unit'),'') else unit end,
      qty_remaining=case when nullif(btrim(unit),'') is null then null else qty_remaining end,
      storage_threshold=v_threshold,storage_location=coalesce(v_fields->>'location',''),storage_revision=storage_revision+1 where id=v_id;
  else
    update public.volunteer_inventory set qty_remaining=v_after::text,storage_revision=storage_revision+1 where id=v_id;
  end if;
  perform set_config('wa_storage.request','',true);
  perform set_config('wa_storage.input','',true);
  select receipt into strict v_receipt from public.storage_activity where request=v_request;
  return jsonb_build_object('ok',true,'changed',true,'event',v_receipt,'snapshot',public.storage_snapshot());
end $$;

alter table public.storage_activity enable row level security;
alter table public.storage_alerts enable row level security;
-- Narrow the existing staff policy to the page that owns these stock records.
-- Definer-based leader checks and trusted maintenance retain their existing paths.
alter table public.volunteer_inventory enable row level security;
drop policy if exists storage_inventory_page on public.volunteer_inventory;
create policy storage_inventory_page on public.volunteer_inventory as restrictive to public
  using(public.storage_can_use()) with check(public.storage_can_use());
drop policy if exists storage_activity_read on public.storage_activity;
create policy storage_activity_read on public.storage_activity for select to authenticated using(public.storage_can_use());
drop policy if exists storage_alerts_read on public.storage_alerts;
create policy storage_alerts_read on public.storage_alerts for select to authenticated using(public.storage_can_use());
revoke all on public.storage_activity,public.storage_alerts from public,anon,authenticated;
grant select on public.storage_activity,public.storage_alerts to authenticated;
revoke all on sequence public.storage_item_codes from public,anon,authenticated;
revoke all on function public.storage_before_write(),public.storage_after_write(),public.storage_quantity(text),public.storage_source(public.volunteer_inventory) from public,anon,authenticated;
revoke all on function public.storage_can_use(),public.storage_snapshot(),public.storage_alert_count(),public.storage_commit(jsonb) from public,anon,authenticated;
grant execute on function public.storage_can_use(),public.storage_snapshot(),public.storage_alert_count(),public.storage_commit(jsonb) to authenticated;
-- The restrictive table policy must also reject anonymous callers under legacy grants.
grant execute on function public.storage_can_use() to anon;

-- What each piece holds, who writes it and who may read it (the Hub release checklist).
comment on table public.storage_activity is 'Shared QR inventory: one receipt per change to a volunteer_inventory item (take, add, count, undo, create, settings, legacy edits). Written only by the storage_after_write trigger; append-only. Read by staff who can open the Volunteer Manager (storage_can_use).';
comment on table public.storage_alerts is 'Shared QR inventory: the current low or out-of-stock alert of each item, opened and resolved by the storage_after_write trigger. Read by staff who can open the Volunteer Manager.';
comment on sequence public.storage_item_codes is 'The ten-digit codes printed on inventory QR labels; assigned once per item and never reused.';
comment on column public.volunteer_inventory.storage_code is 'The ten-digit code on the item''s printed QR label. Assigned by the database; cannot be changed.';
comment on column public.volunteer_inventory.storage_threshold is 'Low stock means qty_remaining is below this number; blank switches the low-stock alert off.';
comment on column public.volunteer_inventory.storage_location is 'Where the item sits in the storage unit (shelf, bin).';
comment on column public.volunteer_inventory.storage_revision is 'Goes up with every change to the item; a stock entry made against an older revision is refused.';
comment on column public.volunteer_inventory.qty_remaining is 'Current stock. Written only through storage_commit (take, add, count, undo); a direct write is refused by storage_before_write.';
comment on function public.storage_can_use() is 'True for signed-in staff who can open the Volunteer Manager (page volunteering). The check behind every inventory read and write.';
comment on function public.storage_commit(jsonb) is 'The only way to change inventory stock: create, settings, take, add, count or undo, in one transaction with its receipt and alert. Checks storage_can_use inside.';
comment on function public.storage_snapshot() is 'The inventory, its latest 500 receipts and the open alerts, for the Volunteer Manager''s Inventory page. Checks storage_can_use inside.';
comment on function public.storage_alert_count() is 'How many inventory alerts are open, for the Inventory badge. Checks storage_can_use inside.';

-- Existing known quantities create current alerts without inventing a stock movement.
insert into public.storage_alerts(item_id,reason)
select id,case when public.storage_quantity(qty_remaining::text)=0 then 'out' else 'low' end from public.volunteer_inventory
where public.storage_quantity(qty_remaining::text)=0 or (storage_threshold is not null and public.storage_quantity(qty_remaining::text)<storage_threshold)
on conflict(item_id) do nothing;
$mig$;
  o := o || 'migration ok; items=' || (select count(*) from public.volunteer_inventory) || ' codes=' || (select count(distinct storage_code) from public.volunteer_inventory) || ' alerts=' || (select count(*) from public.storage_alerts) || E'\n';
  select r.email into v_mem from public.hub_roles r where r.role='member' and r.profile='opsmtl' limit 1;
  select r.email into v_board from public.hub_roles r where r.role='viewer' and r.profile='board' limit 1;
  select lower(t.email) into v_none from public.team_members t where coalesce(t.active,true) and lower(t.email) like '%@welfareavenue.com' and not exists(select 1 from public.hub_roles r where r.email=lower(t.email)) limit 1;
  o := o || 'staff with no hub_roles row: ' || (select count(*) from public.team_members t where coalesce(t.active,true) and lower(t.email) like '%@welfareavenue.com' and not exists(select 1 from public.hub_roles r where r.email=lower(t.email))) || E'\n';
  -- a real Operations Montreal member
  select id into v_uid from auth.users where lower(email)=v_mem; v_uid := coalesce(v_uid, gen_random_uuid());
  perform set_config('request.jwt.claims', jsonb_build_object('sub',v_uid,'email',v_mem,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  snap := public.storage_snapshot();
  o := o || 'opsmtl member: snapshot items=' || jsonb_array_length(snap->'volunteer_inventory') || ' direct read rows=' || (select count(*) from public.volunteer_inventory) || E'\n';
  it := snap->'volunteer_inventory'->0;
  r := public.storage_commit(jsonb_build_object('kind','count','request',gen_random_uuid(),'id',it->'id','quantity','12','note','Dry run count',
        'source', jsonb_build_object('id',it->'id','name',it->'item','unit',it->'unit','quantity',it->'qty_remaining','code',it->'storage_code','threshold',it->'storage_threshold','location',it->'storage_location','revision',it->'storage_revision')::text));
  o := o || 'count: ' || (r->'event'->>'name') || ' ' || coalesce(r->'event'->>'before','unknown') || ' -> ' || (r->'event'->>'after') || ' by ' || (r->'event'->>'by' is not null)::text || E'\n';
  select x into it from jsonb_array_elements(r->'snapshot'->'volunteer_inventory') x where x->'id' = it->'id';
  r := public.storage_commit(jsonb_build_object('kind','take','request',gen_random_uuid(),'id',it->'id','quantity','12','note','',
        'source', jsonb_build_object('id',it->'id','name',it->'item','unit',it->'unit','quantity',it->'qty_remaining','code',it->'storage_code','threshold',it->'storage_threshold','location',it->'storage_location','revision',it->'storage_revision')::text));
  o := o || 'take 12: after=' || (r->'event'->>'after') || ' open alerts=' || jsonb_array_length(r->'snapshot'->'alerts') || ' badge=' || public.storage_alert_count() || E'\n';
  begin update public.volunteer_inventory set qty_remaining='99' where id=(it->>'id')::bigint; o := o || E'DIRECT QTY WRITE WAS ALLOWED (bad)\n';
  exception when others then o := o || 'direct quantity write refused: ' || sqlerrm || E'\n'; end;
  update public.volunteer_inventory set reorder_needed='Order more', qty_in='40' where id=(it->>'id')::bigint; get diagnostics n = row_count;
  o := o || 'old table Reorder/In edit rows=' || n || E'\n';
  begin delete from public.storage_activity; get diagnostics n = row_count; o := o || 'ledger delete rows=' || n || E' (bad if > 0)\n';
  exception when others then o := o || 'ledger delete refused: ' || sqlerrm || E'\n'; end;
  execute 'reset role';
  -- a board viewer
  perform set_config('request.jwt.claims', jsonb_build_object('sub',gen_random_uuid(),'email',v_board,'role','authenticated')::text, true);
  execute 'set local role authenticated';
  o := o || 'board viewer: direct read rows=' || (select count(*) from public.volunteer_inventory);
  begin perform public.storage_snapshot(); o := o || E' SNAPSHOT ALLOWED (bad)\n'; exception when others then o := o || ' snapshot refused: ' || sqlerrm || E'\n'; end;
  execute 'reset role';
  -- staff with no hub_roles row (the undecided case)
  if v_none is not null then
    perform set_config('request.jwt.claims', jsonb_build_object('sub',gen_random_uuid(),'email',v_none,'role','authenticated')::text, true);
    execute 'set local role authenticated';
    o := o || 'staff with no role row: can_use=' || public.storage_can_use() || ' rows=' || (select count(*) from public.volunteer_inventory) || E'\n';
    execute 'reset role';
  end if;
  -- signed out
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin select count(*) into n from public.volunteer_inventory; o := o || 'anon read rows=' || n || E'\n'; exception when others then o := o || 'anon read refused: ' || sqlerrm || E'\n'; end;
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  -- the team leader's storage check (tomorrow's serving): the same writes volunteer_inventory_submit makes
  update public.volunteer_inventory set reorder_needed = 'Running low (team leader, Dec 13)', updated_at = now() where id = (select min(id) from public.volunteer_inventory);
  get diagnostics n = row_count; o := o || 'team leader check write rows=' || n || E'\n';
  o := o || 'receipts written=' || (select count(*) from public.storage_activity) || ' kinds=' || (select string_agg(distinct receipt->>'kind', ',') from public.storage_activity);
  raise exception E'DRYRUN (rolled back)\n%', o;
end $outer$;