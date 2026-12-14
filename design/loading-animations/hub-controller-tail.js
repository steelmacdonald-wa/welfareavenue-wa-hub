
  /* ---------- when to play, and which ---------- */
  function signedIn() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i) || ''; if (/^sb-.*-auth-token$/.test(k)) return true; } } catch (e) { /* no */ } return false; }
  var today = (function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
  var veil = document.getElementById('wa110veil');
  var reduce = false; try { reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduce = false; }
  var wide = W387P ? window.innerWidth >= 300 : (window.innerWidth >= 700 && window.innerWidth / Math.max(1, window.innerHeight) >= 0.9);
  var force = /[?&]w387=(\d+)/.exec(location.search || '');
  refresh();
  if (!force && (!veil || ready() || reduce || !wide || !signedIn())) return;

  var meals = Math.floor((+FEED.meals || 0) / 100) * 100, seenMeals = +(lsGet('w387.meals') || 0);
  var n = 0;
  if (force) n = Math.min(11, Math.max(1, +force[1]));
  else if (meals >= 100 && meals > seenMeals) n = 8;
  else if (lsGet('w387.day') === today) return;
  else {
    var pool = [1, 2, 3, 4, 5, 6, 7];
    if ((FEED.mails || []).length >= 2) pool.push(9);
    if ((FEED.shouts || []).length) pool.push(10);
    if (FEED.project && FEED.project.total) pool.push(11);
    var k = (+(lsGet('w387.next') || 0)) % pool.length; n = pool[k]; lsSet('w387.next', String(k + 1));
  }
  if (n === 8 && !(meals >= 100)) n = 1;
  if (n === 10) { var sh = FEED.shouts || [], si = (+(lsGet('w387.shout') || 0)) % Math.max(1, sh.length); SHOUT = sh[si] || null; lsSet('w387.shout', String(si + 1)); }

  /* ---------- the overlay ---------- */
  var css = document.createElement('style'); css.id = 'w387css';
  css.textContent = '#w387veil{position:fixed;inset:0;z-index:100001;background:#103F39;overflow:hidden;transition:opacity .45s cubic-bezier(.23,1,.32,1);font-family:"Space Grotesk","Helvetica Neue",Arial,sans-serif;color:#FFFAF2;}'
    + '#w387veil.out{opacity:0;pointer-events:none;}'
    + '#w387veil .w387stage{position:absolute;inset:0;}'
    + '#w387veil .w387stage>svg,#w387veil .w387stage>canvas{position:absolute;inset:0;width:100%;height:100%;}'
    + '#w387veil .w387skip{position:absolute;right:22px;bottom:20px;font:700 12px "Space Grotesk",Arial,sans-serif;letter-spacing:.6px;color:#FFFAF2;background:rgba(255,250,242,.08);border:1px solid rgba(255,250,242,.28);border-radius:999px;padding:9px 16px;cursor:pointer;opacity:0;transition:opacity .3s ease,transform .16s cubic-bezier(.23,1,.32,1),background-color .16s ease;}'
    + '#w387veil .w387skip.on{opacity:1;}#w387veil .w387skip:active{transform:scale(.97);}'
    + '@media (hover:hover) and (pointer:fine){#w387veil .w387skip:hover{background:rgba(255,250,242,.16);}}'
    + '#w387veil .w387skip:focus-visible{outline:2px solid #DCA527;outline-offset:3px;}'
    + '#w387veil .w387card{font-family:"Space Grotesk",Arial,sans-serif;color:#1F201E}'
    + '#w387veil .w387card small{display:block;font-weight:700;font-size:11.5px;letter-spacing:2.4px;color:#6F64AB;margin-bottom:8px}'
    + '#w387veil .w387card b{display:block;font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;font-weight:500;font-size:34px;line-height:1.02;text-transform:uppercase;color:#103F39;margin-bottom:10px;letter-spacing:.3px}'
    + '#w387veil .w387card span{display:block;font-size:15px;line-height:1.4}'
    + '#w387veil .w387mail{box-sizing:border-box;width:520px;height:200px;background:#FFFAF2;border-radius:16px;padding:24px 28px;font-family:"Space Grotesk",Arial,sans-serif;color:#1F201E;box-shadow:0 18px 40px rgba(0,0,0,.28)}'
    + '#w387veil .w387mail small{display:block;font-weight:700;font-size:12px;letter-spacing:2.4px;color:#6F64AB;margin-bottom:10px}'
    + '#w387veil .w387mail b{display:block;font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;font-weight:500;font-size:34px;line-height:1.04;text-transform:uppercase;color:#103F39;margin-bottom:10px;letter-spacing:.3px}'
    + '#w387veil .w387mail span{display:block;font-size:15px;color:#1F201E}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.id = 'w387veil'; box.setAttribute('role', 'presentation');
  var stage = document.createElement('div'); stage.className = 'w387stage'; stage.setAttribute('aria-hidden', 'true'); box.appendChild(stage);
  var skip = document.createElement('button'); skip.type = 'button'; skip.className = 'w387skip'; skip.textContent = 'Skip'; skip.title = 'Skip the animation and open the Hub'; box.appendChild(skip);
  document.body.appendChild(box);

  var S = null;
  try { S = SCENES[n](stage); } catch (e) { S = null; }
  if (!S) { try { box.remove(); css.remove(); } catch (e2) { /* no */ } return; }
  var t0 = null, done = false;
  function finish(why) {
    if (done) return; done = true;
    if (!force) {
      lsSet('w387.day', today);
      if (n === 8 && meals > seenMeals) lsSet('w387.meals', String(meals));
      if (n !== 8 && !seenMeals && meals) lsSet('w387.meals', String(meals));
    }
    box.classList.add('out');
    document.removeEventListener('keydown', onKey, true);
    setTimeout(function () { try { box.remove(); } catch (e) { /* no */ } }, 520);
    try { if (window.console && console.debug) console.debug('[w387] scene ' + n + ' closed: ' + why); } catch (e) { /* no */ }
  }
  function onKey(e) { if (e.key === 'Escape') finish('escape'); }
  document.addEventListener('keydown', onKey, true);
  skip.addEventListener('click', function () { finish('skip'); });
  setTimeout(function () { skip.classList.add('on'); }, 700);
  var END = Math.max(1, S.dur - 0.55);
  function frame(now) {
    if (done) return;
    if (t0 === null) t0 = now;
    var e = (now - t0) / 1000;
    if (e >= END && ready()) { try { S.draw(END); } catch (x) { /* no */ } finish('ended'); return; }
    if (e > 40) { finish('cap'); return; }
    var t = e >= END ? S.hold : e;
    try { S.draw(t); } catch (x) { finish('error'); return; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  try { window.w387 = { scene: n, finish: finish }; } catch (e) { /* no */ }
})();
</script>
