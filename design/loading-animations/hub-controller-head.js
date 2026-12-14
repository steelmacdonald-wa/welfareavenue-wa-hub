<script>
/* =====================================================================
   wave387 (14/12/26, Steel): the loading screen plays one of eleven brand animations.
   Steel (13/12 and 14/12/26): "animations on the loading page that highlight Building Pathways in our Community",
   "one going through our 8 charitable activities", "one on the partners we work with", "the flagship events like flag
   football, gift basket drive, rally paper", "every 100 meals we attain should be fun", "recent emails we've sent out",
   "an individual at Welfare Avenue for a milestone, a team making progress on a project". Then: "go ahead and publish -
   just make sure that it always aligns with how many meals we actually have given - there should be one number across the
   hub on how much we've given and that's add too as we count at our events".
   - The meals number comes only from www_impact_figures (through wa387_loading_feed): the base set with Steel plus every
     meal counted at a serving in the Program Builder tally. It is the same rounded figure wave375 shows everywhere else.
     The milestone animation plays once when that figure passes a new hundred.
   - Once a day per browser, a signed-in person sees one animation in full (a rotation), with Skip and Escape. Phones held
     upright get portrait layouts (wave389, 14/12/26). Other loads, reduced motion and signed-out visits keep the normal loading screen.
   - The overlay sits above the normal veil and leaves as the story ends, once the Hub is ready (never before it is ready,
     never longer than 40 s). Everything it shows comes from wa387_loading_feed, cached for the next load.
   Wrapped: nothing. Reads html.wa-ready only. ASCII only.
   ===================================================================== */
(function () {
  if (window.__w387) return; window.__w387 = true;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* fine */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wrap(s, n, max) { var w = String(s).split(/\s+/), out = [''], i; max = max || 2; for (i = 0; i < w.length; i++) { var cur = out[out.length - 1]; if ((cur + ' ' + w[i]).trim().length > n && cur && out.length < max) out.push(w[i]); else out[out.length - 1] = (cur ? cur + ' ' : '') + w[i]; } return out; }
  /* wave389: a phone held upright gets the portrait layouts */
  var W387P = window.innerWidth / Math.max(1, window.innerHeight) < 0.9;
  function ready() { return document.documentElement.classList.contains('wa-ready'); }
  var TEAMS = { opsmtl: 'OPERATIONS, MONTREAL', opstor: 'OPERATIONS, TORONTO', opsto: 'OPERATIONS, TORONTO', toronto: 'OPERATIONS, TORONTO', marketing: 'MARKETING', fundraising: 'FUNDRAISING', hr: 'HUMAN RESOURCES', finance: 'FINANCE', progdev: 'PROGRAM DEVELOPMENT', board: 'BOARD' };
  var IMG = 'https://zwnmulmnvopclzcvytce.supabase.co/storage/v1/object/public/content-images/photos/web/';
  var PH = { tent: IMG + '2022-01-winter-serving-team.jpg', team: IMG + '2024-07-summer-volunteer-team.jpg', food: IMG + 'food-salads-and-grapes.jpg', crew: IMG + '2022-02-winter-volunteer-group-a.jpg', flag: IMG + '2026-08-flag-football-on-the-run.jpg', gift: IMG + '2025-12-gift-baskets-the-crew.jpg' };
  var FEED = {}, SHOUT = null, CACHE = null;
  try { CACHE = JSON.parse(lsGet('w387.feed') || 'null'); } catch (e) { CACHE = null; }
  if (CACHE && CACHE.data && Date.now() - (CACHE.at || 0) < 14 * 86400000) FEED = CACHE.data;

  /* refresh the feed for the next load, once the Hub has started */
  function refresh() {
    var tries = 0;
    (function go() {
      if (!ready() || typeof db === 'undefined' || !db || !db.rpc) { if (++tries < 60) setTimeout(go, 1000); return; }
      try {
        Promise.resolve(db.rpc('wa387_loading_feed')).then(function (r) {
          if (r && r.data && typeof r.data === 'object') lsSet('w387.feed', JSON.stringify({ at: Date.now(), data: r.data }));
        }, function () { /* next time */ });
      } catch (e) { /* next time */ }
    })();
  }
