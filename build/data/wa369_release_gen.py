import hashlib, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..') + '/'
md5 = lambda s: hashlib.md5(s.encode()).hexdigest()
a = open('/tmp/live/idx369.html', encoding='utf8').read(); seg = open(R + 'build/src/369_wave369.seg', encoding='utf8').read()
anchor = "  window.w368 = { paint: paint, state: function () { return ST; }, formsOf: formsOf };\n})();\n</script>\n</body>"
eds = [tuple(x) for x in json.load(open(R + 'build/data/wa369_edits.json'))] + [(anchor, anchor.replace("</script>\n</body>", seg + "</script>\n</body>"))]
b = a
for o, n in eds:
    assert b.count(o) == 1, o[:60]; b = b.replace(o, n)
assert b == open('/tmp/cand369.html', encoding='utf8').read(), 'the edits do not reproduce the build'
def arr(E):
    out = []
    for k, (o, n) in enumerate(E):
        t0, t1 = '$w369_%d$' % (2 * k), '$w369_%d$' % (2 * k + 1); assert t0 not in o + n and t1 not in o + n
        out.append('    array[%s%s%s,\n          %s%s%s]' % (t0, o, t0, t1, n, t1))
    return ',\n'.join(out)
T = '''-- 06/12/26 - @WHAT@. A good run ends with index.html at @NEW@.
-- It changes only site_files 'index.html', logs one change_log row and asks host-sync to publish. A failed check changes nothing.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
@EDITS@
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '@NEW@' then raise exception 'Nothing was changed: this has already been run.'; end if;
  if v_md5 <> '@OLD@' then raise exception 'Nothing was changed: the live page is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    -- a paste on Windows turns line ends into CR LF; the page holds LF only
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '@NEW@' or octet_length(v) <> @LEN@ then raise exception 'Nothing was changed: the edited page does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\\n' then raise exception 'Nothing was changed: tail mismatch.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '@NEW@' then raise exception 'post-check failed: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', '@TAG@', '@OLD@', '@NEW@', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, md5(string_agg(content, '' order by part)) as live_md5 from public.site_files where path = 'index.html';
'''
def make(E, old, new, what, tag):
    return T.replace('@EDITS@', arr(E)).replace('@NEW@', md5(new)).replace('@OLD@', md5(old)).replace('@LEN@', str(len(new.encode()))).replace('@WHAT@', what).replace('@TAG@', tag)
open(R + 'build/data/wa369_release.sql', 'w', encoding='utf8').write(make(eds, a, b, "wave369: Program Builder's look, the numbers, the milestone and the questions for Ask the Hub (release)", 'wave369 release'))
open(R + 'build/data/wa369_undo.sql', 'w', encoding='utf8').write(make([(n, o) for o, n in eds], b, a, 'wave369, undo (only if needed): puts index.html back as it was before the release', 'wave369 undo'))
print(md5(a), '->', md5(b), len(b.encode()))
