#!/usr/bin/env python3
"""wave369: write the release and undo files as edits to the live page (the form wave366 and wave367 use).
  python3 build/data/wa369_make_release.py <old.html> <new.html>
Each edit is a block of whole lines that is found exactly once in the page it is applied to; the file checks the live
page's md5 first and the edited page's md5 and size after, and changes nothing otherwise."""
import difflib, hashlib, sys, os
old = open(sys.argv[1], encoding='utf8').read(); new = open(sys.argv[2], encoding='utf8').read()
HERE = os.path.dirname(os.path.abspath(__file__))

def edits(a, b):
    al, bl = a.split('\n'), b.split('\n')
    out = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, al, bl, autojunk=False).get_opcodes():
        if tag == 'equal': continue
        lo, hi, jlo, jhi = i1, i2, j1, j2
        while True:
            o = '\n'.join(al[lo:hi]); n = '\n'.join(bl[jlo:jhi])
            if o and a.count(o) == 1 and b.count(n) == 1: break
            if lo > 0: lo -= 1; jlo -= 1
            elif hi < len(al): hi += 1; jhi += 1
            else: raise SystemExit('no unique context')
        out.append((o, n))
    return out

def check(a, b, es):
    v = a
    for o, n in es:
        assert v.count(o) == 1, 'edit not unique while applying'
        v = v.replace(o, n)
    assert v == b, 'edits do not rebuild the page'

def md5(s): return hashlib.md5(s.encode('utf8')).hexdigest()

def write(path, a, b, es, title, note):
    check(a, b, es)
    parts = []
    for k, (o, n) in enumerate(es):
        t1, t2 = '$w369_%d$' % (2 * k), '$w369_%d$' % (2 * k + 1)
        assert t1 not in o + n and t2 not in o + n
        parts.append('    array[%s%s%s,\n          %s%s%s]' % (t1, o, t1, t2, n, t2))
    ma, mb = md5(a), md5(b)
    sql = """-- 06/12/26 - wave369: keyword replies in the Content Studio (%s). A good run ends with one row whose live_md5 is %s.
-- %s It changes only site_files 'index.html', logs one change_log row and asks host-sync to publish.
-- It stops with "Nothing was changed" if the live page is not the one it expects.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int;
  edits text[][] := array[
%s
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '%s' then raise exception 'Nothing was changed: this has already been run.'; end if;
  if v_md5 <> '%s' then raise exception 'Nothing was changed: the live page is not the one this file was built on (%%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    n := (length(v) - length(replace(v, edits[i][1], ''))) / length(edits[i][1]);
    if n <> 1 then raise exception 'Nothing was changed: edit %% matches %% places.', i, n; end if;
    v := replace(v, edits[i][1], edits[i][2]);
  end loop;
  if md5(v) <> '%s' or octet_length(v) <> %d then raise exception 'Nothing was changed: the edited page does not match the tested build (%%).', md5(v); end if;
  if right(v, 8) <> E'</html>\\n' then raise exception 'Nothing was changed: tail mismatch.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part %% not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '%s' then raise exception 'post-check failed: %%', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave369 %s', '%s', '%s', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, md5(string_agg(content, '' order by part)) as live_md5 from public.site_files where path = 'index.html';
""" % (title, mb, note, ',\n'.join(parts), mb, ma, mb, len(b.encode('utf8')), mb, title, ma, mb)
    open(path, 'w', encoding='utf8').write(sql)
    print(os.path.basename(path), len(es), 'edits', len(sql), 'chars', ma, '->', mb)

fw = edits(old, new)
write(os.path.join(HERE, 'wa369_release.sql'), old, new, fw, 'release', 'The page only: run build/data/wa369_keyword_replies.sql (the tables and functions) first.')
write(os.path.join(HERE, 'wa369_undo.sql'), new, old, [(n, o) for o, n in fw], 'undo', 'UNDO, only if needed: puts the page back as it was before the release. The tables stay (Sending off sends nothing).')
