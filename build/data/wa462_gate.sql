do $gate$
declare v_live text; v_new text; n int; r record;
begin
  select md5(string_agg(content, '' order by part)) into v_live from public.site_files where path = 'index.html';
  if v_live <> 'ba5788acf576a31c040833367189dd99' then raise exception 'the live page changed (%): rebuild on it first', v_live; end if;
  for r in select * from (values
    (1, $o0$    if (!R.length && !needApp) return false;
    S.onlyApp = !R.length;$o0$, $n0$    if (!R.length && !needApp) return false;
    try { if (!force && window.w462 && window.w462.has()) return false; } catch (x462) { /* wave462: no catch-up pop-up, carry on */ }
    S.onlyApp = !R.length;$n0$),
    (1, $o1$</script>
</body>
</html>
$o1$, $n1$</script>
<!-- WA v462 (27/12/26): catch up on your onboarding. Steel: someone with onboarding steps they have missed is asked, the next time they
     open the Hub, to do them; they can say Later, and it comes back until the steps are done.
     Who: the signed-in person, when their own plan has steps past their week (hub_due_items: kind onboarding, late). What: one card,
     the step to do now (the first in the plan's order, the one the plan marks Do this now), how many wait after it, Do it now (opens
     the plan) and Later. Later: closed for four hours on this device, then it is back on the next visit. It waits for the Hub's other
     pop-ups and reads wave376's list (window.w376.load). While someone has missed steps, wave377's Welcome back stands aside
     (one pop-up, not two); it returns once they are caught up. Fails quiet: no list, no pop-up. Source: design/w462. -->
<style id="w462css">
#w462{position:fixed;inset:0;z-index:99970;display:flex;align-items:flex-end;justify-content:center;font-family:'Space Grotesk','Helvetica Neue',Arial,sans-serif;color:#1F201E;}
@media (min-width:700px){#w462{align-items:center;padding:18px;}}
#w462 .bk{position:absolute;inset:0;background:rgba(16,24,22,.5);animation:w462fade .18s ease both;}
#w462 .pane{position:relative;width:min(520px,100%);max-height:90vh;overflow:auto;background:#FFFAF2;border-radius:24px 24px 0 0;box-shadow:0 24px 70px rgba(16,32,30,.3);padding:24px 24px 20px;box-sizing:border-box;animation:w462up .26s cubic-bezier(.23,1,.32,1) both;}
@media (min-width:700px){#w462 .pane{border-radius:24px;}}
#w462 .k{font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#8a6410;margin:0 0 6px;}
#w462 h2{font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:30px;line-height:1.05;text-transform:uppercase;letter-spacing:.01em;color:#103F39;margin:0 0 6px;}
#w462 .lead{font-size:14.5px;line-height:1.45;color:rgba(16,63,57,.78);margin:0 0 14px;}
#w462 .now{background:#fff;border-radius:16px;box-shadow:0 0 0 2px #DCA527;padding:14px 16px;margin:0 0 12px;}
#w462 .now .wk{font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:rgba(16,63,57,.6);}
#w462 .now b{display:block;font-size:17px;line-height:1.3;margin:2px 0 0;}
#w462 .now p{font-size:13.5px;line-height:1.45;color:rgba(16,63,57,.78);margin:6px 0 0;}
#w462 .then{font-size:13px;line-height:1.5;color:rgba(16,63,57,.7);margin:0 0 16px;}
#w462 .then b{color:#103F39;font-weight:600;}
#w462 .acts{display:flex;gap:10px;align-items:center;flex-wrap:wrap;}
#w462 .go,#w462 .later{appearance:none;border:0;border-radius:999px;font:inherit;font-size:14.5px;font-weight:700;padding:11px 20px;cursor:pointer;transition:transform .12s ease;}
#w462 .go{background:#103F39;color:#FFFAF2;}
#w462 .later{background:rgba(16,63,57,.08);color:#103F39;}
#w462 .go:active,#w462 .later:active{transform:scale(.97);}
#w462 .go:focus-visible,#w462 .later:focus-visible{outline:2px solid #DCA527;outline-offset:2px;}
#w462 .fine{font-size:12px;color:rgba(16,63,57,.6);margin:12px 0 0;}
@keyframes w462fade{from{opacity:0}to{opacity:1}}
@keyframes w462up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){#w462 .bk,#w462 .pane{animation:none;}#w462 .go,#w462 .later{transition:none;}}
</style>
<script>
(function () {
  if (window.w462) return;
  var KEY = 'wa462later', HOLD = 4 * 3600 * 1000, RANK = { 'WEEK 1': 1, 'WEEK 2': 2, 'WEEK 3': 3, 'WEEK 4': 4, '60 DAYS': 5, '90 DAYS': 6 };
  var S = { shown: false, tries: 0, timer: null, mem: 0, list: null };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function staff() { try { if (typeof MODE !== 'undefined' && MODE === 'board') return false; return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  function heldAt() { var v = 0; try { v = Number(localStorage.getItem(KEY)) || 0; } catch (e) { v = 0; } return Math.max(v, S.mem); }
  function held() { var t = heldAt(); return t > 0 && Date.now() - t < HOLD; }
  function hold() { S.mem = Date.now(); try { localStorage.setItem(KEY, String(S.mem)); } catch (e) { /* this visit only */ } }
  function tmpl(id) { try { var w = (typeof WA37 !== 'undefined' && WA37) ? WA37.tmpl || [] : []; for (var i = 0; i < w.length; i++) if (String(w[i].id) === String(id)) return w[i]; } catch (e) { /* none */ } return null; }
  function weekOf(x) { var t = tmpl(x.template_id); return String((t && t.section) || x.note || ''); }
  function missed() {
    var st = null; try { st = window.w376 && window.w376.state(); } catch (e) { st = null; }
    var a = st && st.data && st.data.items; if (!Array.isArray(a)) return null;
    var out = a.filter(function (x) { return x && x.kind === 'onboarding' && x.late === true; });
    out.sort(function (p, q) {
      var tp = tmpl(p.template_id), tq = tmpl(q.template_id);
      return ((RANK[weekOf(p)] || 9) - (RANK[weekOf(q)] || 9)) || ((Number(tp && tp.sort) || 0) - (Number(tq && tq.sort) || 0)) || String(p.title).localeCompare(String(q.title));
    });
    return out;
  }
  function words(t) {
    var d = String((t && t.description) || '').replace(/<[^>]*>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_#`]/g, '').split(/\n\s*\n|\n[-*\d]/)[0].replace(/\s+/g, ' ').trim();
    return d.length > 170 ? d.slice(0, 167).replace(/\s+\S*$/, '') + '...' : d;
  }
  function vis(el) { if (!el) return false; var c = getComputedStyle(el); return c.display !== 'none' && c.visibility !== 'hidden' && el.getClientRects().length > 0; }
  /* another pop-up, sheet, tour or the loading screen is on top of the page */
  function busy() {
    var kids = document.body ? document.body.children : [], W = window.innerWidth, H = window.innerHeight;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i]; if (el.id === 'w462' || !vis(el)) continue;
      var c = getComputedStyle(el); if (c.position !== 'fixed') continue;
      var r = el.getBoundingClientRect(); if (r.width >= W * 0.9 && r.height >= H * 0.9 && (Number(c.zIndex) || 0) >= 50) return true;
    }
    var m = document.getElementById('modalBack'); if (m && m.style.display === 'flex') return true;
    if (document.querySelector('.w122tp')) return true;
    return false;
  }
  function close(later) {
    var el = document.getElementById('w462'); if (el && el.parentNode) el.parentNode.removeChild(el);
    document.removeEventListener('keydown', esc, true);
    S.shown = false; hold();
    if (!later) location.hash = '#training/onboarding';
  }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(true); } }
  function show(list) {
    var x = list[0], t = tmpl(x.template_id), n = list.length, rest = list.slice(1, 4).map(function (y) { return E(y.title); });
    var wk = weekOf(x), d = words(t);
    var el = document.createElement('div'); el.id = 'w462'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'w462h');
    el.innerHTML = '<div class="bk" data-w462later="1"></div><div class="pane">'
      + '<p class="k">Your onboarding</p><h2 id="w462h">' + (n === 1 ? 'One step to catch up on' : n + ' steps to catch up on') + '</h2>'
      + '<p class="lead">' + (n === 1 ? 'It is past its week.' : 'They are past their week.') + ' One at a time: start with this one.</p>'
      + '<div class="now">' + (wk ? '<span class="wk">' + E(wk.charAt(0) + wk.slice(1).toLowerCase()) + '</span>' : '') + '<b>' + E(x.title) + '</b>' + (d ? '<p>' + E(d) + '</p>' : '') + '</div>'
      + (n > 1 ? '<p class="then">Then: <b>' + rest.join('</b>, <b>') + '</b>' + (n > 4 ? ' and ' + (n - 4) + ' more' : '') + '.</p>' : '')
      + '<div class="acts"><button type="button" class="go" data-w462go="1">Do it now</button><button type="button" class="later" data-w462later="1">Later</button></div>'
      + '<p class="fine">This comes back each time you open the Hub until your missed steps are done.</p></div>';
    document.body.appendChild(el);
    document.addEventListener('keydown', esc, true);
    S.shown = true; S.list = list;
    try { el.querySelector('.go').focus(); } catch (e) { /* fine */ }
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#w462')) return;
    if (t.closest('[data-w462go]')) { close(false); return; }
    if (t.closest('[data-w462later]')) { close(true); return; }
  });
  function tryShow() {
    clearTimeout(S.timer);
    if (S.shown || held()) return;
    if (S.tries++ > 120) return;
    if (!staff() || !window.w376 || typeof window.w376.load !== 'function') { S.timer = setTimeout(tryShow, 2000); return; }
    Promise.resolve(window.w376.load()).then(function () {
      var list = missed();
      if (list === null) { S.timer = setTimeout(tryShow, 3000); return; }   /* the list has not come yet */
      if (!list.length) return;                                             /* nothing missed: nothing to ask */
      if (busy()) { S.timer = setTimeout(tryShow, 1500); return; }
      if (S.shown || held()) return;
      show(list);
    }, function () { S.timer = setTimeout(tryShow, 3000); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { S.timer = setTimeout(tryShow, 2500); });
  else S.timer = setTimeout(tryShow, 2500);
  window.w462 = { check: function () { S.tries = 0; tryShow(); }, missed: missed, has: function () { var l = missed(); return !!(l && l.length) && staff(); }, state: function () { return S; } };
})();
</script>
</body>
</html>
$n1$)
  ) as t(cnt, old, new) loop
    select coalesce(sum((length(content) - length(replace(content, r.old, ''))) / length(r.old)), 0) into n from public.site_files where path = 'index.html';
    if n <> r.cnt then raise exception 'an edit was found % times, expected %: %', n, r.cnt, left(r.old, 40); end if;
    update public.site_files set content = replace(content, r.old, r.new), updated_at = now() where path = 'index.html' and position(r.old in content) > 0;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_new from public.site_files where path = 'index.html';
  if v_new <> '8ca6224396ad325ef93a9832255509a9' then raise exception 'the patched page is % and not the tested build', v_new; end if;
  perform public.call_edge('host-sync', '{}'::jsonb);
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('release', 'wave462', 'index.html', 'ba5788acf576a31c040833367189dd99', '8ca6224396ad325ef93a9832255509a9 wave462: catch up on your onboarding (a pop-up on arrival for missed steps: the first one, Do it now or Later; back each visit until they are done; Welcome back stands aside meanwhile)', 'Claude (Steel, 27/12/26)');
end $gate$;
