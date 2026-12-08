import hashlib, json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import wa370_c_edits as ce
md5 = lambda s: hashlib.md5(s.encode()).hexdigest()
def apply(a, E):
    b = a
    for o, n in E:
        assert b.count(o) == 1, o[:60]; b = b.replace(o, n)
    return b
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
def block(path, E, old, new, parts, tag, label):
    return T.replace('@EDITS@', arr(E, tag)).replace('@PATH@', path).replace('@NEW@', md5(new)).replace('@OLD@', md5(old)).replace('@LEN@', str(len(new.encode()))).replace('@PARTS@', str(parts)).replace('@TAG@', label)
c0 = open('/tmp/live/c2.html', encoding='utf8').read(); c1 = apply(c0, ce.EDITS)
i0 = open('/tmp/live/idx370.html', encoding='utf8').read(); IE = [tuple(x) for x in json.load(open(H + '/wa370_i_edits.json'))]; i1 = apply(i0, IE)
assert i1 == open('/tmp/cand370.html', encoding='utf8').read(), 'the edits do not reproduce the build'
TAIL = "select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;\n"
head = "-- 07/12/26 - wave370: the volunteer survey on one link per serving, and Every serving filled in. Run once, all of it.\n-- A good run ends with live_md5 %s and c_md5 %s.\n-- Part 1 is the database; part 2 the two pages (each checked against the live page before anything is written).\n\n" % (md5(i1), md5(c1))
open(H + '/wa370_release.sql', 'w', encoding='utf8').write(head + open(H + '/wa370_survey_link.sql', encoding='utf8').read() + '\n' + block('c/index.html', ce.EDITS, c0, c1, 1, 'wc370', 'wave370 release') + block('index.html', IE, i0, i1, 10, 'wi370', 'wave370 release') + TAIL)
open(H + '/wa370_undo.sql', 'w', encoding='utf8').write("-- 07/12/26 - wave370, undo (only if needed): puts the two pages back. The database changes can stay.\n" + block('c/index.html', [(n, o) for o, n in ce.EDITS], c1, c0, 1, 'wc370', 'wave370 undo') + block('index.html', [(n, o) for o, n in IE], i1, i0, 10, 'wi370', 'wave370 undo') + TAIL)
open(H + '/../c/index.html', 'w', encoding='utf8').write(c1)
print('index', md5(i0), '->', md5(i1)); print('c', md5(c0), '->', md5(c1))
