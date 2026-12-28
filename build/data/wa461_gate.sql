do $gate$
declare v_live text; v_new text; n int; r record;
begin
  select md5(string_agg(content, '' order by part)) into v_live from public.site_files where path = 'index.html';
  if v_live <> '7ae2a1cde23a4845d3d0659486d882d9' then raise exception 'the live page changed (%): rebuild on it first', v_live; end if;
  for r in select * from (values
    (1, $o0$Do each part of a step, tick it, then confirm the step.</span>');$o0$, $n0$One step at a time: finish the open step and the next one opens.</span>');$n0$),
    (3, $o1$'Waiting for the Hub to see the first part.'$o1$, $n1$'Finish the item above first: the Hub sees it by itself.'$n1$),
    (1, $o2$</script>
</body>
</html>
$o2$, $n2$</script>
<!-- WA v461 (27/12/26): the onboarding plan, one step at a time. In a week of the plan the first open step is open and marked
     "Do this now"; the steps after it and the finished ones fold to their title (press a title to open or fold it). Nothing is locked and
     no rule changes: the same steps, the same confirm boxes (wave374), the same counts (wave285). CSS on wave37's rows inside wave167's
     journey, and one click handler. Browsers without :nth-child(n of S) keep the open steps unfolded. Source: design/w461. -->
<style id="w461css">
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):nth-child(1 of .w37step[data-w374]:not(.done)){position:relative;background:#fff;border-radius:16px;box-shadow:0 0 0 2px #DCA527,0 10px 26px rgba(16,63,57,.10);padding:34px 16px 14px;margin-top:10px;margin-bottom:12px;}
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):nth-child(1 of .w37step[data-w374]:not(.done))::before{content:'Do this now';position:absolute;top:11px;left:16px;font:700 11px/1 'Space Grotesk','Helvetica Neue',Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#8a6410;}
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):not(.w461open):not(:nth-child(1 of .w37step[data-w374]:not(.done))) > div > *:not(.nm),
#w122sheet .sh.w167 .w37wbody .w37step.done:not(.w461open) > div > *:not(.nm){display:none;}
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):not(.w461open):not(:nth-child(1 of .w37step[data-w374]:not(.done))){opacity:.72;}
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):not(:nth-child(1 of .w37step[data-w374]:not(.done))) > div > .nm,
#w122sheet .sh.w167 .w37wbody .w37step.done > div > .nm{cursor:pointer;}
#w122sheet .sh.w167 .w37wbody .w37step[data-w374]:not(.done):not(:nth-child(1 of .w37step[data-w374]:not(.done))) > div > .nm::after,
#w122sheet .sh.w167 .w37wbody .w37step.done > div > .nm::after{content:'';display:inline-block;width:7px;height:7px;margin-left:10px;border-right:2px solid rgba(16,63,57,.45);border-bottom:2px solid rgba(16,63,57,.45);transform:rotate(45deg) translateY(-3px);transition:transform .18s cubic-bezier(.23,1,.32,1);}
#w122sheet .sh.w167 .w37wbody .w37step.w461open > div > .nm::after{transform:rotate(225deg) translateY(-1px);}
#w122sheet .sh.w167 .w37wbody .w37step.w461open{opacity:1;}
@media (prefers-reduced-motion: reduce){#w122sheet .sh.w167 .w37wbody .w37step > div > .nm::after{transition:none;}}
</style>
<script>
(function () {
  if (window.w461) return;
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var nm = t.closest('#w122sheet .sh.w167 .w37wbody .w37step > div > .nm'); if (!nm) return;
    if (t.closest('a,button,input,label,select,textarea')) return;
    var st = nm.closest('.w37step'); if (!st) return;
    var body = st.parentNode, now = null;
    try { now = body.querySelector('.w37step[data-w374]:not(.done)'); } catch (x) { now = null; }
    if (st === now) return;                                         /* the open step stays open */
    if (!st.classList.contains('done') && !st.hasAttribute('data-w374')) return;   /* a group's title */
    st.classList.toggle('w461open');
  });
  window.w461 = { v: 461 };
})();
</script>
</body>
</html>
$n2$)
  ) as t(cnt, old, new) loop
    select coalesce(sum((length(content) - length(replace(content, r.old, ''))) / length(r.old)), 0) into n from public.site_files where path = 'index.html';
    if n <> r.cnt then raise exception 'an edit was found % times, expected %: %', n, r.cnt, left(r.old, 40); end if;
    update public.site_files set content = replace(content, r.old, r.new), updated_at = now() where path = 'index.html' and position(r.old in content) > 0;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> 'ba5788acf576a31c040833367189dd99' then raise exception 'the patched page is % and not the tested build', v_new; end if;
  perform public.call_edge('host-sync', '{}'::jsonb);
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'wave461', 'index.html', '7ae2a1cde23a4845d3d0659486d882d9', 'ba5788acf576a31c040833367189dd99 wave461: the onboarding plan, one step at a time (the first open step is open and marked Do this now, the rest fold to their title; nothing locked)', 'Claude (Steel, 27/12/26)');
end $gate$;
