/* Welfare Avenue: five loading screen animations (preview, 14/12/26).
   Every frame is a pure function of time: window.seek(seconds) draws that exact frame. ?render stops the clock,
   ?s=N opens scene N. Brand: Community green, Dignity cream, Action gold, Possibility purple; Barlow Condensed and
   Space Grotesk; hand-drawn doodles; photos from the Photo library marked ready, tinted green. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var C = { G: '#DCA527', P: '#6F64AB', D: '#103F39', C: '#FFFAF2', K: '#1F201E' };
  /* wave389: phones held upright get a portrait canvas (720 x 1280) with the same stories laid out for it */
  var PORTRAIT = typeof W387P !== 'undefined' ? !!W387P : (/[?&]p=1/.test(location.search) || window.innerWidth / Math.max(1, window.innerHeight) < 0.9);
  var W = PORTRAIT ? 720 : 1200, H = PORTRAIT ? 1280 : 820, CX = W / 2;
  function PV(l, p) { return PORTRAIT ? p : l; }
  function F(n) { return PORTRAIT && n <= 22 ? Math.round(n * 1.45) : n; }
  var HEAD = "'Barlow Condensed','Arial Narrow',Arial,sans-serif", BODY = "'Space Grotesk','Helvetica Neue',Arial,sans-serif";

  /* ---------- time helpers ---------- */
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function bez(x1, y1, x2, y2) {
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 10; i++) {
        var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x;
        var d = 3 * x1 * (1 - t) * (1 - t) + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
        if (Math.abs(d) < 1e-6) break; t = clamp(t - cx / d);
      }
      return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t;
    };
  }
  var OUT = bez(.23, 1, .32, 1), IO = bez(.77, 0, .175, 1), SOFT = bez(.4, 0, .2, 1), IN = bez(.55, 0, 1, .45);
  function BACK(p) { if (p <= 0) return 0; if (p >= 1) return 1; var c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function wave(t, period, phase) { return 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / period + (phase || 0))); }

  /* ---------- svg helpers ---------- */
  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function stageSvg(stage) {
    var s = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', class: 'scn' }, stage);
    var d = el('defs', {}, s);
    d.innerHTML =
      '<filter id="cr" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="4" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".85" seed="9" result="g"/>' +
      '<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 2.45" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>' +
      '<filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<radialGradient id="blobg"><stop offset="0" stop-color="#6F64AB" stop-opacity=".95"/><stop offset=".55" stop-color="#6F64AB" stop-opacity=".7"/><stop offset="1" stop-color="#6F64AB" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="vig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#103F39" stop-opacity=".55"/><stop offset=".45" stop-color="#103F39" stop-opacity=".2"/><stop offset="1" stop-color="#103F39" stop-opacity=".92"/></linearGradient>' +
      '<radialGradient id="vig2" cx=".5" cy=".5" r=".75"><stop offset=".35" stop-color="#103F39" stop-opacity="0"/><stop offset="1" stop-color="#103F39" stop-opacity=".9"/></radialGradient>';
    s._defs = d; s._clip = 0;
    return s;
  }
  function drawOn(p, prog) {
    if (p._L == null) { p._L = p.getTotalLength(); p.style.strokeDasharray = p._L + ' ' + (p._L + 2); }
    p.style.strokeDashoffset = p._L * (1 - clamp(prog));
  }
  function setT(e, s) { e.setAttribute('transform', s); }
  function op(e, v) { e.setAttribute('opacity', v.toFixed(3)); }

  /* a photo backdrop, tinted green, slow push-in; the ambient purple spray */
  function backdrop(svg, src, strength) {
    var g = el('g', {}, svg);
    var img = src ? el('image', { href: src, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice' }, g) : null;
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#vig)' }, g);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#vig2)' }, g);
    var blob = el('ellipse', { cx: 120, cy: 40, rx: 360, ry: 260, fill: 'url(#blobg)' }, svg);
    return function (t, fade) {
      if (img) { var p = seg(t, 0, 14); op(img, (strength || .5) * SOFT(seg(t, 0, 1.4)) * (fade == null ? 1 : fade)); setT(img, 'translate(' + (CX * (1 - 1.07 + 0.04 * p)).toFixed(1) + ',' + (H / 2 * (1 - 1.07 + 0.04 * p)).toFixed(1) + ') scale(' + (1.07 - 0.04 * p).toFixed(4) + ')'); }
      setT(blob, 'translate(' + (18 * Math.sin(t * 0.35)).toFixed(1) + ',' + (12 * Math.sin(t * 0.27 + 1)).toFixed(1) + ')');
    };
  }

  /* text that rises from behind a clean cut line */
  function rise(svg, parent, build, pad) {
    pad = pad == null ? 8 : pad;
    var id = 'cl' + (svg._clip++);
    var cp = el('clipPath', { id: id }, svg._defs);
    var outer = el('g', { 'clip-path': 'url(#' + id + ')' }, parent);
    var inner = el('g', {}, outer);
    build(inner);
    var b = inner.getBBox();
    el('rect', { x: b.x - 400, y: b.y - pad, width: b.width + 800, height: b.height + pad * 2 }, cp);
    var hgt = b.height + pad * 2;
    return { box: b, set: function (p) { setT(inner, 'translate(0,' + ((1 - p) * hgt).toFixed(2) + ')'); } };
  }
  function tagline(svg, parent, cx, y, size) {
    var r = rise(svg, parent, function (g) {
      var t = el('text', { x: cx, y: y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 500, 'font-size': size, 'letter-spacing': size * 0.02, fill: C.C }, g);
      t.innerHTML = 'BUILDING PATHWAYS <tspan fill="' + C.G + '">IN OUR COMMUNITY</tspan>';
    });
    var rule = el('rect', { x: cx - 30, y: y + size * 0.42, width: 60, height: 4, rx: 2, fill: C.G }, parent);
    return function (p, q) { r.set(OUT(p)); setT(rule, 'translate(' + cx + ',0) scale(' + OUT(q).toFixed(3) + ',1) translate(' + (-cx) + ',0)'); };
  }

  /* hand-drawn icons, 48 x 48: ['p', d, colour, width] strokes draw on, ['f', d, colour] and ['c', x, y, r, colour] pop in */
  var ICN = {
    heart: [['p', 'M24 40.5C8 29 5.5 14.5 14.5 11c5-1.5 8.5 2.5 9.5 7 2-5 6-9 11-7 8.5 4 4 18.5-11 29.5z', 'P', 4.6]],
    star: [['p', 'M24 5.5l5.2 12.4 13.3 1.1-10.1 8.7 3.1 13-11.5-7-11.5 7 3.1-13L5.5 19l13.3-1.1z', 'G', 4.2]],
    flower: [['p', 'M24 27c-1 6 1 11 0 17', 'C', 3.6], ['p', 'M24.0 2.3A4.3 6.6 0 1 1 24.0 15.5A4.3 6.6 0 1 1 24.0 2.3', 'G', 3.8], ['p', 'M37.5 12.1A4.3 6.6 72 1 1 25.0 16.2A4.3 6.6 72 1 1 37.5 12.1', 'G', 3.8], ['p', 'M32.3 28.0A4.3 6.6 144 1 1 24.6 17.3A4.3 6.6 144 1 1 32.3 28.0', 'G', 3.8], ['p', 'M15.7 28.0A4.3 6.6 216 1 1 23.4 17.3A4.3 6.6 216 1 1 15.7 28.0', 'G', 3.8], ['p', 'M10.5 12.1A4.3 6.6 288 1 1 23.0 16.2A4.3 6.6 288 1 1 10.5 12.1', 'G', 3.8], ['c', 24, 16.5, 3.4, 'P']],
    a1: [['p', 'M5 41V25l7-6 7 6v16', 'C', 3.8], ['p', 'M20 41V15h10v26', 'C', 3.8], ['p', 'M31 41V27l6-5 6 5v14', 'C', 3.8], ['p', 'M9 11c8-7 22-7 30 0', 'G', 3.8], ['c', 9, 11, 2.6, 'G'], ['c', 39, 11, 2.6, 'G']],
    a2: [['p', 'M10.5 18h27l-2.5 23h-22z', 'G', 4], ['p', 'M18 18v-3.5a6 6 0 0 1 12 0V18', 'C', 3.6], ['f', 'M24 35c-7-4.5-6.5-10-2.7-9.6 1.4.2 2.2 1.2 2.7 2.4.5-1.2 1.3-2.2 2.7-2.4 3.8-.4 4.3 5.1-2.7 9.6z', 'P']],
    a3: [['p', 'M6.5 24h35c0 10-8 16.5-17.5 16.5S6.5 34 6.5 24z', 'G', 4.4], ['p', 'M18 18c-3-4 3-6.5 0-11', 'P', 3.6], ['p', 'M29 18c-3-4 3-6.5 0-11', 'P', 3.6]],
    a4: [['p', 'M14 24a10 10 0 1 0 20 0a10 10 0 1 0-20 0', 'G', 4], ['c', 24, 7, 3.4, 'C'], ['c', 38.5, 15.5, 3.4, 'P'], ['c', 38.5, 32.5, 3.4, 'C'], ['c', 24, 41, 3.4, 'P'], ['c', 9.5, 32.5, 3.4, 'C'], ['c', 9.5, 15.5, 3.4, 'P']],
    a5: [['p', 'M24 7v36', 'C', 3.8], ['p', 'M24 11h13l4.5 4.5L37 20H24', 'G', 3.8], ['p', 'M24 25H11l-4.5 4.5L11 34h13', 'P', 3.8], ['p', 'M17 43h14', 'C', 3.8]],
    a6: [['p', 'M24 13.5a4.2 4.2 0 1 1 0 .1', 'C', 3.6], ['p', 'M24 21v11', 'C', 3.8], ['p', 'M14 13l10 10 10-10', 'P', 3.8], ['p', 'M24 32l-7 10M24 32l7 10', 'C', 3.8], ['f', 'M40 3.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z', 'G'], ['f', 'M8 4l1.2 2.5 2.7.3-2 1.8.6 2.7-2.5-1.4-2.5 1.4.6-2.7-2-1.8 2.7-.3z', 'G']],
    a7: [['p', 'M27 24a10.5 10.5 0 1 1-21 0a10.5 10.5 0 1 1 21 0', 'P', 4.2], ['p', 'M42 24a10.5 10.5 0 1 1-21 0a10.5 10.5 0 1 1 21 0', 'G', 4.2], ['f', 'M24 29c-3.4-2.2-3.2-5-1.3-4.8.6.1 1 .6 1.3 1.2.3-.6.7-1.1 1.3-1.2 1.9-.2 2.1 2.6-1.3 4.8z', 'C']],
    a8: [['p', 'M7.5 20c0 3 0 5.5.5 8.5h8.5C22 31.5 28 35 34 38.5c.5-9.5 0-19.5 0-29C28 13 22 16.5 16.5 20z', 'G', 4.2], ['p', 'M13 29.5L16 40', 'G', 3.8], ['p', 'M39.5 17.5c3 3.5 3 9.5 0 13', 'P', 3.6], ['p', 'M43.5 13c5 6 5 16 0 22', 'P', 3.2]]
  };
  function icon(parent, spec, x, y, s, rough) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ') scale(' + s + ')', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, parent);
    if (rough !== false) g.setAttribute('filter', 'url(#cr)');
    var strokes = [], pops = [];
    spec.forEach(function (it) {
      if (it[0] === 'p') strokes.push(el('path', { d: it[1], stroke: C[it[2]], 'stroke-width': it[3] }, g));
      else if (it[0] === 'f') { var e = el('path', { d: it[1], fill: C[it[2]] }, g); e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; pops.push(e); }
      else { var c = el('circle', { cx: it[1], cy: it[2], r: it[3], fill: C[it[4]] }, g); c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center'; pops.push(c); }
    });
    return {
      g: g,
      set: function (p) {
        var n = strokes.length, span = pops.length ? 0.78 : 1;
        strokes.forEach(function (e, i) { var a = i / n * span * 0.6; drawOn(e, SOFT(seg(p, a, a + span * 0.4 + span * 0.6 / n))); });
        pops.forEach(function (e, i) { var q = BACK(seg(p, 0.62 + i * 0.05, 0.86 + i * 0.05)); e.style.transform = 'scale(' + q.toFixed(3) + ')'; op(e, Math.min(1, q * 1.5)); });
      }
    };
  }
  function ring(parent, x, y, color) {
    var c = el('circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: color || C.G, 'stroke-width': 3 }, parent);
    return function (p) { if (p <= 0 || p >= 1) { op(c, 0); return; } c.setAttribute('r', (10 + 70 * OUT(p)).toFixed(1)); op(c, (1 - p) * 0.9); c.setAttribute('stroke-width', (3 * (1 - p) + 0.5).toFixed(2)); };
  }

  /* the wordmark (letters without the E's bars), drawn from the real lockup */
  function wordmark(parent, x, y, s, withBars) {
    var g = el('g', { transform: 'translate(' + x + ',' + y + ') scale(' + s + ')', fill: C.C, color: C.C }, parent);
    g.innerHTML = WM.letters + WM.stem + (withBars ? WM.bars.join('') : '');
    return g;
  }
  var BAR = [[208.7, 123.52, 159.8, 18.12], [208.7, 163.76, 159.8, 16.13], [208.7, 205.78, 159.8, 17.9]];

  var SCENES = {};

  /* =================================================================================================
     1. THE PATHWAY. The three bars of the E pull back, then run out as three roads, each drawn by a gold
        pulse, to the values they lead to. Each value answers when its road arrives. Then the line.
     ================================================================================================= */
  SCENES[1] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.tent, .55);
    var all = el('g', {}, svg);
    var LX = PV(116, 70), LY = PV(196, 150), LS = PV(0.95, 0.85);
    var logo = el('g', {}, all);
    el('path', { d: SEC, fill: C.C, 'fill-rule': 'evenodd' }, logo);
    /* the secondary mark ends in the E: its three bars run off the right edge, so the roads can leave from them */
    var BARS = [[241.6, 262.0], [286.0, 303.6], [325.6, 345.1]], RX = 270.6;
    var DEST = PORTRAIT ? [[575, 440, 'heart', 'INCLUSION'], [590, 690, 'flower', 'COLLABORATION'], [575, 940, 'star', 'SELF-GROWTH']] : [[1010, 196, 'heart', 'INCLUSION'], [1052, 436, 'flower', 'COLLABORATION'], [1010, 668, 'star', 'SELF-GROWTH']];
    var roadsG = el('g', {}, all);
    var roads = BARS.map(function (bb, i) {
      var x0 = LX + RX * LS - 1.5, y0 = LY + (bb[0] + bb[1]) / 2 * LS, d = DEST[i], ex = d[0] - 92, ey = d[1];
      return el('path', { d: 'M' + x0 + ' ' + y0 + 'H' + (x0 + 70) + 'C' + (x0 + PV(250, 160)) + ' ' + y0 + ' ' + (ex - PV(250, 120)) + ' ' + ey + ' ' + (ex - 40) + ' ' + ey + 'H' + ex, fill: 'none', stroke: C.C, 'stroke-width': ((bb[1] - bb[0]) * LS).toFixed(1), 'stroke-linecap': 'butt' }, roadsG);
    });
    var caps = roads.map(function (r, i) { return el('circle', { r: ((BARS[i][1] - BARS[i][0]) * LS / 2).toFixed(1), fill: C.C, opacity: 0 }, all); });
    var heads = roads.map(function () { var g = el('g', {}, all); el('circle', { r: 18, fill: C.G, filter: 'url(#glow)', opacity: .9 }, g); el('circle', { r: 8.5, fill: C.G }, g); return g; });
    var waves = roads.map(function () { var g = el('g', {}, all); el('circle', { r: 13, fill: C.G, filter: 'url(#glow)', opacity: .8 }, g); el('circle', { r: 5.5, fill: C.C }, g); return g; });
    var rings = DEST.map(function (d) { return ring(all, d[0], d[1]); });
    var icons = DEST.map(function (d) { return icon(all, ICN[d[2]], d[0] - 62, d[1] - 62, 2.6); });
    var labels = DEST.map(function (d) { var t = el('text', { x: d[0], y: d[1] + 96, 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': F(16), 'letter-spacing': 3.4, fill: C.G }, all); t.textContent = d[3]; return t; });
    var l1 = rise(svg, all, function (g) { var t = el('text', { x: LX - 4, y: PV(640, 1110), 'font-family': HEAD, 'font-weight': 500, 'font-size': 58, 'letter-spacing': 1, fill: C.C }, g); t.textContent = 'BUILDING PATHWAYS'; });
    var l2 = rise(svg, all, function (g) { var t = el('text', { x: LX - 4, y: PV(700, 1172), 'font-family': HEAD, 'font-weight': 500, 'font-size': 58, 'letter-spacing': 1, fill: C.G }, g); t.textContent = 'IN OUR COMMUNITY'; });
    var rule = el('rect', { x: LX, y: PV(724, 1196), width: 60, height: 4, rx: 2, fill: C.G }, all);
    var START = [0.85, 0.97, 1.09], RUN = 1.1;
    return {
      dur: 8.6, hold: 4.2,
      draw: function (t) {
        amb(t);
        var ap = OUT(seg(t, 0.05, 0.65));
        /* anticipation: the mark gathers itself for a beat before the roads leave */
        var gather = 1 - 0.025 * Math.sin(Math.PI * seg(t, 0.55, 0.95));
        op(logo, ap); setT(logo, 'translate(' + (LX + RX * LS) + ',' + (LY + 16 * (1 - ap) + 300 * LS) + ') scale(' + gather.toFixed(4) + ') translate(' + (-RX * LS) + ',' + (-300 * LS) + ') scale(' + LS + ')');
        roads.forEach(function (r, i) {
          var p = IO(seg(t, START[i], START[i] + RUN)); drawOn(r, p);
          var L = r._L, pt = r.getPointAtLength(L * p);
          op(heads[i], p > 0 && p < 1 ? 1 : 0); setT(heads[i], 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
          op(caps[i], p > 0 ? 1 : 0); setT(caps[i], 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
          var arrive = START[i] + RUN;
          rings[i](seg(t, arrive - 0.05, arrive + 0.75));
          icons[i].set(seg(t, arrive - 0.1, arrive + 0.8));
          var lp = OUT(seg(t, arrive + 0.3, arrive + 0.8)); op(labels[i], lp); labels[i].setAttribute('y', (DEST[i][1] + 96 + 8 * (1 - lp)).toFixed(1));
          /* the hold: a second wave of light runs each road, and the value breathes as it arrives */
          var w = 0, wp = 0; if (t > 3.4) { var cyc = (t - 3.4 - i * 0.16) % 2.4; wp = IO(seg(cyc, 0, 1.1)); w = cyc >= 0 && cyc < 1.15 ? 1 : 0; }
          var wpt = r.getPointAtLength(L * wp); op(waves[i], w * (1 - seg(wp, .85, 1))); setT(waves[i], 'translate(' + wpt.x.toFixed(1) + ',' + wpt.y.toFixed(1) + ')');
          var br = t > 3.4 ? Math.exp(-Math.pow(((t - 3.4 - i * 0.16) % 2.4 - 1.15) / 0.18, 2)) : 0, k = 1 + 0.07 * br;
          icons[i].g.setAttribute('transform', 'translate(' + (DEST[i][0] - 62 * k) + ',' + (DEST[i][1] - 62 * k) + ') scale(' + (2.6 * k).toFixed(3) + ')');
        });
        l1.set(OUT(seg(t, 2.35, 2.95))); l2.set(OUT(seg(t, 2.5, 3.1)));
        setT(rule, 'translate(' + LX + ',0) scale(' + OUT(seg(t, 2.95, 3.45)).toFixed(3) + ',1) translate(' + (-LX) + ',0)');
        op(all, 1 - SOFT(seg(t, 7.9, 8.6)));
      }
    };
  };

  /* =================================================================================================
     2. EIGHT ADDRESSES ON WELFARE AVENUE. The E becomes the avenue. We walk down it; each of our eight
        charitable activities lives at a house. The house draws itself, its door opens, and the activity
        comes out of the door as the card from the onboarding deck. Every door we pass stays lit.
     ================================================================================================= */
  var ACTS = [
    ['Outreach & Partnerships', 'Build relationships with organizations, businesses and schools to widen our reach.', 'a1'],
    ['Relieving Poverty', 'Provide basic necessities to individuals and families.', 'a2'],
    ['Addressing Food Insecurity', 'Free, healthy meals for the people we serve.', 'a3'],
    ['Reducing Isolation', 'Build community around the meal, through shared meals and events.', 'a4'],
    ['Increasing Access to Resources', 'Connect people to housing, healthcare, employment and mental health support.', 'a5'],
    ['Mobilizing Youth & Volunteers', 'Engage students and young people through volunteering and leadership.', 'a6'],
    ['Collaborating with Non-profits', 'Work alongside other non-profits to address poverty at its roots.', 'a7'],
    ['Advocacy & Being a Voice', 'Amplify the voices of the people we serve and push for systemic change.', 'a8']
  ];
  SCENES[2] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, null);
    var rnd = rng(7);
    var sky = el('g', {}, svg), stars = [];
    for (var i = 0; i < 30; i++) { var sx = rnd() * 3600, sy = PV(150, 300) + rnd() * 230, ss = 0.25 + rnd() * 0.3; stars.push([icon(sky, ICN.star, sx, sy, ss, false), sx, sy, ss, rnd() * 6]); }
    var world = el('g', {}, svg);
    var GAP = 470, Y0 = PV(700, 1000);
    var road = [0, 1, 2].map(function (i) { return el('rect', { x: CX - 80, y: Y0 + 14 + i * 20, width: 160, height: 10, fill: C.C }, world); });
    var WS = [262, 290, 246, 300, 266, 284, 256, 288], HS = [190, 232, 178, 250, 202, 238, 188, 220];
    var houses = ACTS.map(function (a, k) {
      var cx = CX + k * GAP, w = WS[k], h = HS[k], top = Y0 - h, x0 = cx - w / 2, x1 = cx + w / 2;
      var g = el('g', {}, world);
      var gable = k % 3 !== 1;
      var d = gable ? 'M' + x0 + ' ' + Y0 + 'V' + top + 'L' + cx + ' ' + (top - 74) + 'L' + x1 + ' ' + top + 'V' + Y0
                    : 'M' + x0 + ' ' + Y0 + 'V' + top + 'H' + x1 + 'V' + Y0 + 'M' + (x0 - 12) + ' ' + top + 'H' + (x1 + 12);
      var out = el('path', { d: d, fill: 'none', stroke: C.C, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', filter: 'url(#cr)' }, g);
      var spill = el('path', { d: 'M' + (cx - 26) + ' ' + Y0 + 'L' + (cx + 26) + ' ' + Y0 + 'L' + (cx + 70) + ' ' + (Y0 + 70) + 'L' + (cx - 70) + ' ' + (Y0 + 70) + 'Z', fill: C.G, opacity: 0, filter: 'url(#soft)' }, g);
      var lightGlow = el('rect', { x: cx - 26, y: Y0 - 86, width: 52, height: 86, fill: C.G, filter: 'url(#glow)', opacity: 0 }, g);
      var light = el('rect', { x: cx - 26, y: Y0 - 86, width: 52, height: 86, fill: C.G, opacity: 0 }, g);
      var frame = el('path', { d: 'M' + (cx - 26) + ' ' + Y0 + 'V' + (Y0 - 86) + 'H' + (cx + 26) + 'V' + Y0, fill: 'none', stroke: C.C, 'stroke-width': 4, filter: 'url(#cr)' }, g);
      var leaf = el('rect', { x: cx - 24, y: Y0 - 84, width: 48, height: 84, fill: '#0c332e', stroke: C.C, 'stroke-width': 2 }, g);
      var num = el('text', { x: cx, y: Y0 - 100, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 500, 'font-size': 30, fill: C.G }, g); num.textContent = k + 1;
      var wins = [], rows = Math.max(1, Math.floor((h - 112) / 52));
      for (var r = 0; r < rows; r++) [-1, 1].forEach(function (sd) {
        var wx = cx + sd * (w / 4) - 18, wy = top + 26 + r * 52;
        var wg = el('rect', { x: wx, y: wy, width: 36, height: 30, rx: 3, fill: C.G, opacity: 0 }, g);
        var wo = el('rect', { x: wx, y: wy, width: 36, height: 30, rx: 3, fill: 'none', stroke: C.C, 'stroke-width': 3, filter: 'url(#cr)' }, g);
        wins.push([wg, wo]);
      });
      return { cx: cx, g: g, out: out, spill: spill, light: light, lightGlow: lightGlow, frame: frame, leaf: leaf, num: num, wins: wins };
    });
    /* the card, in screen space */
    var cardG = el('g', {}, svg);
    var cardIn = el('g', {}, cardG);
    el('rect', { x: 0, y: 0, width: 400, height: 214, rx: 14, fill: C.C }, cardIn);
    el('rect', { x: 0, y: 0, width: 400, height: 214, rx: 14, fill: 'none', stroke: C.G, 'stroke-width': 2, opacity: .5 }, cardIn);
    var fo = el('foreignObject', { x: 26, y: 22, width: 290, height: 180 }, cardIn);
    var card = document.createElement('div'); card.className = 'card'; fo.appendChild(card);
    var cardIcons = ACTS.map(function (a) { var ic = icon(cardIn, ICN[a[2]], 312, 20, 1.45); op(ic.g, 0); return ic; });
    var hud = el('g', {}, svg);
    var over = el('text', { x: 60, y: PV(92, 196), 'font-family': BODY, 'font-weight': 700, 'font-size': F(13), 'letter-spacing': 3, fill: C.G }, hud); over.textContent = 'WHAT WE DO, ONE ADDRESS AT A TIME';
    var dots = ACTS.map(function (a, k) { return el('circle', { cx: 66 + k * PV(22, 30), cy: PV(116, 232), r: PV(5, 7), fill: 'none', stroke: C.C, 'stroke-width': 2 }, hud); });
    var wmg = wordmark(hud, PV(940, 60), PV(64, 56), PV(0.32, 0.36), true);
    var A0 = 1.7, D = 3.0, TRAVEL = 1.05;
    function camAt(t) {
      var x = 0;
      for (var k = 1; k < 8; k++) { var a = A0 + k * D; x += GAP * IO(seg(t, a - TRAVEL, a)); }
      return x;
    }
    return {
      dur: A0 + 8 * D + 0.9, hold: A0 + 1.2,
      draw: function (t) {
        amb(t);
        var cam = camAt(t);
        setT(world, 'translate(' + (-cam).toFixed(2) + ',0)');
        setT(sky, 'translate(' + (-cam * 0.12).toFixed(2) + ',0)');
        stars.forEach(function (s) { s[0].set(seg(t, 0.4 + s[4] * 0.1, 1.4 + s[4] * 0.1)); op(s[0].g, 0.35 + 0.5 * wave(t + s[4], 3.2 + s[4] * 0.3)); });
        /* the E becomes the avenue: three short bars stretch out both ways */
        var e = IO(seg(t, 0.25, 1.25));
        road.forEach(function (r, i) { var half = lerp(80, 4200, IO(seg(t, 0.3 + i * 0.06, 1.3 + i * 0.06))); r.setAttribute('x', (CX - Math.min(half, 900)).toFixed(1)); r.setAttribute('width', (Math.min(half, 900) + half).toFixed(1)); op(r, OUT(seg(t, 0, 0.3))); });
        houses.forEach(function (h, k) {
          var a = A0 + k * D, build0 = k === 0 ? 0.75 : a - TRAVEL + 0.1;
          drawOn(h.out, SOFT(seg(t, build0, build0 + 0.95)));
          drawOn(h.frame, SOFT(seg(t, build0 + 0.35, build0 + 0.95)));
          var vis = SOFT(seg(t, build0 + 0.5, build0 + 0.9)); op(h.num, vis); op(h.leaf, vis);
          h.wins.forEach(function (w, j) { drawOn(w[1], SOFT(seg(t, build0 + 0.4 + j * 0.05, build0 + 0.9 + j * 0.05))); });
          var open = OUT(seg(t, a, a + 0.5));
          h.leaf.setAttribute('transform', 'translate(' + (h.cx - 24) + ',0) scale(' + (1 - 0.82 * open).toFixed(3) + ',1) translate(' + (-(h.cx - 24)) + ',0)');
          op(h.light, open); op(h.lightGlow, open * (0.7 + 0.15 * wave(t, 2.6, k * .2))); op(h.spill, open * 0.35);
          h.wins.forEach(function (w, j) { op(w[0], 0.85 * OUT(seg(t, a + 0.35 + j * 0.09, a + 0.65 + j * 0.09)) * (0.85 + 0.15 * wave(t, 3 + j, k))); });
        });
        /* which activity is on the card */
        var k = Math.max(0, Math.min(7, Math.floor((t - A0 + TRAVEL - 0.35) / D)));
        var a = A0 + k * D, enter = seg(t, a + 0.08, a + 0.72), leave = k < 7 ? seg(t, a + D - TRAVEL, a + D - TRAVEL + 0.32) : seg(t, A0 + 8 * D + 0.2, A0 + 8 * D + 0.6);
        if (card._k !== k) { card._k = k; card.innerHTML = '<small>' + (k + 1) + ' WELFARE AVENUE</small><b>' + ACTS[k][0] + '</b><span>' + ACTS[k][1] + '</span>'; }
        cardIcons.forEach(function (ic, j) { op(ic.g, j === k ? 1 : 0); if (j === k) ic.set(seg(t, a + 0.45, a + 1.25)); });
        /* the card grows out of the open door (600, Y0-43) to its place; it leaves faster than it came */
        var CS = PV(1, 1.3), pe = OUT(enter), sc = lerp(0.12, CS, BACK(enter));
        var tx = lerp(CX - 200 * 0.12, CX - 200 * CS, pe), ty = lerp(Y0 - 43 - 107 * 0.12, PV(168, 320), pe);
        var lx = 0, ly = -60 * IN(leave), lr = -4 * IN(leave);
        setT(cardG, 'translate(' + (tx + lx).toFixed(1) + ',' + (ty + ly).toFixed(1) + ') rotate(' + (-1.6 * pe + lr).toFixed(2) + ') scale(' + sc.toFixed(3) + ')');
        op(cardG, Math.min(1, enter * 3) * (1 - leave));
        dots.forEach(function (d, j) { var on = t >= A0 + j * D; d.setAttribute('fill', on ? C.G : 'none'); d.setAttribute('stroke', on ? C.G : C.C); d.setAttribute('r', (j === k && on ? 6.5 : 5) * PV(1, 1.4)); });
        op(hud, OUT(seg(t, 0.3, 0.9)));
        op(world, 1 - SOFT(seg(t, A0 + 8 * D + 0.3, A0 + 8 * D + 0.9)));
      }
    };
  };

  /* =================================================================================================
     3. GATHERING. People arrive from every side and gather into a heart. The heart beats, then the same
        people re-form as Welfare Avenue: the community is the organization. The E's bars land in gold.
     ================================================================================================= */
  SCENES[3] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.team, .5);
    var cv = document.createElement('canvas'); cv.className = 'cv'; stage.appendChild(cv);
    var over = stageSvg(stage); over.classList.add('over');
    var tag = tagline(over, over, CX, PV(708, 960), PV(42, 40));
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var P = [], ready = false;
    /* sample the wordmark into points */
    var WX = PV(268, 28), WY = PV(250, 520), WSC = 1.0, HX = CX, HY = PV(330, 560);
    var off = document.createElement('canvas'); off.width = 664; off.height = 226;
    var img = new Image();
    img.onload = function () {
      var o = off.getContext('2d'); o.drawImage(img, 0, 0);
      var data = o.getImageData(0, 0, 664, 226).data, pts = [], step = 6.2;
      for (var y = step / 2; y < 226; y += step) for (var x = step / 2; x < 664; x += step) { var i = (Math.floor(y) * 664 + Math.floor(x)) * 4; if (data[i + 3] > 140) pts.push([x, y, x > 205 && x < 370 && y > 118 && y < 226 && !(x < 212) ? 1 : 0]); }
      var N = pts.length, rnd = rng(11);
      /* heart: rejection-sample the same number of points inside the shape */
      var hp = new Path2D(), hx = HX, hy = HY, hs = PV(11.5, 10.5);
      for (var a = 0; a <= Math.PI * 2 + 0.01; a += 0.02) { var X = 16 * Math.pow(Math.sin(a), 3), Y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); if (a === 0) hp.moveTo(hx + X * hs, hy + Y * hs); else hp.lineTo(hx + X * hs, hy + Y * hs); }
      var heart = [], tries = 0, test = ctx;
      test.setTransform(1, 0, 0, 1, 0, 0);
      var hsSide = Math.sqrt((Math.PI * 180 * hs * hs) / N) * 0.92;
      for (var yy = hy - 18 * hs; yy < hy + 18 * hs; yy += hsSide) for (var xx = hx - 18 * hs + ((Math.round(yy / hsSide) % 2) * hsSide / 2); xx < hx + 18 * hs; xx += hsSide) if (test.isPointInPath(hp, xx, yy)) heart.push([xx, yy]);
      while (heart.length > N) heart.splice(Math.floor(rnd() * heart.length), 1);
      while (heart.length < N) heart.push(heart[Math.floor(rnd() * heart.length)].slice());
      heart.sort(function (a, b) { return a[0] - b[0]; });
      pts.sort(function (a, b) { return a[0] - b[0]; });
      var cols = [C.C, C.C, C.C, C.G, C.P];
      for (var j = 0; j < N; j++) {
        var ang = rnd() * Math.PI * 2, rad = 760 + rnd() * 260;
        var sx = CX + Math.cos(ang) * rad, sy = PV(410, 640) + Math.sin(ang) * rad * PV(0.8, 1.2);
        var w = pts[j];
        P.push({ sx: sx, sy: sy, hx: heart[j][0], hy: heart[j][1], wx: WX + w[0] * WSC, wy: WY + w[1] * WSC, bar: w[2], col: cols[Math.floor(rnd() * cols.length)],
          d1: 0.1 + (ang / (Math.PI * 2)) * 0.55 + rnd() * 0.35, d2: (w[0] / 664) * 0.55 + rnd() * 0.12, arc1: (rnd() - .5) * 340, arc2: (rnd() - .5) * 140 });
      }
      ready = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="664" height="226" viewBox="0 0 663.95 226"><g fill="#000">' + WM.letters + WM.stem + WM.bars.join('') + '</g></svg>');
    function mix(c1, c2, p) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, p)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, p)), bl = Math.round(lerp(a & 255, b & 255, p)); return 'rgb(' + r + ',' + g + ',' + bl + ')'; }
    function at(q, t) {
      /* fly in (arc), gather in the heart, beat, stream into the wordmark (arc) */
      var p1 = OUT(seg(t, q.d1, q.d1 + 1.15)), p2 = IO(seg(t, 2.85 + q.d2, 2.85 + q.d2 + 1.0));
      var x, y;
      if (p2 <= 0) {
        var mx = (q.sx + q.hx) / 2 - (q.hy - q.sy) * 0.18, my = (q.sy + q.hy) / 2 + (q.hx - q.sx) * 0.18;
        x = (1 - p1) * (1 - p1) * q.sx + 2 * (1 - p1) * p1 * mx + p1 * p1 * q.hx; y = (1 - p1) * (1 - p1) * q.sy + 2 * (1 - p1) * p1 * my + p1 * p1 * q.hy;
        var beat = Math.exp(-Math.pow((t - 1.9) / 0.09, 2)) + 0.65 * Math.exp(-Math.pow((t - 2.18) / 0.09, 2)) + Math.exp(-Math.pow((t - 2.55) / 0.09, 2)) * 0.0;
        x = HX + (x - HX) * (1 + 0.06 * beat); y = HY + (y - HY) * (1 + 0.06 * beat);
      } else {
        var cx2 = (q.hx + q.wx) / 2 + q.arc2, cy2 = Math.min(q.hy, q.wy) - 60;
        x = (1 - p2) * (1 - p2) * q.hx + 2 * (1 - p2) * p2 * cx2 + p2 * p2 * q.wx; y = (1 - p2) * (1 - p2) * q.hy + 2 * (1 - p2) * p2 * cy2 + p2 * p2 * q.wy;
      }
      return [x, y, p1, p2];
    }
    function size() { var r = stage.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); var s = Math.min(r.width / W, r.height / H); return [s * dpr, (r.width - W * s) / 2 * dpr, (r.height - H * s) / 2 * dpr]; }
    var M = size(); window.addEventListener('resize', function () { M = size(); });
    return {
      dur: 9, hold: 5.2,
      draw: function (t) {
        amb(t);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        if (!ready) return;
        ctx.setTransform(M[0], 0, 0, M[0], M[1], M[2]);
        var fade = 1 - SOFT(seg(t, 8.3, 9));
        /* the heart's ripple on the first beat */
        var rp = seg(t, 1.85, 2.9); if (rp > 0 && rp < 1) { ctx.beginPath(); ctx.arc(HX, HY, 60 + 260 * OUT(rp), 0, Math.PI * 2); ctx.strokeStyle = 'rgba(220,165,39,' + (0.55 * (1 - rp)).toFixed(3) + ')'; ctx.lineWidth = 3 * (1 - rp) + 0.5; ctx.stroke(); }
        var shimmer = t > 4.6 ? ((t - 4.6) % 2.6) / 1.4 : -1;
        for (var j = 0; j < P.length; j++) {
          var q = P[j], a = at(q, t), x = a[0], y = a[1];
          if (a[2] <= 0) continue;
          var r = 2.7;
          var land1 = seg(t, q.d1 + 1.0, q.d1 + 1.3), land2 = a[3];
          r *= 1 + 0.5 * Math.sin(Math.PI * land1) * (a[3] <= 0 ? 1 : 0);
          var col = a[3] > 0 ? mix(q.col, q.bar ? C.G : C.C, SOFT(a[3])) : q.col;
          /* trails: three earlier positions, fading */
          if ((a[2] > 0.02 && a[2] < 0.98) || (a[3] > 0.02 && a[3] < 0.98)) {
            for (var k = 1; k <= 3; k++) { var b = at(q, t - k * 0.035); ctx.globalAlpha = 0.22 / k * fade; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b[0], b[1], r * (1 - k * 0.18), 0, 6.283); ctx.fill(); }
          }
          var sh = shimmer >= 0 ? Math.exp(-Math.pow(((x - WX) / 664 - shimmer) / 0.06, 2)) : 0;
          ctx.globalAlpha = Math.min(1, a[2] * 3) * fade; ctx.fillStyle = sh > 0.05 ? mix(q.bar ? C.G : C.C, '#ffffff', sh * 0.8) : col;
          ctx.beginPath(); ctx.arc(x, y, r * (1 + sh * 0.35), 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
        tag(seg(t, 3.95, 4.6), seg(t, 4.35, 4.85));
        op(over, fade);
      }
    };
  };

  /* =================================================================================================
     4. AROUND THE MEAL. Seen from above: the table draws itself, the meals are set down, people pull up a
        chair from both sides and the heart appears between them. Reduce isolation, build community.
     ================================================================================================= */
  SCENES[4] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.food, .42);
    var g = el('g', {}, svg);
    var TX = PV(250, 30), TY = PV(300, 480), TW = PV(700, 660), TH = 170;
    var table = el('path', { d: 'M' + (TX + 30) + ' ' + TY + 'H' + (TX + TW - 30) + 'Q' + (TX + TW) + ' ' + TY + ' ' + (TX + TW) + ' ' + (TY + 30) + 'V' + (TY + TH - 30) + 'Q' + (TX + TW) + ' ' + (TY + TH) + ' ' + (TX + TW - 30) + ' ' + (TY + TH) + 'H' + (TX + 30) + 'Q' + TX + ' ' + (TY + TH) + ' ' + TX + ' ' + (TY + TH - 30) + 'V' + (TY + 30) + 'Q' + TX + ' ' + TY + ' ' + (TX + 30) + ' ' + TY + 'Z', fill: 'none', stroke: C.C, 'stroke-width': 5, filter: 'url(#cr)' }, g);
    var tableFill = el('rect', { x: TX, y: TY, width: TW, height: TH, rx: 30, fill: C.D, opacity: 0 }, g);
    g.insertBefore(tableFill, table);
    var seats = [], XS = PORTRAIT ? [105, 220, 500, 615] : [340, 462, 738, 860], n = 4;
    for (var i = 0; i < n; i++) { var x = XS[i]; seats.push([x, TY + 44, -1]); seats.push([x, TY + TH - 44, 1]); }
    var rnd = rng(3), cols = [C.C, C.G, C.P];
    var bowls = seats.map(function (s, j) {
      var bg = el('g', {}, g);
      el('circle', { cx: s[0], cy: s[1], r: 24, fill: 'none', stroke: C.G, 'stroke-width': 4, filter: 'url(#cr)' }, bg);
      el('circle', { cx: s[0], cy: s[1], r: 12, fill: 'none', stroke: C.G, 'stroke-width': 2.5, opacity: .7 }, bg);
      var steam = [0, 1].map(function (q) { return el('path', { d: 'M' + (s[0] - 6 + q * 12) + ' ' + (s[1] - 4) + 'c-5-8 5-12 0-20', fill: 'none', stroke: C.C, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 }, bg); });
      return { g: bg, s: s, steam: steam, d: 1.0 + (j % 2 ? 0.05 : 0) + Math.floor(j / 2) * 0.09 };
    });
    var people = seats.map(function (s, j) {
      var pg = el('g', {}, g);
      var col = cols[j % 3];
      var dir = s[2];
      /* a person seen from above: shoulders, then the head turned to the table */
      el('path', { d: 'M' + (s[0] - 36) + ' ' + (s[1] + dir * 104) + 'C' + (s[0] - 36) + ' ' + (s[1] + dir * 78) + ' ' + (s[0] + 36) + ' ' + (s[1] + dir * 78) + ' ' + (s[0] + 36) + ' ' + (s[1] + dir * 104) + 'Z', fill: col, opacity: .55 }, pg);
      el('circle', { cx: s[0], cy: s[1] + dir * 84, r: 16, fill: col, stroke: C.D, 'stroke-width': 3 }, pg);
      return { g: pg, s: s, from: (rnd() - .5) * 260, d: 1.75 + rnd() * 0.55 };
    });
    var heart = icon(g, ICN.heart, CX - 48, TY + TH / 2 - 48, 2);
    var links = null, linkPaths = [];
    var over = rise(svg, g, function (q) { var t = el('text', { x: CX, y: PV(165, 300), 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': F(17), 'letter-spacing': 3.4, fill: C.G }, q); t.textContent = 'AROUND THE MEAL, NO ONE IS ALONE'; });
    var tag = tagline(svg, g, CX, PV(690, 920), PV(50, 40));
    return {
      dur: 9, hold: 4.6,
      draw: function (t) {
        amb(t);
        drawOn(table, SOFT(seg(t, 0.1, 1.0))); op(tableFill, 0.55 * SOFT(seg(t, 0.6, 1.2)));
        bowls.forEach(function (b, j) {
          var p = seg(t, b.d, b.d + 0.38), sc = lerp(1.25, 1, OUT(p));
          op(b.g, OUT(p)); b.g.setAttribute('transform', 'translate(' + b.s[0] + ',' + b.s[1] + ') scale(' + sc.toFixed(3) + ') translate(' + (-b.s[0]) + ',' + (-b.s[1]) + ')');
          b.steam.forEach(function (st, q) { var cyc = ((t - b.d - 0.5 - q * 0.6 - j * 0.13) % 1.9 + 1.9) % 1.9 / 1.9; op(st, t > b.d + 0.5 ? Math.sin(Math.PI * cyc) * 0.6 : 0); setT(st, 'translate(0,' + (-14 * cyc).toFixed(1) + ')'); });
        });
        people.forEach(function (p) {
          var q = OUT(seg(t, p.d, p.d + 0.8)), dir = p.s[2];
          var dx = (1 - q) * p.from, dy = (1 - q) * dir * 230;
          var bob = t > p.d + 0.8 ? 2.2 * Math.sin((t - p.d) * 2.1) : 0;
          setT(p.g, 'translate(' + dx.toFixed(1) + ',' + (dy + bob).toFixed(1) + ')'); op(p.g, Math.min(1, q * 2.4));
        });
        heart.set(seg(t, 2.75, 3.45));
        var hb = t > 3.5 ? 1 + 0.05 * Math.exp(-Math.pow(((t - 3.5) % 2.2 - 0.3) / 0.1, 2)) : 1;
        heart.g.setAttribute('transform', 'translate(' + (CX - 48 * hb) + ',' + (TY + TH / 2 - 48 * hb) + ') scale(' + (2 * hb).toFixed(3) + ')');
        
        over.set(OUT(seg(t, 2.6, 3.1)));
        tag(seg(t, 3.25, 3.9), seg(t, 3.65, 4.15));
        op(g, 1 - SOFT(seg(t, 8.3, 9)));
      }
    };
  };

  /* =================================================================================================
     5. COMMUNITY. The word, outlined; our volunteers rise through its letters, with a gold edge that shows
        the fill climbing. The line above rises from behind a clean cut. The outline stays as a ghost.
     ================================================================================================= */
  SCENES[5] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.tent, .18);
    var g = el('g', {}, svg);
    var Y = PV(560, 700), FS = PV(300, 196), TL = PV(1060, 670);
    var tp = el('clipPath', { id: 'word' }, svg._defs);
    var wordClip = el('text', { x: CX, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: TL, lengthAdjust: 'spacingAndGlyphs' }, tp); wordClip.textContent = 'COMMUNITY';
    var fillId = 'fl';
    var fcp = el('clipPath', { id: fillId }, svg._defs);
    var fillRect = el('rect', { x: 0, y: 0, width: W, height: H }, fcp);
    var photoG = el('g', { 'clip-path': 'url(#word)' }, g);
    var photoIn = el('g', { 'clip-path': 'url(#' + fillId + ')' }, photoG);
    var ph = el('image', { href: PH.crew, x: PV(40, 20), y: Y - FS * 0.95, width: PV(1120, 680), height: FS * 1.1, preserveAspectRatio: 'xMidYMid slice' }, photoIn);
    el('rect', { x: 0, y: Y - FS, width: W, height: FS * 1.2, fill: C.D, opacity: .12 }, photoIn);
    var gleam = el('rect', { x: -300, y: Y - FS, width: 160, height: FS * 1.2, fill: '#fff', opacity: 0, transform: 'skewX(-18)' }, photoIn);
    var ghost = el('text', { x: CX, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: TL, lengthAdjust: 'spacingAndGlyphs', fill: 'none', stroke: C.C, 'stroke-width': 2.2 }, g); ghost.textContent = 'COMMUNITY';
    var box = ghost.getBBox();
    var edge = el('g', {}, g);
    el('rect', { x: box.x - 20, y: -1.5, width: box.width + 40, height: 3, fill: C.G }, edge);
    el('rect', { x: box.x + box.width + 20, y: -9, width: 18, height: 18, fill: C.G }, edge);
    var top = rise(svg, g, function (q) { var t = el('text', { x: CX, y: box.y - PV(22, 40), 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 500, 'font-size': PV(64, 50), 'letter-spacing': 2, fill: C.C }, q); t.innerHTML = 'BUILDING PATHWAYS <tspan fill="' + C.G + '">IN OUR</tspan>'; }, 6);
    var foot = rise(svg, g, function (q) { var t = el('text', { x: CX, y: box.y + box.height + 64, 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': F(14), 'letter-spacing': 3.2, fill: C.G }, q); t.textContent = 'WELFARE AVENUE · YOUTH-POWERED SINCE 2020'; }, 4);
    var cut = el('rect', { x: CX, y: box.y - 6, width: 0, height: 2, fill: C.G }, g);
    return {
      dur: 9, hold: 4.4,
      draw: function (t) {
        amb(t);
        var gh = SOFT(seg(t, 0, 0.6)); op(ghost, gh);
        var f = IO(seg(t, 0.35, 1.75));
        var yTop = box.y + box.height + 10 - (box.height + 20) * f;
        fillRect.setAttribute('y', yTop.toFixed(1));
        setT(edge, 'translate(0,' + yTop.toFixed(1) + ')'); op(edge, f > 0 && f < 1 ? 1 : 1 - SOFT(seg(t, 1.75, 2.1)));
        /* the photo drifts slowly inside the letters through the hold */
        setT(ph, 'translate(' + (-40 * SOFT(seg(t, 0.35, 9))).toFixed(1) + ',0)');
        var cw = (box.width * 0.5) * OUT(seg(t, 0.9, 1.4)); cut.setAttribute('x', (CX - cw).toFixed(1)); cut.setAttribute('width', (cw * 2).toFixed(1)); op(cut, 1 - SOFT(seg(t, 1.9, 2.4)));
        top.set(OUT(seg(t, 1.15, 1.75)));
        foot.set(OUT(seg(t, 2.0, 2.5)));
        var gc = t > 2.6 ? ((t - 2.6) % 3.2) / 1.1 : -1;
        if (gc >= 0 && gc <= 1) { gleam.setAttribute('x', (-200 + 1500 * IO(gc)).toFixed(1)); op(gleam, 0.22 * Math.sin(Math.PI * gc)); } else op(gleam, 0);
        op(g, 1 - SOFT(seg(t, 8.3, 9)));
      }
    };
  };

  /* ---------- shared bits for scenes 6 to 11 ---------- */
  function txt(parent, x, y, s, o) {
    o = o || {};
    var t = el('text', { x: x, y: y, 'text-anchor': o.anchor || 'start', 'font-family': o.head ? HEAD : BODY, 'font-weight': o.w || (o.head ? 500 : 400), 'font-size': F(o.size || 16), 'letter-spacing': o.ls || 0, fill: o.fill || C.C }, parent);
    if (o.html) t.innerHTML = s; else t.textContent = s;
    return t;
  }
  function over(parent, x, y, s, fill, anchor) { return txt(parent, x, y, s, { size: 15, w: 700, ls: 3.2, fill: fill || C.G, anchor: anchor }); }
  /* several photos under one vignette, each with its own weight */
  function backdrops(svg, srcs) {
    var g = el('g', {}, svg), imgs = srcs.map(function (s) { return el('image', { href: s, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice', opacity: 0 }, g); });
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#vig)' }, g);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#vig2)' }, g);
    var blob = el('ellipse', { cx: 120, cy: 40, rx: 360, ry: 260, fill: 'url(#blobg)' }, svg);
    return function (t, ws) {
      imgs.forEach(function (im, i) { var p = seg(t, 0, 16); op(im, ws[i] || 0); setT(im, 'translate(' + (CX * (0.04 * p - 0.07)).toFixed(1) + ',' + (H / 2 * (0.04 * p - 0.07)).toFixed(1) + ') scale(' + (1.07 - 0.04 * p).toFixed(4) + ')'); });
      setT(blob, 'translate(' + (18 * Math.sin(t * 0.35)).toFixed(1) + ',' + (12 * Math.sin(t * 0.27 + 1)).toFixed(1) + ')');
    };
  }
  /* confetti made of our doodles: hearts, stars, flowers and dots; a pure function of time */
  var BITS = [
    ['M0 5C-6 1-7-4-4-5.5c2-.6 3.4.8 4 2.6.6-1.8 2-3.2 4-2.6 3 1.5 2 6.5-4 10.5z', 'P'],
    ['M0-7l2 4.6 5 .5-3.8 3.3 1.1 4.9L0 2.6l-4.3 2.7 1.1-4.9L-7-2.9l5-.5z', 'G'],
    ['M0-6a2.4 3.6 0 1 1 0 .01M5.7-1.9a2.4 3.6 72 1 1-.01.01M3.5 4.9a2.4 3.6 144 1 1 0 .01M-3.5 4.9a2.4 3.6 216 1 1 0 .01M-5.7-1.9a2.4 3.6 288 1 1 0 .01', 'C'],
    ['M-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'G']
  ];
  function confetti(parent, n, seed, cx, cy, spread) {
    var r = rng(seed), list = [];
    for (var i = 0; i < n; i++) {
      var b = BITS[i % BITS.length], a = -Math.PI / 2 + (r() - 0.5) * (spread || 2.6), v = 380 + r() * 520;
      var e = el('path', { d: b[0], fill: C[b[1]] }, parent);
      list.push({ e: e, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 1.4 + r() * 1.8, rot: r() * 360, vr: (r() - 0.5) * 720, d: r() * 0.12, sw: r() * 6 });
    }
    return function (t) {
      list.forEach(function (q) {
        var u = t - q.d; if (u <= 0 || u > 2.8) { op(q.e, 0); return; }
        var drag = (1 - Math.exp(-2.2 * u)) / 2.2, x = cx + q.vx * drag + Math.sin(u * 3 + q.sw) * 14 * u, y = cy + q.vy * drag + 260 * u * u;
        op(q.e, Math.min(1, u * 8) * (1 - seg(u, 1.9, 2.8)));
        setT(q.e, 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + (q.rot + q.vr * u).toFixed(1) + ') scale(' + q.s.toFixed(2) + ')');
      });
    };
  }
  /* a headline that rises in, and leaves by lifting and fading */
  function headBlock(svg, parent, x, y, lines) {
    var g = el('g', {}, parent), parts = [];
    lines.forEach(function (L) {
      parts.push(rise(svg, g, function (q) { var t = txt(q, x, L.y, L.s, L.o); if (L.o.html) t.innerHTML = L.s; }));
    });
    return function (pin, pout, stagger) {
      parts.forEach(function (p, i) { p.set(OUT(seg(pin, i * (stagger || 0.12), i * (stagger || 0.12) + 0.6))); });
      var o = SOFT(pout || 0); op(g, 1 - o); setT(g, 'translate(0,' + (-24 * o).toFixed(1) + ')');
    };
  }

  /* =================================================================================================
     6. THE CROSS STREETS. Our partners are the streets that cross Welfare Avenue. A gold light runs
        along the avenue; each partner's street draws itself as it arrives and its sign pops up. Then
        the camera pulls back to show the whole neighbourhood we work in.
     ================================================================================================= */
  SCENES[6] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.team, .3);
    var all = el('g', {}, svg), world = el('g', {}, all);
    var AY = PV(400, 560), GAP = 300, X0 = 560, LIGHT = PV(820, 480);
    var P = [['CHEZ DORIS', 'MONTREAL'], ['YOUTH WITHOUT SHELTER', 'TORONTO'], ['OLD BREWERY MISSION', 'MONTREAL'], ['JMCC', 'MONTREAL'],
      ['HORIZONS FOR YOUTH', 'TORONTO'], ['MISSION BON ACCUEIL', 'MONTREAL'], ['YMCA DU QUÉBEC', 'MONTREAL'], ['NOT FAR FROM THE TREE', 'TORONTO'],
      ['MONTREAL FLAG FOOTBALL', 'MONTREAL'], ['SCATTERED', 'MONTREAL'], ['DESTA', 'MONTREAL'], ['CONCORDIA UNIVERSITY', 'MONTREAL']];
    var XL = X0 + (P.length - 1) * GAP;
    var avenue = el('rect', { x: -400, y: AY - 22, width: XL + 900, height: 44, fill: C.C, opacity: .94 }, world);
    el('line', { x1: -400, y1: AY, x2: XL + 500, y2: AY, stroke: C.D, 'stroke-width': 3, 'stroke-dasharray': '22 18', opacity: .55 }, world);
    var trail = el('rect', { x: -400, y: AY - 3, width: 10, height: 6, rx: 3, fill: C.G }, world);
    var streets = [], signs = [], dots = [], rings = [];
    P.forEach(function (p, i) {
      var x = X0 + i * GAP, up = i % 2 === 0, y1 = up ? PV(200, 330) : PV(600, 790);
      var st = el('rect', { x: x - 13, y: up ? y1 : AY, width: 26, height: up ? AY - y1 : y1 - AY, fill: C.C, opacity: .82 }, world);
      st.style.transformBox = 'fill-box'; st.style.transformOrigin = up ? '50% 100%' : '50% 0%';
      streets.push(st);
      var s = el('g', {}, world);
      el('line', { x1: x, y1: y1, x2: x, y2: up ? y1 - 36 : y1 + 36, stroke: C.C, 'stroke-width': 5 }, s);
      var py = up ? y1 - 36 - 76 : y1 + 36, plate = el('rect', { y: py, height: 76, rx: 9, fill: C.D, stroke: C.C, 'stroke-width': 3 }, s);
      over(s, x, py + 26, p[1], C.G, 'middle').setAttribute('font-size', F(11));
      var nm = txt(s, x, py + 60, p[0], { head: true, size: 30, ls: .8, anchor: 'middle' });
      var w = Math.max(140, nm.getComputedTextLength() + 46); plate.setAttribute('x', x - w / 2); plate.setAttribute('width', w);
      s.style.transformBox = 'fill-box'; s.style.transformOrigin = up ? '50% 100%' : '50% 0%';
      signs.push(s);
      dots.push(el('circle', { cx: x, cy: AY, r: 9, fill: C.G }, world));
      rings.push(ring(world, x, AY));
    });
    var head = el('g', {}, all);
    el('circle', { r: 20, fill: C.G, filter: 'url(#glow)', opacity: .9 }, head); el('circle', { r: 9, fill: C.G }, head);
    var hud = el('g', {}, all);
    var HX0 = PV(110, 60), count = txt(hud, HX0, PV(790, 1230), '0', { head: true, size: 64, fill: C.G });
    var hudL = over(hud, 186, PV(782, 1222), 'PARTNERS AND COLLABORATORS', C.C);
    var fin = headBlock(svg, all, PV(110, 60), 0, [
      { y: PV(600, 960), s: 'WE GO FURTHER', o: { head: true, size: 64, ls: 1 } },
      { y: PV(662, 1022), s: 'TOGETHER', o: { head: true, size: 64, ls: 1, fill: C.G } }]);
    var finLine = txt(all, PV(112, 62), PV(698, 1066), 'Montreal and Toronto, on the same avenue.', { size: 17, fill: C.C });
    var CAM0 = PV(760, 400), CAM1 = -(XL - PV(880, 540)), TOTAL = 51;
    return {
      dur: 11.6, hold: 10.2,
      draw: function (t) {
        amb(t);
        var a = OUT(seg(t, 0.05, 0.9));
        setT(avenue, 'scale(' + a.toFixed(4) + ',1)'); avenue.style.transformBox = 'fill-box'; avenue.style.transformOrigin = '0 50%';
        var pan = IO(seg(t, 0.7, 7.7)), cam = lerp(CAM0, CAM1, pan);
        var z = IO(seg(t, 7.6, 9.1)), ks = PV(1060, 660) / (XL - X0 + 420), wc = (X0 + XL) / 2;
        var tx = lerp(cam, CX - wc * ks, z), ty = lerp(0, PV(300, 520) - AY * ks, z), k = lerp(1, ks, z);
        setT(world, 'translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + k.toFixed(4) + ')');
        var hx = LIGHT - cam; /* the light sits at screen x 820 while the camera follows it */
        trail.setAttribute('width', Math.max(0, hx + 400).toFixed(1));
        op(head, (1 - z) * SOFT(seg(t, 0.5, 0.9)));
        setT(head, 'translate(' + (tx + hx * k).toFixed(1) + ',' + (ty + AY * k).toFixed(1) + ')');
        var passed = 0;
        P.forEach(function (p, i) {
          var x = X0 + i * GAP, sx = x + cam, q = seg(sx, LIGHT + 240, LIGHT - 20);
          if (z > 0) q = 1;
          if (sx < LIGHT + 10 || z > 0) passed++;
          streets[i].style.transform = 'scaleY(' + OUT(seg(q, 0, 0.55)).toFixed(4) + ')';
          var sp = BACK(seg(q, 0.45, 1)); signs[i].style.transform = 'scale(' + Math.max(0.001, sp).toFixed(4) + ')'; op(signs[i], Math.min(1, sp * 2));
          dots[i].setAttribute('r', (9 * OUT(seg(q, 0, 0.3))).toFixed(2));
          var arrive = seg(sx, LIGHT + 20, LIGHT - 40); rings[i](z > 0 ? 0 : (arrive > 0 && arrive < 1 ? arrive : 0));
        });
        var n = Math.round(lerp(0, P.length, passed / P.length) * (1 - z) + TOTAL * z * OUT(seg(t, 7.8, 9.0)) + (z > 0 ? P.length * (1 - OUT(seg(t, 7.8, 9.0))) * 0 : 0));
        if (z > 0) n = Math.round(lerp(P.length, TOTAL, OUT(seg(t, 7.8, 9.1))));
        count.textContent = String(n); hudL.setAttribute('x', (HX0 + count.getComputedTextLength() + 16).toFixed(1));
        op(hud, SOFT(seg(t, 0.6, 1.2)));
        fin(seg(t, 8.9, 9.9), 0, 0.14); op(finLine, SOFT(seg(t, 9.5, 10.1)));
        op(all, 1 - SOFT(seg(t, 11.0, 11.6)));
      }
    };
  };

  /* =================================================================================================
     7. A YEAR OF FLAGSHIP EVENTS. A football is thrown in and lands (Flag Football, August). It shrinks
        to a light that runs a route across the city through four checkpoints (Rally Paper, September).
        The route ends where a gift box drops in and opens (Gift Basket Drive, December).
     ================================================================================================= */
  SCENES[7] = function (stage) {
    var svg = stageSvg(stage), amb = backdrops(svg, [PH.flag, PH.team, PH.gift]);
    var all = el('g', {}, svg), vis = el('g', {}, all);
    var BX = PV(820, 360), BY = PV(330, 430);
    /* A: the ball */
    var dotsTrail = [], i;
    for (i = 0; i < 22; i++) dotsTrail.push(el('circle', { r: 3.2, fill: C.C, opacity: 0 }, vis));
    var flags = el('g', {}, vis), fl1 = el('path', { fill: C.G }, flags), fl2 = el('path', { fill: C.P }, flags);
    el('line', { x1: BX - 130, y1: BY - 80, x2: BX - 130, y2: BY + 120, stroke: C.C, 'stroke-width': 5, 'stroke-linecap': 'round' }, flags);
    el('line', { x1: BX + 130, y1: BY - 80, x2: BX + 130, y2: BY + 120, stroke: C.C, 'stroke-width': 5, 'stroke-linecap': 'round' }, flags);
    var ball = el('g', {}, vis);
    el('path', { d: 'M-86 0C-52-56 52-56 86 0C52 56-52 56-86 0Z', fill: C.P, stroke: C.C, 'stroke-width': 6, 'stroke-linejoin': 'round' }, ball);
    el('path', { d: 'M-60-6C-30-26 30-26 60-6M-60 6', fill: 'none', stroke: C.C, 'stroke-width': 3, opacity: .4 }, ball);
    el('path', { d: 'M-28 0H28M-18-9V9M-6-9V9M6-9V9M18-9V9', stroke: C.C, 'stroke-width': 5, 'stroke-linecap': 'round' }, ball);
    var shadow = el('ellipse', { cx: BX, cy: BY + 92, rx: 80, ry: 12, fill: '#000', opacity: 0 }, vis);
    vis.insertBefore(shadow, ball);
    function flagPath(x, y, w, h, t, dir) {
      var s = 'M' + x + ' ' + y, n = 8;
      for (var k = 1; k <= n; k++) { var u = k / n; s += 'L' + (x + dir * w * u).toFixed(1) + ' ' + (y + Math.sin(t * 6 + u * 4) * 7 * u).toFixed(1); }
      for (k = n; k >= 0; k--) { var v = k / n; s += 'L' + (x + dir * w * v).toFixed(1) + ' ' + (y + h + Math.sin(t * 6 + v * 4 + .6) * 7 * v).toFixed(1); }
      return s + 'Z';
    }
    /* B: the route */
    var RD = PV('M720 520C760 400 860 520 900 400S800 240 950 226S1110 300 1090 160', 'M150 770C190 650 300 770 340 650S240 480 390 466S580 540 570 330');
    var ghost = el('path', { d: RD, fill: 'none', stroke: C.C, 'stroke-width': 4, 'stroke-dasharray': '3 14', 'stroke-linecap': 'round', opacity: 0 }, vis);
    var route = el('path', { d: RD, fill: 'none', stroke: C.C, 'stroke-width': 8, 'stroke-linecap': 'round' }, vis);
    var CPF = [0.2, 0.47, 0.74, 1], cps = [];
    CPF.forEach(function (f, k) {
      var gw = el('g', {}, vis), g = el('g', {}, gw); g._w = gw;
      el('line', { x1: 0, y1: 0, x2: 0, y2: -58, stroke: C.C, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M0-58h34l-8 13 8 13H0z', fill: [C.G, C.P, C.G, C.P][k] }, g);
      txt(g, 13, -40, String(k + 1), { head: true, w: 600, size: 20, anchor: 'middle', fill: C.C });
      el('circle', { r: 7, fill: C.G }, g);
      g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 100%';
      cps.push(g);
    });
    var rhead = el('g', {}, vis); el('circle', { r: 20, fill: C.G, filter: 'url(#glow)' }, rhead); el('circle', { r: 9, fill: C.G }, rhead);
    /* C: the gift */
    var gift = el('g', {}, vis);
    var gshadow = el('ellipse', { cx: 0, cy: 98, rx: 120, ry: 14, fill: '#000', opacity: .25 }, gift);
    el('rect', { x: -95, y: -30, width: 190, height: 128, rx: 10, fill: C.P }, gift);
    el('rect', { x: -14, y: -30, width: 28, height: 128, fill: C.C }, gift);
    var lid = el('g', {}, gift);
    el('rect', { x: -110, y: -72, width: 220, height: 44, rx: 10, fill: C.G }, lid);
    el('rect', { x: -14, y: -72, width: 28, height: 44, fill: C.C }, lid);
    var bow = el('path', { d: 'M0-72C-14-108-62-104-46-80-36-66-12-72 0-72C12-72 36-66 46-80 62-104 14-108 0-72', fill: 'none', stroke: C.C, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, lid);
    var floaters = [], fr = rng(7);
    for (i = 0; i < 9; i++) { var b = BITS[i % 3]; floaters.push({ e: el('path', { d: b[0], fill: C[b[1]] }, vis), x: (fr() - 0.5) * 160, d: i * 0.13, s: 2.6 + fr() * 1.6, sw: fr() * 6 }); }
    /* the text for each act */
    function act(ov, h, line) {
      if (PORTRAIT) {
        var lw = String(line).split(' '), l1 = '', l2 = '';
        lw.forEach(function (w) { if ((l1 + ' ' + w).trim().length <= 36 && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); });
        var rows = [{ y: 880, s: ov, o: { size: 15, w: 700, ls: 3.2, fill: C.G } }, { y: 966, s: h, o: { head: true, size: 80, ls: 1 } }, { y: 1016, s: l1, o: { size: 19 } }];
        if (l2) rows.push({ y: 1054, s: l2, o: { size: 19 } });
        return headBlock(svg, all, 60, 0, rows);
      }
      return headBlock(svg, all, 110, 0, [
        { y: 560, s: ov, o: { size: 15, w: 700, ls: 3.2, fill: C.G } },
        { y: 652, s: h, o: { head: true, size: 92, ls: 1 } },
        { y: 696, s: line, o: { size: 19 } }]);
    }
    var A = act('AUGUST · MONTREAL', 'FLAG FOOTBALL', '13 teams and 78 players, one day for the community.');
    var B = act('SEPTEMBER · ALL OF MONTREAL', 'RALLY PAPER', '36 hours, four squads, one city-wide challenge.');
    var Cc = act('DECEMBER · MONTREAL', 'GIFT BASKET DRIVE', 'Gifts filled, wrapped and hand-delivered across Montreal.');
    /* the finale: three badges on one line */
    var fin = el('g', {}, all), FY = PV(300, 430), fline = el('path', { d: 'M' + (CX - 240) + ' ' + FY + 'H' + (CX + 240), stroke: C.G, 'stroke-width': 4, 'stroke-dasharray': '2 14', 'stroke-linecap': 'round', fill: 'none' }, fin), badges = [];
    [['AUGUST', 'FLAG FOOTBALL'], ['SEPTEMBER', 'RALLY PAPER'], ['DECEMBER', 'GIFT BASKET DRIVE']].forEach(function (bd, k) {
      var g = el('g', { transform: 'translate(' + (CX - 240 + k * 240) + ',' + FY + ')' }, fin), inner = el('g', {}, g);
      el('circle', { r: 72, fill: C.D, stroke: C.C, 'stroke-width': 3 }, inner);
      if (k === 0) { el('path', { d: 'M-40 0C-24-27 24-27 40 0C24 27-24 27-40 0Z', fill: C.P, stroke: C.C, 'stroke-width': 4 }, inner); el('path', { d: 'M-14 0H14M-8-5V5M0-5V5M8-5V5', stroke: C.C, 'stroke-width': 3, 'stroke-linecap': 'round' }, inner); }
      if (k === 1) { el('line', { x1: -10, y1: 30, x2: -10, y2: -30, stroke: C.C, 'stroke-width': 4, 'stroke-linecap': 'round' }, inner); el('path', { d: 'M-10-30h36l-8 13 8 13h-36z', fill: C.G }, inner); }
      if (k === 2) { el('rect', { x: -30, y: -8, width: 60, height: 40, rx: 5, fill: C.P }, inner); el('rect', { x: -36, y: -22, width: 72, height: 16, rx: 5, fill: C.G }, inner); el('rect', { x: -5, y: -22, width: 10, height: 54, fill: C.C }, inner); }
      over(g, 0, 112, bd[0], C.G, 'middle').setAttribute('font-size', 12);
      txt(g, 0, 140, bd[1], { head: true, size: 26, anchor: 'middle', ls: .6 });
      inner.style.transformBox = 'fill-box'; inner.style.transformOrigin = 'center';
      badges.push({ g: g, inner: inner });
    });
    var F = PORTRAIT ? headBlock(svg, all, CX, 0, [
      { y: 720, s: 'OUR FLAGSHIP EVENTS', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: 820, s: 'WHERE FUN MEETS', o: { head: true, size: 84, ls: 1, anchor: 'middle' } },
      { y: 904, s: 'IMPACT', o: { head: true, size: 84, ls: 1, anchor: 'middle', fill: C.G } }]) : headBlock(svg, all, 600, 0, [
      { y: 552, s: 'OUR FLAGSHIP EVENTS', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: 640, s: 'WHERE FUN MEETS <tspan fill="' + C.G + '">IMPACT</tspan>', o: { head: true, size: 84, ls: 1, anchor: 'middle', html: true } }]);
    function bez2(p0, p1, p2, u) { var a = 1 - u; return [a * a * p0[0] + 2 * a * u * p1[0] + u * u * p2[0], a * a * p0[1] + 2 * a * u * p1[1] + u * u * p2[1]]; }
    var T0 = PV([-140, 780], [-140, 1100]), T1 = PV([300, -80], [100, 60]), T2 = [BX, BY];
    return {
      dur: 13.4, hold: 12.2,
      draw: function (t) {
        amb(t, [0.5 * (1 - seg(t, 3.3, 4.0)), 0.42 * seg(t, 3.3, 4.0) * (1 - seg(t, 6.7, 7.4)), 0.5 * seg(t, 6.7, 7.4) * (1 - seg(t, 10.0, 10.8) * 0.6)]);
        /* A */
        var fp = seg(t, 0.25, 1.45), fu = OUT(fp);
        var pos = bez2(T0, T1, T2, fu), rot = -260 * (1 - fu) - 18;
        var land = seg(t, 1.45, 1.9), squash = Math.sin(Math.PI * land) * (1 - land);
        var shrink = IO(seg(t, 3.3, 4.0));
        var bx = lerp(pos[0], PV(720, 150), shrink), by = lerp(pos[1], PV(520, 770), shrink), bs = lerp(1, 0.12, shrink);
        setT(ball, 'translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ') rotate(' + (rot * (1 - shrink)).toFixed(1) + ') scale(' + (bs * (1 + 0.14 * squash)).toFixed(3) + ',' + (bs * (1 - 0.14 * squash)).toFixed(3) + ')');
        op(ball, (fp > 0 ? 1 : 0) * (1 - seg(t, 3.85, 4.0)));
        op(shadow, 0.28 * seg(t, 1.0, 1.5) * (1 - shrink));
        dotsTrail.forEach(function (d, k) { var u = fu - k * 0.028; if (u <= 0 || fp >= 1 && t > 2.2) { op(d, 0); return; } var p = bez2(T0, T1, T2, u); d.setAttribute('cx', p[0].toFixed(1)); d.setAttribute('cy', p[1].toFixed(1)); op(d, (1 - k / 22) * 0.75 * (1 - seg(t, 1.6, 2.2))); });
        var fpop = OUT(seg(t, 1.55, 2.1)) * (1 - seg(t, 3.2, 3.5));
        fl1.setAttribute('d', flagPath(BX - 130, BY - 80, 80 * fpop, 52, t, 1)); fl2.setAttribute('d', flagPath(BX + 130, BY - 80, 80 * fpop, 52, t + 0.4, -1));
        op(flags, fpop);
        A(seg(t, 0.9, 1.9), seg(t, 3.1, 3.5));
        /* B */
        var rp = IO(seg(t, 3.95, 6.1));
        op(ghost, 0.35 * SOFT(seg(t, 3.7, 4.1)) * (1 - seg(t, 6.6, 7.0)));
        drawOn(route, rp); op(route, (rp > 0 ? 1 : 0) * (1 - seg(t, 6.6, 7.0)));
        var L = route._L, hp = route.getPointAtLength(L * rp);
        op(rhead, (rp > 0 && rp < 1 ? 1 : 0)); setT(rhead, 'translate(' + hp.x.toFixed(1) + ',' + hp.y.toFixed(1) + ')');
        cps.forEach(function (g, k) {
          var cp = route.getPointAtLength(L * CPF[k]), q = BACK(seg(rp, CPF[k] - 0.02, CPF[k] + 0.12)) * (1 - seg(t, 6.6, 7.0));
          setT(g._w, 'translate(' + cp.x.toFixed(1) + ',' + cp.y.toFixed(1) + ')'); g.style.transform = 'scale(' + Math.max(0.001, q).toFixed(3) + ')'; op(g, Math.min(1, q * 2));
        });
        B(seg(t, 4.1, 5.0), seg(t, 6.5, 6.9));
        /* C */
        var drop = seg(t, 6.95, 7.7), dy = -560 * (1 - BACK(drop));
        setT(gift, 'translate(' + BX + ',' + (BY + 10 + dy).toFixed(1) + ')'); op(gift, (drop > 0 ? 1 : 0) * (1 - seg(t, 10.0, 10.5)));
        op(gshadow, 0.25 * drop);
        drawOn(bow, SOFT(seg(t, 7.6, 8.3)));
        var open = BACK(seg(t, 8.4, 9.0));
        setT(lid, 'translate(' + (14 * open).toFixed(1) + ',' + (-58 * open).toFixed(1) + ') rotate(' + (-9 * open).toFixed(2) + ')');
        floaters.forEach(function (f) {
          var u = t - 8.55 - f.d; if (u <= 0 || u > 2.2) { op(f.e, 0); return; }
          op(f.e, Math.min(1, u * 5) * (1 - seg(u, 1.4, 2.2)));
          setT(f.e, 'translate(' + (BX + f.x * OUT(seg(u, 0, 1.6)) + Math.sin(u * 3 + f.sw) * 10).toFixed(1) + ',' + (BY - 40 - 200 * OUT(seg(u, 0, 2))).toFixed(1) + ') scale(' + f.s.toFixed(2) + ')');
        });
        Cc(seg(t, 7.3, 8.2), seg(t, 9.9, 10.3));
        /* finale */
        op(fin, SOFT(seg(t, 10.2, 10.6)));
        drawOn(fline, SOFT(seg(t, 10.3, 11.1)));
        badges.forEach(function (b, k) { var q = BACK(seg(t, 10.35 + k * 0.16, 10.95 + k * 0.16)); b.inner.style.transform = 'scale(' + Math.max(0.001, q).toFixed(3) + ')'; op(b.g, Math.min(1, q * 2)); });
        F(seg(t, 10.9, 11.8), 0, 0.15);
        op(all, 1 - SOFT(seg(t, 12.9, 13.4)));
      }
    };
  };

  /* =================================================================================================
     8. EVERY 100 MEALS. A hundred bowls fill one by one while the counter rolls up to the next hundred.
        At the hundred the bowls jump in a wave, the number lands in gold and our doodles burst out.
     ================================================================================================= */
  SCENES[8] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.food, .34);
    var all = el('g', {}, svg);
    var BASE = 13900, GX = PV(676, CX - 207), GY = PV(182, 560), CELL = 46, bowls = [], OX = PV(110, 188), OYS = PV(0, -120);
    var grid = el('g', {}, all);
    for (var r = 0; r < 10; r++) for (var c = 0; c < 10; c++) {
      var g = el('g', { transform: 'translate(' + (GX + c * CELL) + ',' + (GY + r * CELL) + ')' }, grid);
      var inner = el('g', {}, g);
      var ghostB = el('path', { d: 'M-15 -2h30c0 9-7 14-15 14S-15 7-15-2z', fill: 'none', stroke: C.C, 'stroke-width': 2, opacity: .28 }, inner);
      var full = el('path', { d: 'M-15 -2h30c0 9-7 14-15 14S-15 7-15-2z', fill: C.G }, inner);
      var steam = el('path', { d: 'M-4-6c-2-3 2-5 0-8M4-6c-2-3 2-5 0-8', fill: 'none', stroke: C.C, 'stroke-width': 2, 'stroke-linecap': 'round' }, inner);
      inner.style.transformBox = 'fill-box'; inner.style.transformOrigin = '50% 100%';
      bowls.push({ inner: inner, full: full, steam: steam, r: r, c: c, dist: Math.hypot(c - 4.5, r - 4.5) });
    }
    /* the odometer */
    var odo = el('g', { transform: 'translate(' + OX + ',' + OYS + ')' }, all), FS = 132, DW = 64, cols = [];
    var cp = el('clipPath', { id: 'odoclip' }, svg._defs); el('rect', { x: -10, y: 300, width: 400, height: FS * 1.02 }, cp);
    var odoIn = el('g', { 'clip-path': 'url(#odoclip)' }, odo);
    var xs = [0, DW, DW * 2 + 26, DW * 3 + 26, DW * 4 + 26];
    xs.forEach(function (x, k) {
      var col = el('g', {}, odoIn);
      for (var d = 0; d <= 10; d++) txt(col, x + DW / 2, 300 + FS * 0.86 + d * FS * 1.02, String(d % 10), { head: true, size: FS, anchor: 'middle', fill: C.C });
      cols.push(col);
    });
    var comma = txt(odo, DW * 2 + 12, 300 + FS * 0.86, ',', { head: true, size: FS, anchor: 'middle', fill: C.C });
    var label = over(all, OX + 2, 284 + OYS, 'MEALS SHARED SINCE 2020', C.G);
    var plusW = el('g', { transform: PV('translate(470,330) rotate(-6)', 'translate(' + (OX + 340) + ',' + (330 + OYS - 110) + ') rotate(-6)') }, all), plus = el('g', {}, plusW);
    el('rect', { x: 0, y: -30, width: 132, height: 52, rx: 26, fill: C.G }, plus);
    txt(plus, 66, 7, '+100', { head: true, w: 600, size: 34, anchor: 'middle', fill: C.D });
    plus.style.transformBox = 'fill-box'; plus.style.transformOrigin = 'center';
    var bars = el('g', {}, all), barEls = [0, 1, 2].map(function (k) { return el('rect', { x: OX + 2, y: 470 + OYS + k * 22, width: PV(300, 344), height: 12, rx: 1, fill: C.G }, bars); });
    var fin = headBlock(svg, all, PV(112, 60), 0, PORTRAIT ? [
      { y: 1084, s: 'A NEW MILESTONE', o: { head: true, size: 56, ls: 1 } },
      { y: 1126, s: 'Every one of them shared with someone', o: { size: 18 } },
      { y: 1160, s: 'in our community.', o: { size: 18 } },
      { y: 1216, s: 'NEXT STOP: 14,100', o: { size: 14, w: 700, ls: 3, fill: C.G } }] : [
      { y: 600, s: 'A NEW MILESTONE', o: { head: true, size: 56, ls: 1 } },
      { y: 640, s: 'Every one of them shared with someone in our community.', o: { size: 18 } },
      { y: 700, s: 'NEXT STOP: 14,100', o: { size: 14, w: 700, ls: 3, fill: C.G } }]);
    var conf = confetti(all, 70, 11, PV(260, CX), PV(380, 260), 3.4), conf2 = confetti(all, 50, 23, GX + 4.5 * CELL, GY + 4.5 * CELL, 6.2);
    var FILL0 = 0.9, FILL1 = 4.6, BURST = 4.7;
    return {
      dur: 9.6, hold: 8.2,
      draw: function (t) {
        amb(t);
        var fp = seg(t, FILL0, FILL1), v = BASE + 100 * (fp < 1 ? IO(fp) : 1), filled = Math.floor((v - BASE) + 1e-6);
        bowls.forEach(function (b, i) {
          var idx = b.r * 10 + b.c, on = idx < filled, local = seg(v - BASE - idx, 0, 1);
          var pop = on ? BACK(Math.min(1, local * 1 + (filled - idx > 3 ? 1 : 0))) : 0;
          op(b.full, on ? 1 : 0); op(b.steam, on ? 0.6 * (1 - seg(t, BURST + 1.2, BURST + 2)) : 0);
          b.full.style.transformBox = 'fill-box'; b.full.style.transformOrigin = '50% 100%'; b.full.style.transform = 'scale(' + Math.max(0.001, on ? Math.min(1.1, pop) : 0).toFixed(3) + ')';
          var wv = seg(t, BURST + b.dist * 0.05, BURST + 0.45 + b.dist * 0.05), jump = Math.sin(Math.PI * wv);
          setT(b.inner, 'translate(0,' + (-16 * jump).toFixed(1) + ') scale(' + (1 + 0.18 * jump).toFixed(3) + ')');
        });
        /* odometer: units roll freely, every other digit turns over only while the one below it carries */
        var vv = Math.min(v, BASE + 100);
        var digits = [Math.floor(vv / 10000) % 10, Math.floor(vv / 1000) % 10, Math.floor(vv / 100) % 10, Math.floor(vv / 10) % 10, vv % 10];
        var carry1 = Math.max(0, (vv % 10) - 9), carry2 = Math.max(0, (vv % 100) - 99), carry3 = Math.max(0, (vv % 1000) - 999), carry4 = Math.max(0, (vv % 10000) - 9999);
        var dv = [digits[0] + carry4, digits[1] + carry3, digits[2] + carry2, digits[3] + carry1, digits[4]];
        cols.forEach(function (col, k) { setT(col, 'translate(0,' + (-dv[k] * FS * 1.02).toFixed(2) + ')'); });
        var hit = seg(t, BURST - 0.05, BURST + 0.35), land = BACK(seg(t, BURST, BURST + 0.6));
        var fc = hit > 0.35 ? C.G : C.C; if (odo._fc !== fc) { odo._fc = fc; odo.querySelectorAll('text').forEach(function (e) { e.setAttribute('fill', fc); }); }
        setT(odo, 'translate(' + OX + ',' + OYS + ') translate(0,366) scale(' + (1 + 0.1 * Math.sin(Math.PI * seg(t, BURST, BURST + 0.6))).toFixed(3) + ') translate(0,-366)');
        op(label, SOFT(seg(t, 0.3, 0.8)));
        var pp = BACK(seg(t, BURST + 0.1, BURST + 0.6)); plus.style.transform = 'scale(' + Math.max(0.001, pp).toFixed(3) + ')'; op(plus, Math.min(1, pp * 2));
        barEls.forEach(function (b, k) { var q = OUT(seg(t, BURST + 0.2 + k * 0.08, BURST + 0.9 + k * 0.08)); b.setAttribute('width', (PV(300, 344) + PV(230, 0) * q).toFixed(1)); op(b, SOFT(seg(t, 0.4 + k * 0.08, 0.9 + k * 0.08))); });
        conf(t - BURST); conf2(t - BURST - 0.1);
        fin(seg(t, BURST + 0.5, BURST + 1.5), 0, 0.16);
        op(all, 1 - SOFT(seg(t, 9.1, 9.6)));
      }
    };
  };

  /* =================================================================================================
     9. FROM OUR OUTBOX. The envelope opens; each recent email rises out of it, gets its gold postmark,
        then files itself into the list on the right. The list is what was sent lately.
     ================================================================================================= */
  SCENES[9] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.tent, .26);
    var all = el('g', {}, svg);
    var MAIL = [
      ['DEC 14 · GIFT BASKET DRIVE', 'We’ve received your sign-up for the Holiday Gift Basket Drive', '68 people, in English and French'],
      ['NOV 14 · SUNDAY SERVINGS', 'You’re on the team: please confirm', '62 volunteers'],
      ['NOV 12 · SUNDAY SERVINGS', 'A reminder for your next serving', '77 volunteers'],
      ['OCT 2 · NEWSLETTER', 'One conversation changed everything', 'Our newsletter']];
    var EX = CX, EY = PV(640, 980);
    var cards = [], cp = el('clipPath', { id: 'envclip' }, svg._defs); el('rect', { x: 0, y: -400, width: W, height: EY - 40 + 400 }, cp);
    var back = el('rect', { x: EX - 170, y: EY - 40, width: 340, height: 170, rx: 12, fill: '#0b2e2a', stroke: C.C, 'stroke-width': 3 }, all);
    var flap = el('path', { d: 'M' + (EX - 170) + ' ' + (EY - 40) + 'L' + EX + ' ' + (EY + 60) + 'L' + (EX + 170) + ' ' + (EY - 40) + 'Z', fill: C.D, stroke: C.C, 'stroke-width': 3, 'stroke-linejoin': 'round' }, all);
    var layer = el('g', {}, all);
    MAIL.forEach(function (m, i) {
      var outer = el('g', {}, layer), clip = el('g', { 'clip-path': 'url(#envclip)' }, outer), g = el('g', {}, clip);
      var fo = el('foreignObject', { x: -260, y: -100, width: 520, height: 200 }, g);
      fo.innerHTML = '<div xmlns="http://www.w3.org/1999/xhtml" class="mail"><small>' + m[0] + '</small><b>' + m[1] + '</b><span>' + m[2] + '</span></div>';
      var stampW = el('g', { transform: 'translate(205,-52)' }, g), stamp = el('g', {}, stampW);
      el('circle', { r: 38, fill: 'none', stroke: C.G, 'stroke-width': 4, 'stroke-dasharray': '6 5' }, stamp);
      txt(stamp, 0, 8, 'SENT', { head: true, w: 600, size: 24, anchor: 'middle', fill: C.G, ls: 1.5 });
      stamp.style.transformBox = 'fill-box'; stamp.style.transformOrigin = 'center';
      cards.push({ outer: outer, clip: clip, g: g, stamp: stamp });
    });
    var front = el('path', { d: 'M' + (EX - 170) + ' ' + (EY + 130) + 'L' + EX + ' ' + (EY + 30) + 'L' + (EX + 170) + ' ' + (EY + 130) + 'Z', fill: C.D, stroke: C.C, 'stroke-width': 3, 'stroke-linejoin': 'round' }, all);
    var envG = [back, flap, front];
    var hd = over(all, PV(110, 60), PV(110, 340), 'FROM OUR OUTBOX', C.G);
    var fin = headBlock(svg, all, PV(110, 60), 0, [
      { y: PV(600, 1040), s: 'STAYING CLOSE,', o: { head: true, size: 64, ls: 1 } },
      { y: PV(664, 1104), s: 'ONE EMAIL AT A TIME', o: { head: true, size: 64, ls: 1, fill: C.G } },
      { y: PV(704, 1150), s: 'What the Hub sent to our community lately.', o: { size: 18 } }]);
    var S0 = 1.0, STEP = 2.15;
    return {
      dur: 12.6, hold: 11.4,
      draw: function (t) {
        amb(t);
        var flapOpen = OUT(seg(t, 0.4, 0.9));
        flap.style.transformBox = 'fill-box'; flap.style.transformOrigin = '50% 0%'; flap.style.transform = 'scaleY(' + (1 - 2 * flapOpen).toFixed(3) + ')';
        var envOut = seg(t, S0 + MAIL.length * STEP - 0.1, S0 + MAIL.length * STEP + 0.5);
        envG.forEach(function (e) { op(e, SOFT(seg(t, 0, 0.4)) * (1 - envOut)); });
        setT(back, 'translate(0,' + (60 * SOFT(envOut)).toFixed(1) + ')'); setT(front, 'translate(0,' + (60 * SOFT(envOut)).toFixed(1) + ')');
        cards.forEach(function (c, i) {
          var s = S0 + i * STEP, up = OUT(seg(t, s, s + 0.75)), st = BACK(seg(t, s + 0.75, s + 1.15)), fly = IO(seg(t, s + 1.35, s + 2.0));
          var y = lerp(EY + 160, PV(330, 570), up);
          var tx = lerp(EX, PV(985, i % 2 ? 540 : 180), fly), ty = lerp(y, PV(150 + i * 118, 130 + Math.floor(i / 2) * 104), fly), sc = lerp(1, 0.42, fly), rot = lerp(0, 0, fly) + 2.5 * Math.sin(Math.PI * fly);
          setT(c.outer, 'translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') rotate(' + rot.toFixed(2) + ') scale(' + sc.toFixed(3) + ')');
          if (fly > 0 || up >= 1) c.clip.removeAttribute('clip-path'); else c.clip.setAttribute('clip-path', 'url(#envclip)');
          if (!(fly > 0 || up >= 1)) { setT(c.outer, 'translate(0,0)'); setT(c.g, 'translate(' + EX + ',' + y.toFixed(1) + ')'); } else setT(c.g, '');
          c.stamp.style.transform = 'scale(' + (st > 0 ? (2.2 - 1.2 * st) : 0.001).toFixed(3) + ') rotate(' + (-14 * st).toFixed(1) + 'deg)'; op(c.stamp, Math.min(1, st * 1.6));
          op(c.outer, t > s ? 1 : 0);
        });
        op(hd, SOFT(seg(t, 0.2, 0.7)));
        fin(seg(t, S0 + MAIL.length * STEP + 0.2, S0 + MAIL.length * STEP + 1.2), 0, 0.14);
        op(all, 1 - SOFT(seg(t, 12.1, 12.6)));
      }
    };
  };

  /* =================================================================================================
     10. A SHOUT-OUT. Two spotlights find the centre; a star draws itself around the person's initial,
         their name rises, and the Hub's shout-out says why. A little confetti, then it holds.
     ================================================================================================= */
  SCENES[10] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.team, .22);
    var all = el('g', {}, svg);
    var d = el('defs', {}, svg);
    d.innerHTML = '<linearGradient id="beamG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFAF2" stop-opacity=".0"/><stop offset=".25" stop-color="#FFFAF2" stop-opacity=".16"/><stop offset="1" stop-color="#FFFAF2" stop-opacity=".02"/></linearGradient>';
    var CX = W / 2, CY = PV(300, 440);
    var beams = [-1, 1].map(function (s) { var p = el('path', { d: 'M0 0L-150 ' + PV(760, 1200) + 'L150 ' + PV(760, 1200) + 'Z', fill: 'url(#beamG)' }, all); return { p: p, s: s }; });
    var pool = el('ellipse', { cx: CX, cy: CY + 60, rx: 230, ry: 230, fill: C.C, opacity: 0, filter: 'url(#glow)' }, all);
    var star = el('path', { d: 'M24 5.5l5.2 12.4 13.3 1.1-10.1 8.7 3.1 13-11.5-7-11.5 7 3.1-13L5.5 19l13.3-1.1z', fill: 'none', stroke: C.G, 'stroke-width': 1.3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', filter: 'url(#cr)' }, all);
    setT(star, 'translate(' + (CX - 24 * 9.6) + ',' + (CY + 8 - 23.2 * 9.6) + ') scale(9.6)');
    var av = el('g', {}, all);
    el('circle', { cx: CX, cy: CY + 8, r: 60, fill: C.P }, av);
    txt(av, CX, CY + 36, 'T', { head: true, w: 600, size: 80, anchor: 'middle' });
    av.style.transformBox = 'fill-box'; av.style.transformOrigin = 'center';
    var ringC = el('circle', { cx: CX, cy: CY + 8, r: 69, fill: 'none', stroke: C.C, 'stroke-width': 3.5, transform: 'rotate(-90 ' + CX + ' ' + (CY + 8) + ')' }, all);
    var sparks = [[CX - 250, CY - 120, 'star', 1.1], [CX + 240, CY - 140, 'heart', 1.0], [CX + 280, CY + 80, 'star', 0.8], [CX - 280, CY + 60, 'flower', 0.9]].map(function (s) { return icon(all, ICN[s[2]], s[0] - 24 * s[3], s[1] - 24 * s[3], s[3]); });
    var fin = headBlock(svg, all, CX, 0, [
      { y: PV(572, 880), s: 'SHOUT-OUT FROM THE HUB', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: PV(668, 980), s: 'TERRY', o: { head: true, size: 104, ls: 2, anchor: 'middle' } },
      { y: PV(712, 1030), s: 'Operations, Montreal · for the hours given to Sunday Servings', o: { size: 19, anchor: 'middle' } }]);
    var conf = confetti(all, 56, 5, CX, CY - 20, 3.0);
    return {
      dur: 9.0, hold: 7.6,
      draw: function (t) {
        amb(t);
        beams.forEach(function (b) {
          var a = IO(seg(t, 0.1, 1.5)), sway = Math.sin(t * 0.9 + (b.s > 0 ? 1 : 0)) * 2 * seg(t, 1.5, 2.5);
          var ang = b.s * lerp(74, 57, a) + sway; setT(b.p, 'translate(' + (CX + b.s * PV(520, 330)) + ',-40) rotate(' + ang.toFixed(2) + ')'); op(b.p, SOFT(seg(t, 0, 0.6)));
        });
        op(pool, 0.08 * SOFT(seg(t, 1.2, 1.8)));
        drawOn(star, SOFT(seg(t, 1.0, 2.2)));
        var ap = BACK(seg(t, 1.5, 2.1)); av.style.transform = 'scale(' + Math.max(0.001, ap).toFixed(3) + ')'; op(av, Math.min(1, ap * 2));
        drawOn(ringC, OUT(seg(t, 1.9, 2.7)));
        sparks.forEach(function (s, k) { s.set(seg(t, 2.4 + k * 0.12, 3.2 + k * 0.12)); });
        fin(seg(t, 2.2, 3.2), 0, 0.14);
        conf(t - 2.5);
        op(all, 1 - SOFT(seg(t, 8.5, 9.0)));
      }
    };
  };

  /* =================================================================================================
     11. A TEAM ON THE MOVE. The project is a stretch of avenue with one mark per task. A gold line runs
         to where the team is now, filling every task done; the flags at a quarter and halfway go up.
     ================================================================================================= */
  SCENES[11] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, PH.team, .3);
    var all = el('g', {}, svg);
    var TOTAL = 96, DONE = 52, RX0 = PV(130, 60), RX1 = PV(1070, 660), RY = PV(470, 720);
    var top = el('g', {}, all);
    var chip = el('g', { transform: 'translate(' + PV(110, 60) + ',120)' }, top);
    el('rect', { x: 0, y: -24, width: 224, height: 44, rx: 22, fill: C.P }, chip);
    txt(chip, 112, 6, 'MARKETING TEAM', { size: 14, w: 700, ls: 2.6, anchor: 'middle' });
    var H1 = headBlock(svg, all, PV(110, 60), 0, [
      { y: 236, s: 'CONTENT', o: { head: true, size: 104, ls: 1.5 } },
      { y: 278, s: 'The project, task by task.', o: { size: 19 } }]);
    var pct = txt(all, PV(1090, 56), PV(250, 470), '0%', { head: true, size: 150, anchor: PV('end', 'start'), fill: C.G });
    el('rect', { x: RX0, y: RY - 5, width: RX1 - RX0, height: 10, rx: 5, fill: C.C, opacity: .16 }, all);
    var fill = el('rect', { x: RX0, y: RY - 5, width: 0, height: 10, rx: 5, fill: C.G }, all);
    var marks = [];
    for (var i = 0; i < TOTAL; i++) { var x = RX0 + (RX1 - RX0) * (i + 0.5) / TOTAL; marks.push(el('circle', { cx: x, cy: RY + 30, r: 3.4, fill: C.C, opacity: .25 }, all)); }
    var flags = [0.25, 0.5, 0.75, 1].map(function (f, k) {
      var x = RX0 + (RX1 - RX0) * f, g = el('g', {}, all);
      el('line', { x1: x, y1: RY - 6, x2: x, y2: RY - 96, stroke: C.C, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .8 }, g);
      var fl = el('path', { d: 'M' + x + ' ' + (RY - 96) + 'h44l-9 14 9 14h-44z', fill: k < 2 ? C.G : 'none', stroke: k < 2 ? 'none' : C.C, 'stroke-width': 2.5, 'stroke-dasharray': k < 2 ? '' : '4 4' }, g);
      var lb = txt(g, x, RY - 112, ['A QUARTER', 'HALFWAY', '75%', 'DONE'][k], { size: 12, w: 700, ls: 2.4, anchor: 'middle', fill: k < 2 ? C.G : C.C });
      if (k >= 2) op(lb, 0.5);
      return { g: g, fl: fl, x: x, f: f, lb: lb, ring: ring(all, x, RY) };
    });
    var head = el('g', {}, all); el('circle', { r: 20, fill: C.G, filter: 'url(#glow)' }, head); el('circle', { r: 9, fill: C.G }, head);
    var cnt = txt(all, PV(110, 60), PV(580, 850), '', { head: true, size: 44, ls: 1 });
    var left = txt(all, PV(110, 60), PV(612, 886), 'TASKS DONE OF ' + TOTAL, { size: 14, w: 700, ls: 3, fill: C.G });
    var fin = headBlock(svg, all, PV(110, 60), 0, [
      { y: PV(716, 1020), s: 'PAST HALFWAY. <tspan fill="' + C.G + '">KEEP GOING.</tspan>', o: { head: true, size: 60, ls: 1, html: true } }]);
    var conf = confetti(all, 34, 3, RX0 + (RX1 - RX0) * 0.5, RY - 40, 2.2);
    var R0 = 1.2, R1 = 5.2;
    return {
      dur: 9.2, hold: 7.8,
      draw: function (t) {
        amb(t);
        op(top, SOFT(seg(t, 0.1, 0.6))); H1(seg(t, 0.2, 1.1), 0);
        var p = IO(seg(t, R0, R1)) * DONE / TOTAL, x = RX0 + (RX1 - RX0) * p;
        fill.setAttribute('width', Math.max(0, x - RX0).toFixed(1));
        op(head, (p > 0 ? 1 : 0)); setT(head, 'translate(' + x.toFixed(1) + ',' + RY + ')');
        var n = Math.round(p * TOTAL);
        marks.forEach(function (m, i) { var on = i < n; m.setAttribute('fill', on ? C.G : C.C); op(m, on ? 1 : 0.25); m.setAttribute('r', on ? 4.2 : 3.4); });
        pct.textContent = Math.round(p * 100) + '%';
        cnt.textContent = n + ' / ' + TOTAL; op(cnt, SOFT(seg(t, R0 - 0.2, R0 + 0.2))); op(left, SOFT(seg(t, R0 - 0.2, R0 + 0.2)));
        flags.forEach(function (f, k) {
          var tFlag = R0 + (R1 - R0) * 0, reached = p >= f.f - 1e-6;
          var since = reached ? 1 : 0, q = 0;
          if (f.f <= DONE / TOTAL) { var tr = R0 + (R1 - R0) * invIO(f.f * TOTAL / DONE); q = BACK(seg(t, tr, tr + 0.5)); f.ring(seg(t, tr, tr + 0.8)); }
          var raise = f.f <= DONE / TOTAL ? q : 0;
          setT(f.fl, 'translate(0,' + (k < 2 ? (54 * (1 - Math.min(1, raise))).toFixed(1) : 0) + ')');
          op(f.fl, k < 2 ? Math.min(1, raise * 2) : 0.5 * SOFT(seg(t, 0.8, 1.4)));
          op(f.g, SOFT(seg(t, 0.6 + k * 0.08, 1.1 + k * 0.08)));
          if (k < 2) op(f.lb, Math.min(1, raise));
        });
        var halfT = R0 + (R1 - R0) * invIO(0.5 * TOTAL / DONE);
        conf(t - halfT);
        fin(seg(t, R1 + 0.2, R1 + 1.1), 0);
        op(all, 1 - SOFT(seg(t, 8.7, 9.2)));
      }
    };
  };

  /* =================================================================================================
     12. OUR LOOK, OVER THE YEARS. The old street-sign logos (2021, late 2021, 2022) swing in on their
         posts. The camera walks down the avenue to today's wordmark: the sign became the E, and each bar
         runs out as a path. Then the people who brought it to life, and how they got there.
     ================================================================================================= */
  SCENES[12] = function (stage) {
    var svg = stageSvg(stage), amb = backdrop(svg, null);
    var all = el('g', {}, svg), road = el('g', {}, all);
    var L = (typeof LOGOS !== 'undefined' && LOGOS) || {};
    var H1 = headBlock(svg, all, PV(110, 60), 0, [
      { y: PV(118, 150), s: 'OUR BRAND, THEN AND NOW', o: { size: 15, w: 700, ls: 3.2, fill: C.G } },
      { y: PV(186, 226), s: 'A STREET SIGN FROM DAY ONE', o: { head: true, size: PV(64, 58), ls: 1 } }]);
    /* the old signs, hanging from a wire */
    var CW = PV(236, 198), CH = PV(292, 250), CY = PV(470, 560), XS = PV([330, 600, 870], [133, 360, 587]);
    var wire = el('path', { d: 'M-60 ' + (CY - CH / 2 - 26) + 'Q' + CX + ' ' + (CY - CH / 2 + 4) + ' ' + (W + 60) + ' ' + (CY - CH / 2 - 26), fill: 'none', stroke: C.C, 'stroke-width': 2, opacity: .35 }, road);
    var OLD = [['l2021a', '2021'], ['l2021b', 'LATE 2021'], ['l2022', '2022 TO 2026']];
    var cards = OLD.map(function (o, i) {
      var x = XS[i], g = el('g', {}, road), sw = el('g', {}, g), top = CY - CH / 2;
      el('line', { x1: x, y1: top - 22, x2: x, y2: top, stroke: C.C, 'stroke-width': 3, opacity: .7 }, sw);
      el('circle', { cx: x, cy: top - 22, r: 5, fill: C.G }, sw);
      el('rect', { x: x - CW / 2, y: top, width: CW, height: CH, rx: 18, fill: C.C }, sw);
      var lg = L[o[0]], bw = CW - 44, bh = CH - 86, w = bw, h = bw * (lg ? lg.h / lg.w : 1.3);
      if (h > bh) { w = w * bh / h; h = bh; }
      if (lg) el('image', { href: lg.uri, x: x - w / 2, y: top + 16 + (bh - h) / 2, width: w, height: h }, sw);
      txt(sw, x, top + CH - 26, o[1], { head: true, size: 26, ls: 1.2, anchor: 'middle', fill: C.D });
      return { g: g, sw: sw, x: x, top: top };
    });
    var cap1 = txt(road, CX, PV(706, 760), 'Our first logos were all avenue signs.', { size: 19, anchor: 'middle' });
    /* today, further down the avenue */
    var OFF = W * 1.6, NX = OFF + CX, WS = PV(0.62, 0.78), WW = 664 * WS, WY = PV(118, 210);
    var nowG = el('g', {}, road);
    var nowOver = txt(nowG, NX, WY - 26, '2026 · OUR NEW LOOK', { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' });
    var wm = wordmark(nowG, NX - WW / 2, WY, WS, false);
    var bars = BAR.map(function (b) { return el('rect', { x: b[0], y: b[1], width: 0, height: b[3], fill: C.G }, wm); });
    var trails = BAR.map(function (b, k) { var y = WY + (b[1] + b[3] / 2) * WS; var x0 = NX + WW / 2 + 16; return el('path', { d: 'M' + x0 + ' ' + y + 'C' + (x0 + 60) + ' ' + y + ' ' + (x0 + 90) + ' ' + (y + (k - 1) * 40) + ' ' + (x0 + PV(170, 40)) + ' ' + (y + (k - 1) * 60), fill: 'none', stroke: C.G, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .8 }, nowG); });
    /* the people */
    var PY = PV(424, 600), PX = PV([NX - 170, NX + 170], [NX - 150, NX + 150]);
    var ppl = [['E', 'EDUARDO', 'Branding lead', C.P], ['A', 'ALEJANDRA', 'Designer', C.G]].map(function (p, i) {
      var g = el('g', {}, nowG), x = PX[i], av = el('g', {}, g);
      el('circle', { cx: x, cy: PY, r: PV(46, 52), fill: p[3] }, av);
      txt(av, x, PY + PV(18, 21), p[0], { head: true, w: 600, size: PV(54, 60), anchor: 'middle', fill: i ? C.D : C.C });
      av.style.transformBox = 'fill-box'; av.style.transformOrigin = 'center';
      txt(g, x, PY + PV(92, 104), p[1], { head: true, size: PV(40, 44), ls: 1.5, anchor: 'middle' });
      txt(g, x, PY + PV(120, 140), p[2], { size: 16, anchor: 'middle', fill: C.C });
      return { g: g, av: av };
    });
    var byline = txt(nowG, NX, PY - PV(84, 100), 'BROUGHT TO LIFE BY', { size: 14, w: 700, ls: 3, fill: C.G, anchor: 'middle' });
    /* how they got there */
    var TY = PV(652, 910), TX0 = NX - PV(330, 225), TX1 = NX + PV(330, 225);
    var tl = el('g', {}, nowG);
    el('line', { x1: TX0, y1: TY, x2: TX1, y2: TY, stroke: C.C, 'stroke-width': 3, opacity: .2, 'stroke-linecap': 'round' }, tl);
    var tfill = el('line', { x1: TX0, y1: TY, x2: TX0, y2: TY, stroke: C.G, 'stroke-width': 3, 'stroke-linecap': 'round' }, tl);
    var STEPS = [['FALL 2025', 'Listening to the', 'whole community'], ['SPRING 2026', 'Urbano and Habitat,', 'then one direction'], ['JULY 2026', 'Our new brand', 'goes live']];
    var steps = STEPS.map(function (s, i) {
      var x = lerp(TX0, TX1, i / 2), g = el('g', {}, tl);
      var dot = el('circle', { cx: x, cy: TY, r: 9, fill: C.G }, g); dot.style.transformBox = 'fill-box'; dot.style.transformOrigin = 'center';
      txt(g, x, TY - 22, s[0], { size: 13, w: 700, ls: 2.4, anchor: 'middle', fill: C.G });
      txt(g, x, TY + 34, s[1], { size: 15, anchor: 'middle' });
      txt(g, x, TY + PV(54, 62), s[2], { size: 15, anchor: 'middle' });
      return { g: g, dot: dot, x: x, ring: ring(tl, x, TY) };
    });
    var fin = headBlock(svg, all, CX, 0, [
      { y: PV(782, 1170), s: 'THANK YOU, <tspan fill="' + C.G + '">EDUARDO AND ALEJANDRA</tspan>', o: { head: true, size: PV(44, 46), ls: 1, anchor: 'middle', html: true } }]);
    var hearts = [[CX - PV(360, 250), PV(770, 1158), 'heart', .8], [CX + PV(360, 250), PV(770, 1158), 'heart', .8]].map(function (s) { return icon(all, ICN[s[2]], s[0] - 24 * s[3], s[1] - 40 * s[3], s[3]); });
    var conf = confetti(all, 22, 12, CX, PV(770, 1150), 1.6);
    var PAN0 = 4.3, PAN1 = 5.6;
    return {
      dur: 13.2, hold: 11.8,
      draw: function (t) {
        amb(t);
        H1(seg(t, 0.15, 1.0), seg(t, PAN0 - 0.2, PAN0 + 0.4));
        op(wire, 0.35 * SOFT(seg(t, 0.2, 0.8)) * (1 - SOFT(seg(t, PAN0, PAN0 + 0.6))));
        cards.forEach(function (c, i) {
          var a = 0.45 + i * 0.42, u = t - a, d = OUT(seg(t, a, a + 0.55));
          var rot = u > 0 ? 11 * Math.exp(-3.2 * u) * Math.cos(8.5 * u) : 0;
          setT(c.g, 'translate(0,' + (-70 * (1 - d)).toFixed(1) + ')'); op(c.g, SOFT(seg(t, a, a + 0.3)));
          setT(c.sw, 'rotate(' + rot.toFixed(2) + ' ' + c.x + ' ' + (c.top - 22) + ')');
        });
        op(cap1, SOFT(seg(t, 2.3, 2.9)) * (1 - SOFT(seg(t, PAN0 - 0.3, PAN0 + 0.2))));
        var pan = IO(seg(t, PAN0, PAN1)); cards.forEach(function (c) { op(c.g, (1 - SOFT(seg(t, PAN0 + 0.2, PAN1 - 0.3)))); });
        setT(road, 'translate(' + (-OFF * pan).toFixed(1) + ',0)');
        op(nowOver, SOFT(seg(t, PAN1 - 0.4, PAN1 + 0.2)));
        bars.forEach(function (b, k) { var p = OUT(seg(t, PAN1 - 0.2 + k * 0.12, PAN1 + 0.6 + k * 0.12)); b.setAttribute('width', (BAR[k][2] * p).toFixed(1)); b.setAttribute('fill', t > PAN1 + 1.6 ? C.C : C.G); });
        trails.forEach(function (p, k) { var a = PAN1 + 0.5 + k * 0.12; drawOn(p, SOFT(seg(t, a, a + 0.7))); op(p, 0.8 * (1 - SOFT(seg(t, a + 0.9, a + 1.5)))); });
        op(byline, SOFT(seg(t, 6.6, 7.1)));
        ppl.forEach(function (p, i) {
          var a = 6.8 + i * 0.25, q = BACK(seg(t, a, a + 0.55));
          p.av.style.transform = 'scale(' + Math.max(0.001, q).toFixed(3) + ')';
          op(p.g, SOFT(seg(t, a, a + 0.35)));
        });
        op(tl, SOFT(seg(t, 7.9, 8.3)));
        var tp = SOFT(seg(t, 8.1, 9.9)); tfill.setAttribute('x2', lerp(TX0, TX1, tp).toFixed(1));
        steps.forEach(function (s, i) {
          var at = 8.1 + i * 0.9, q = BACK(seg(t, at, at + 0.4));
          s.dot.style.transform = 'scale(' + Math.max(0.001, q).toFixed(3) + ')';
          op(s.g, SOFT(seg(t, at - 0.1, at + 0.3))); s.ring(seg(t, at, at + 0.8));
        });
        fin(seg(t, 10.2, 11.0), 0);
        hearts.forEach(function (h, k) { h.set(seg(t, 10.5 + k * 0.1, 11.3 + k * 0.1)); });
        conf(t - 10.4);
        op(all, 1 - SOFT(seg(t, 12.7, 13.2)));
      }
    };
  };
  function invIO(y) { var a = 0, b = 1; for (var i = 0; i < 30; i++) { var m = (a + b) / 2; if (IO(m) < y) a = m; else b = m; } return (a + b) / 2; }

  /* ---------- the player ---------- */
  var NAMES = { 1: 'The pathway', 2: 'Eight addresses', 3: 'Gathering', 4: 'Around the meal', 5: 'Community', 6: 'Our partners', 7: 'Flagship events', 8: 'Every 100 meals', 9: 'From our outbox', 10: 'A shout-out', 11: 'A team on the move', 12: 'Our look, over the years' };
  var CAP = {
    1: 'The three bars of the E pull back, then run out as roads, each drawn by a gold pulse, to three of our values. Each value answers when its road arrives; a second wave of light keeps the roads alive.',
    2: 'The E stretches into the avenue. Each of our eight charitable activities lives at an address: the house draws itself, the door opens, and the activity comes out of the door as the card from the 2025 onboarding deck. Every door we pass stays lit.',
    3: 'People arrive from every side and gather into a heart. It beats, then the same people re-form as Welfare Avenue. The E lands in gold. A light passes through the wordmark while the Hub loads.',
    4: 'Seen from above: the table draws itself, the meals are set down, people pull up a chair from both sides and a heart appears between them.',
    6: 'Our partners are the streets that cross Welfare Avenue. A gold light runs along the avenue; each partner\'s street draws itself as it arrives and its sign pops up. Then the camera pulls back on the whole neighbourhood, and the count lands on 51.',
    7: 'One object turns into the next: a football is thrown in and lands (Flag Football), shrinks to a light that runs a route through four checkpoints (Rally Paper), and the route ends where a gift box drops in and opens (Gift Basket Drive).',
    8: 'A hundred bowls fill one by one while the counter rolls to the next hundred. At the hundred the bowls jump in a wave, the number lands in gold and our doodles burst out. In the Hub it plays once each time the meal count passes a new hundred.',
    9: 'The envelope opens and each recent email rises out of it, gets its gold postmark and files itself into the list. In the Hub the list is read from what was actually sent.',
    10: 'Two spotlights find the centre, a star draws itself around the person\'s initial, and the Hub\'s shout-out says why. In the Hub it reads from the week\'s shout-outs and milestones.',
    11: 'The project is a stretch of avenue with one mark per task. A gold line runs to where the team is now, and the flags at a quarter and halfway go up. In the Hub it picks a team project that moved this week.',
    12: 'The old street-sign logos swing in on their posts. The camera walks down the avenue to today\'s wordmark, where each bar of the E runs out as a path. Then Eduardo and Alejandra, who brought it to life, and how they got there.',
    5: 'Our volunteers rise through the letters of COMMUNITY, with a gold edge that shows the fill climbing. The line above rises from behind a clean cut; a gleam passes while the Hub loads.'
  };
  var stage = document.getElementById('stage'), S = null, cur = 1, t0 = 0, cache = {};
  var render = /[?&]render/.test(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(n) {
    cur = n; stage.innerHTML = ''; S = SCENES[n](stage); t0 = performance.now();
    document.getElementById('cap').textContent = CAP[n];
    document.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.s === n)); });
    if (reduce || render) S.draw(reduce ? S.hold : 0);
  }
  window.seek = function (s) { if (S) S.draw(s % S.dur); };
  window.scene = function (n) { show(n); return SCENES[n] && S.dur; };
  function loop(now) { if (!render && !reduce && S) S.draw(((now - t0) / 1000) % S.dur); requestAnimationFrame(loop); }
  document.getElementById('bar').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.id === 're') show(cur); else show(+b.dataset.s); });
  var q = /[?&]s=(\d+)/.exec(location.search);
  (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('700 14px "Space Grotesk"'), document.fonts.load('400 14px "Space Grotesk"')]).catch(function () {}) : Promise.resolve())
    .then(function () { show(q ? +q[1] : 1); window.__ready = true; requestAnimationFrame(loop); });
})();
