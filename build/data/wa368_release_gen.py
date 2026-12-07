import hashlib,re,subprocess
import wa368_c_edits as c_edits
R='/home/claude/welfareavenue-wa-hub/'
md5=lambda s: hashlib.md5(s.encode()).hexdigest()
a=open('/tmp/live/idx.html',encoding='utf8').read(); seg=open(R+'build/src/368_wave368.seg',encoding='utf8').read()
anchor="  setTimeout(fold, 700);\n})();\n</script>\n</body>"
i_ed=[(anchor,"  setTimeout(fold, 700);\n})();\n"+seg+"</script>\n</body>")]
i_ed.insert(0,("  var AGE = { child: 'Child', youth: 'Youth', adult: 'Adult', senior: 'Senior', unknown: 'Not noted' };","  var AGE = { child: 'Child (0-12)', youth: 'Teen (13-19)', young_adult: 'Young adult (20-29)', adult: 'Adult', senior: 'Senior (60+)', unknown: 'Not noted' };   /* wave368: the Tracking form's bands; Adult was 20-59 until 06/12/26, 30-59 since */"))
b=a
for o,n in i_ed: assert b.count(o)==1; b=b.replace(o,n)
assert b==open('/tmp/cand368.html',encoding='utf8').read()
c0=open('/tmp/live/c.html',encoding='utf8').read(); c1=c0
for o,n in c_edits.EDITS: assert c1.count(o)==1; c1=c1.replace(o,n)
def arr(eds,tag):
    out=[]
    for k,(o,n) in enumerate(eds):
        t0,t1='$%s_%d$'%(tag,2*k),'$%s_%d$'%(tag,2*k+1)
        assert t0 not in o+n and t1 not in o+n
        out.append('    array[%s%s%s,\n          %s%s%s]'%(t0,o,t0,t1,n,t1))
    return ',\n'.join(out)
T='''do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
@EDITS@
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = '@PATH@';
  v_md5 := md5(v);
  if v_md5 = '@NEW@' then raise notice '@PATH@ is already released, left as it is.'; return; end if;
  if v_md5 <> '@OLD@' then raise exception 'Nothing was changed: the live @PATH@ is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    -- a paste on Windows turns line ends into CR LF; the pages hold LF only
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');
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
  values ('site_deploy', '@PATH@', 'wave368 release', '@OLD@', '@NEW@', 'Claude (for Steel, 06/12/26)');
end $rel$;
'''
def block(path,eds,old,new,parts,tag):
    return T.replace('@EDITS@',arr(eds,tag)).replace('@PATH@',path).replace('@NEW@',md5(new)).replace('@OLD@',md5(old)).replace('@LEN@',str(len(new.encode()))).replace('@PARTS@',str(parts))
head="-- 06/12/26 - wave368: each person's page and forms on the Itinerary tab, and the forms listed on the volunteer's page (release).\n-- A good run ends with index.html at %s and c/index.html at %s. It changes only site_files ('c/index.html' and 'index.html'),\n-- logs two change_log rows and asks host-sync to publish. Run it as one transaction: a failed check changes nothing.\n" % (md5(b),md5(c1))
sql=head+block('c/index.html',c_edits.EDITS,c0,c1,1,'wc368')+block('index.html',i_ed,a,b,10,'wi368')+"select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;\n"
open(R+'build/data/wa368_release.sql','w',encoding='utf8').write(sql)
open(R+'build/c/index.html','w',encoding='utf8').write(c1)
print('idx',md5(a),'->',md5(b),len(b.encode())); print('c',md5(c0),'->',md5(c1),len(c1.encode())); print('release',len(sql.encode()),hashlib.md5(sql.encode()).hexdigest())
