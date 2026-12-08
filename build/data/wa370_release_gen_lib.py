import hashlib
md5 = lambda s: hashlib.md5(s.encode()).hexdigest()
def arr(E, tag):
    out = []
    for k, (o, n) in enumerate(E):
        t0, t1 = '$%s_%d$' % (tag, 2 * k), '$%s_%d$' % (tag, 2 * k + 1); assert t0 not in o + n and t1 not in o + n
        out.append('    array[%s%s%s,\n          %s%s%s]' % (t0, o, t0, t1, n, t1))
    return ',\n'.join(out)
T = '''do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
@EDITS@
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = '@PATH@';
  v_md5 := md5(v);
  if v_md5 = '@NEW@' then raise notice '@PATH@ is already done, left as it is.'; return; end if;
  if v_md5 <> '@OLD@' then raise exception 'Nothing was changed: the live @PATH@ is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');   -- a paste on Windows adds CR; the pages hold LF only
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of @PATH@ matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '@NEW@' or octet_length(v) <> @LEN@ then raise exception 'Nothing was changed: the edited @PATH@ does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\\n' then raise exception 'Nothing was changed: tail mismatch in @PATH@.'; end if;
  len := length(v); chunk := ceil(len / @PARTS@.0);
  for i in 1 .. @PARTS@ loop
    update public.site_files set content = substr(v, pos, case when i = @PARTS@ then len else chunk end), updated_at = now() where path = '@PATH@' and part = i;
    if not found then raise exception 'site_files part % of @PATH@ not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = '@PATH@';
  if v_md5 <> '@NEW@' then raise exception 'post-check failed for @PATH@: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', '@PATH@', '@TAG@', '@OLD@', '@NEW@', 'Claude (for Steel, 07/12/26)');
end $rel$;
'''
