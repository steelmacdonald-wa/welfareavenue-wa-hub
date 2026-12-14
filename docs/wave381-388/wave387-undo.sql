-- wave387 undo (14/12/26): takes the loading-screen animations block off the Hub page.
-- Only if needed. Paste in the Supabase SQL editor and click Run. It removes the block that starts with the wave387 comment
-- and ends at its closing script tag, leaves everything else as it is (later waves included), then syncs the site.
-- The data function wa387_loading_feed stays (it only reads); drop it too if you want: drop function public.wa387_loading_feed();
do $$
declare cur text; nw text; anchor text := E'</body>\n</html>\n'; endtag text := E'}();\n</script>\n'; s int; e int; n int := 10; sz int; i int;
begin
  select string_agg(replace(content, chr(13), ''), '' order by part) into cur from public.site_files where path = 'index.html';
  s := position(E'<script>\n/* =====================================================================\n   wave387 (14/12/26' in cur);
  if s = 0 then raise exception 'wave387 block not found (already removed?)'; end if;
  e := position(endtag in substr(cur, s));
  if e = 0 then raise exception 'end of the wave387 block not found'; end if;
  nw := left(cur, s - 1) || substr(cur, s + e - 1 + length(endtag));
  sz := ceil(length(nw)::numeric / n);
  delete from public.site_files where path = 'index.html';
  for i in 1..n loop
    insert into public.site_files (path, part, content, updated_at) values ('index.html', i, substr(nw, (i - 1) * sz + 1, sz), now());
  end loop;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by, changed_at)
  values ('site_file', 'index.html', 'wave387 undo', md5(cur), md5(nw), 'undo file', now());
end $$;
select public.call_edge('host-sync', '{}'::jsonb);
