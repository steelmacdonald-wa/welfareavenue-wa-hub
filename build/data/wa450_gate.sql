-- wave450 (22/12/26): the page. Two edits on the live page, guarded on its md5 (design/w450/build_w450.py makes the same page: ce7a313387fa67283a0d8075a9ae1420, 11204680 bytes).
do $gate$
declare v_live text; v_new text; n int;
begin
  select md5(string_agg(content, '' order by part)) into v_live from public.site_files where path = 'index.html';
  if v_live <> 'e0422845b775946f653ae145a1e38481' then raise exception 'the live page changed (%): rebuild on it first', v_live; end if;
  -- wave122's isLeader, in part 3
  select (length(content) - length(replace(content, $o1$  function isLeader() { var r = role(); return r === 'admin' || r === 'leader'; }
  function tabVisible(id) {$o1$, ''))) / length($o1$  function isLeader() { var r = role(); return r === 'admin' || r === 'leader'; }
  function tabVisible(id) {$o1$) into n from public.site_files where path = 'index.html' and part = 3;
  if n <> 1 then raise exception 'edit 1 found % times in part 3', n; end if;
  update public.site_files set content = replace(content, $o1$  function isLeader() { var r = role(); return r === 'admin' || r === 'leader'; }
  function tabVisible(id) {$o1$, $n1$  /* WA v450 (22/12/26): the HR team (its access profile) keeps the Avenue Academy up to date like a leader does: add, edit, retire, assign */
  function hrEditor() { try { var r = role(); return typeof WA40_MINE !== 'undefined' && !!WA40_MINE && WA40_MINE.profile === 'hr' && r !== 'blocked' && r !== 'viewer' && r !== 'board'; } catch (e) { return false; } }
  function isLeader() { var r = role(); return r === 'admin' || r === 'leader' || hrEditor(); }
  function tabVisible(id) {$n1$), updated_at = now() where path = 'index.html' and part = 3;
  -- wave43's wa43CanEdit, in part 1
  select (length(content) - length(replace(content, $o2$        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader';
      }
    } catch (e) { /* fall through */ }
    return false;
  }
  function wa43Decorate() {$o2$, ''))) / length($o2$        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader';
      }
    } catch (e) { /* fall through */ }
    return false;
  }
  function wa43Decorate() {$o2$) into n from public.site_files where path = 'index.html' and part = 1;
  if n <> 1 then raise exception 'edit 2 found % times in part 1', n; end if;
  update public.site_files set content = replace(content, $o2$        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader';
      }
    } catch (e) { /* fall through */ }
    return false;
  }
  function wa43Decorate() {$o2$, $n2$        return WA40_MINE.role === 'admin' || WA40_MINE.role === 'leader' || (WA40_MINE.profile === 'hr' && WA40_MINE.role !== 'viewer' && WA40_MINE.role !== 'blocked');   /* wave450: the HR team too */
      }
    } catch (e) { /* fall through */ }
    return false;
  }
  function wa43Decorate() {$n2$), updated_at = now() where path = 'index.html' and part = 1;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> 'ce7a313387fa67283a0d8075a9ae1420' then raise exception 'the patched page is % and not the tested build', v_new; end if;
  perform public.call_edge('host-sync', '{}'::jsonb);
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'wave450', 'index.html', 'e0422845b775946f653ae145a1e38481', 'ce7a313387fa67283a0d8075a9ae1420 wave450: the HR team (its access profile) adds, edits and retires trainings in the Avenue Academy, as leaders and admins do', 'Claude (Steel, 22/12/26)');
end $gate$;
