do $gate$
declare v_live text; v_new text; n int; r record;
begin
  select md5(string_agg(content, '' order by part)) into v_live from public.site_files where path = 'index.html';
  if v_live <> '8ca6224396ad325ef93a9832255509a9' then raise exception 'the live page changed (%): rebuild on it first', v_live; end if;
  execute 'drop table if exists public.site_files_bak_wa464';
  execute 'create table public.site_files_bak_wa464 as select path, part, content, updated_at from public.site_files where path = ''index.html''';
  execute 'alter table public.site_files_bak_wa464 enable row level security';
  for r in select * from (values
    (1, $o0$'\u2019s inbox \u00b7 summed up by the Hub'$o0$, $n0$'\u2019s inbox' + (x.summary ? ' \u00b7 summed up by the Hub' : '')$n0$),
    (1, $o1$lastT ? 'by ' + first(lastT.created_by) :$o1$, $n1$lastT ? 'by ' + (window.w464 ? window.w464.name(lastT.created_by) : first(lastT.created_by)) :$n1$),
    (2, $o2$return '<div class="w394wp"><span class="w394ini">' + E(first(w.em).charAt(0)) + '</span><span><b>' + E(first(w.em)) + '</b><small>' + plural(w.n, 'touchpoint', 'touchpoints') + ' \u00b7 last ' + E(fmtDay(w.last)) + '</small></span></div>';$o2$, $n2$if (window.w464) return window.w464.who(w.em, plural(w.n, 'touchpoint', 'touchpoints') + ' \u00b7 last ' + fmtDay(w.last)); return '<div class="w394wp"><span class="w394ini">' + E(first(w.em).charAt(0)) + '</span><span><b>' + E(first(w.em)) + '</b><small>' + plural(w.n, 'touchpoint', 'touchpoints') + ' \u00b7 last ' + E(fmtDay(w.last)) + '</small></span></div>';$n2$),
    (2, $o3$(x.by ? '<span>' + E(x.by) + '</span>' : '') + (x.rp ?$o3$, $n3$(x.by ? (x.em && window.w464 ? window.w464.by(x.em, x.by) : '<span>' + E(x.by) + '</span>') : '') + (x.rp ?$n3$),
    (1, $o4$st: sent ? (x.meta.status || 'sent') : '', by: hubForm ?$o4$, $n4$st: sent ? (x.meta.status || 'sent') : '', em: (!sent && !hubForm && !system && /@/.test(String(x.created_by || '')) ? lower(x.created_by) : ''), by: hubForm ?$n4$),
    (1, $o5$staff: ['Staff', GREEN], alumni: ['Alumni', '#8C6A2E'], board: ['Board', '#4A4F57']
$o5$, $n5$staff: ['Staff', GREEN], alumni: ['Alumni', '#8C6A2E'], board: ['Board', '#4A4F57'], external: ['External', '#5B6470']
$n5$),
    (1, $o6$var KIND_ORDER = ['volunteer', 'donor', 'partner', 'supporter', 'staff', 'alumni', 'board'];$o6$, $n6$var KIND_ORDER = ['volunteer', 'donor', 'partner', 'supporter', 'staff', 'alumni', 'board', 'external'];$n6$),
    (1, $o7$var KIND_HAND = ['donor', 'partner', 'supporter', 'board'];$o7$, $n7$var KIND_HAND = ['donor', 'partner', 'supporter', 'board', 'external'];$n7$),
    (1, $o8$staff: 'Staff', alumni: 'Alumni', board: 'Board' }[k] || 'Contact'; }$o8$, $n8$staff: 'Staff', alumni: 'Alumni', board: 'Board', external: 'External contact' }[k] || 'Contact'; }$n8$),
    (1, $o9$</script>
</body>
</html>
$o9$, $n9$</script>
<!-- WA v464 (29/12/26, Steel: "in the touch points, I would like for people's profiles to look so on who on our team knows them ... their
     logos and profiles that we can click into"; "give them ... external contact"): on a contact's and an organization's card, "Who on our
     team knows them" shows each teammate's photo and name and opens their Hub profile; an email touchpoint on the timeline carries the same
     face. Contacts added from an inbox are the kind External (a chip beside Volunteer and Donor). Two helpers the cards call, a little CSS
     and one click handler; the cards fall back to what they drew before if this block is missing. Source: design/w464. -->
<style id="w464css">
a.w464wp{color:inherit;text-decoration:none;cursor:pointer;transition:background .16s cubic-bezier(.23,1,.32,1),transform .16s cubic-bezier(.23,1,.32,1);}
a.w464wp:hover{background:rgba(16,63,57,.09);}
a.w464wp:active{transform:scale(.98);}
a.w464wp:focus-visible,a.w464by:focus-visible{outline:2px solid #DCA527;outline-offset:2px;}
.w464wp .w464ph{width:32px;height:32px;border-radius:50%;flex:none;object-fit:cover;background:rgba(16,63,57,.08);}
.w464wp .w464go{margin-left:auto;flex:none;width:7px;height:7px;border-right:2px solid rgba(16,63,57,.35);border-bottom:2px solid rgba(16,63,57,.35);transform:rotate(-45deg);}
.w464wp > span:nth-child(2){min-width:0;}
.w464by{display:inline-flex;align-items:center;gap:6px;color:inherit;text-decoration:none;min-width:0;}
a.w464by:hover b{text-decoration:underline;}
.w464by .w464ph,.w464by .w464in{width:20px;height:20px;border-radius:50%;flex:none;object-fit:cover;}
.w464by .w464in{display:inline-grid;place-items:center;background:#103F39;color:#FFFBF0;font:600 10px/1 "Space Grotesk",sans-serif;}
.w464by b{font-weight:600;}
.w464by{white-space:nowrap;flex:none;}
#w152sheet .w394tl .by:has(.w464by){flex-wrap:wrap;row-gap:4px;}
#w152sheet .w394tl .by:has(.w464by) .w152mini{white-space:nowrap;flex:none;}
@media (prefers-reduced-motion: reduce){a.w464wp{transition:none;}a.w464wp:active{transform:none;}}
</style>
<script>
(function () {
  if (window.w464) return;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function cap(em) { var n = String(em || '').split('@')[0].split(/[._-]/)[0]; return n ? n.charAt(0).toUpperCase() + n.slice(1) : 'Someone'; }
  function member(em) {
    em = String(em || '').toLowerCase(); if (!em) return null;
    try { var all = (typeof DB_MEMBERS !== 'undefined' && DB_MEMBERS) || []; for (var i = 0; i < all.length; i++) if (String(all[i].email || '').toLowerCase() === em) return all[i]; } catch (e) { /* fine */ }
    return null;
  }
  function photo(m) { var u = m && m.avatar_url; return u && /^https?:\/\//.test(String(u)) ? String(u) : ''; }
  /* a row of "Who on our team knows them": sub is the line under the name (how many touchpoints, the last day) */
  function who(em, sub) {
    var m = member(em), name = (m && m.name) || cap(em), p = photo(m);
    var face = p ? '<img class="w464ph" src="' + esc(p) + '" alt="" loading="lazy">' : '<span class="w394ini">' + esc(name.charAt(0).toUpperCase()) + '</span>';
    var inner = face + '<span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span>';
    return m && m.id != null ? '<a class="w394wp w464wp" href="#person/' + esc(m.id) + '" data-w464go="1" title="Open ' + esc(name) + '\u2019s profile">' + inner + '<i class="w464go" aria-hidden="true"></i></a>'
      : '<div class="w394wp">' + inner + '</div>';
  }
  /* the line under a touchpoint: the teammate's face and name, then the words the card already wrote */
  function by(em, text) {
    var m = member(em); if (!m) return '<span>' + esc(text) + '</span>';
    var p = photo(m), name = m.name || cap(em);
    var face = p ? '<img class="w464ph" src="' + esc(p) + '" alt="" loading="lazy">' : '<span class="w464in">' + esc(name.charAt(0).toUpperCase()) + '</span>';
    var rest = String(text || '').replace(/^From [^\u2019']+[\u2019']s inbox/, 'from their inbox');
    return '<a class="w464by" href="#person/' + esc(m.id) + '" data-w464go="1" title="Open ' + esc(name) + '\u2019s profile">' + face + '<b>' + esc(name) + '</b></a><span>' + esc(rest === text && text.toLowerCase() === String(em).toLowerCase() ? 'logged it' : rest) + '</span>';
  }
  /* opening a profile from a card closes the card first, so the profile is not left behind it */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-w464go]') : null; if (!a) return;
    try { var x = document.querySelector('#w152sheet [data-w152close]'); if (x) x.click(); } catch (err) { /* fine */ }
  });
  /* the roster name for a mailbox, for the card's Last in touch */
  function name(em) { var m = member(em); return (m && m.name) || cap(em); }
  window.w464 = { v: 464, who: who, by: by, name: name };
  /* a card that was drawn before this block ran (a contact opened straight from its link) is drawn again with the faces */
  try { var who0 = document.querySelector('#w152sheet .w394who .w394wp'), tab0 = document.querySelector('#w152sheet [data-w394tab="overview"]'); if (who0 && tab0 && !document.querySelector('#w152sheet .w464wp')) tab0.click(); } catch (e) { /* fine */ }
})();
</script>
</body>
</html>
$n9$)
  ) as t(cnt, old, new) loop
    select coalesce(sum((length(content) - length(replace(content, r.old, ''))) / length(r.old)), 0) into n from public.site_files where path = 'index.html';
    if n <> r.cnt then raise exception 'an edit was found % times, expected %: %', n, r.cnt, left(r.old, 40); end if;
    update public.site_files set content = replace(content, r.old, r.new), updated_at = now() where path = 'index.html' and position(r.old in content) > 0;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> 'd19cedf732d019378bd7ed9282df818d' then raise exception 'the patched page is % and not the tested build', v_new; end if;
  perform public.call_edge('host-sync', '{}'::jsonb);
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'wave464', 'index.html', '8ca6224396ad325ef93a9832255509a9', 'd19cedf732d019378bd7ed9282df818d wave464: teammates'' photos and names on a contact''s touchpoints (open their profile), the External kind', 'Claude (Steel, 29/12/26)');
end $gate$;
