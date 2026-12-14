import re
s = open('/home/claude/anim/app_landscape_backup.js').read()
def rep(a, b, cnt=1):
    global s
    n = s.count(a)
    assert n == cnt, (a[:90], n)
    s = s.replace(a, b)
def scene(n):
    a = s.index('  SCENES[%d] = function' % n)
    nxt = [s.find('  SCENES[%d] = function' % k) for k in range(n + 1, 12)]
    nxt = [x for x in nxt if x > a] + [s.index('  /* ---------- the player ---------- */')]
    b = min(nxt)
    return a, b
def srep(n, a_, b_, cnt=1):
    global s
    a, b = scene(n)
    seg_ = s[a:b]
    k = seg_.count(a_)
    assert k == cnt, ('scene', n, a_[:90], k)
    s = s[:a] + seg_.replace(a_, b_) + s[b:]

# ---------- global: portrait canvas for phones held upright ----------
rep("  var W = 1200, H = 820;",
"""  /* wave389: phones held upright get a portrait canvas (720 x 1280) with the same stories laid out for it */
  var PORTRAIT = typeof W387P !== 'undefined' ? !!W387P : (/[?&]p=1/.test(location.search) || window.innerWidth / Math.max(1, window.innerHeight) < 0.9);
  var W = PORTRAIT ? 720 : 1200, H = PORTRAIT ? 1280 : 820, CX = W / 2;
  function PV(l, p) { return PORTRAIT ? p : l; }
  function F(n) { return PORTRAIT && n <= 22 ? Math.round(n * 1.45) : n; }""")
rep("function txt(parent, x, y, s, o) {\n    o = o || {};\n    var t = el('text', { x: x, y: y, 'text-anchor': o.anchor || 'start', 'font-family': o.head ? HEAD : BODY, 'font-weight': o.w || (o.head ? 500 : 400), 'font-size': o.size || 16,",
    "function txt(parent, x, y, s, o) {\n    o = o || {};\n    var t = el('text', { x: x, y: y, 'text-anchor': o.anchor || 'start', 'font-family': o.head ? HEAD : BODY, 'font-weight': o.w || (o.head ? 500 : 400), 'font-size': F(o.size || 16),")
# backdrop image pan uses the canvas centre
rep("setT(img, 'translate(' + (600 * (1 - 1.07 + 0.04 * p)).toFixed(1) + ',' + (410 * (1 - 1.07 + 0.04 * p)).toFixed(1)",
    "setT(img, 'translate(' + (CX * (1 - 1.07 + 0.04 * p)).toFixed(1) + ',' + (H / 2 * (1 - 1.07 + 0.04 * p)).toFixed(1)")
rep("setT(im, 'translate(' + (600 * (0.04 * p - 0.07)).toFixed(1) + ',' + (410 * (0.04 * p - 0.07)).toFixed(1)",
    "setT(im, 'translate(' + (CX * (0.04 * p - 0.07)).toFixed(1) + ',' + (H / 2 * (0.04 * p - 0.07)).toFixed(1)")

# ---------- 1. the pathway ----------
srep(1, "var LX = 116, LY = 196, LS = 0.95;", "var LX = PV(116, 70), LY = PV(196, 150), LS = PV(0.95, 0.85);")
srep(1, "var DEST = [[1010, 196, 'heart', 'INCLUSION'], [1052, 436, 'flower', 'COLLABORATION'], [1010, 668, 'star', 'SELF-GROWTH']];",
     "var DEST = PORTRAIT ? [[575, 440, 'heart', 'INCLUSION'], [590, 690, 'flower', 'COLLABORATION'], [575, 940, 'star', 'SELF-GROWTH']] : [[1010, 196, 'heart', 'INCLUSION'], [1052, 436, 'flower', 'COLLABORATION'], [1010, 668, 'star', 'SELF-GROWTH']];")
srep(1, "'C' + (x0 + 250) + ' ' + y0 + ' ' + (ex - 250) + ' ' + ey", "'C' + (x0 + PV(250, 160)) + ' ' + y0 + ' ' + (ex - PV(250, 120)) + ' ' + ey")
srep(1, "'font-weight': 700, 'font-size': 16, 'letter-spacing': 3.4, fill: C.G }, all); t.textContent = d[3];", "'font-weight': 700, 'font-size': F(16), 'letter-spacing': 3.4, fill: C.G }, all); t.textContent = d[3];")
srep(1, "x: LX - 4, y: 640,", "x: LX - 4, y: PV(640, 1110),")
srep(1, "x: LX - 4, y: 700,", "x: LX - 4, y: PV(700, 1172),")
srep(1, "var rule = el('rect', { x: LX, y: 724,", "var rule = el('rect', { x: LX, y: PV(724, 1196),")

# ---------- 2. eight addresses ----------
srep(2, "var sx = rnd() * 3600, sy = 150 + rnd() * 230,", "var sx = rnd() * 3600, sy = PV(150, 300) + rnd() * 230,")
srep(2, "var GAP = 470, Y0 = 700;", "var GAP = 470, Y0 = PV(700, 1000);")
srep(2, "x: 600 - 80, y: Y0 + 14", "x: CX - 80, y: Y0 + 14")
srep(2, "var cx = 600 + k * GAP,", "var cx = CX + k * GAP,")
srep(2, "var over = el('text', { x: 60, y: 92, 'font-family': BODY, 'font-weight': 700, 'font-size': 13,", "var over = el('text', { x: 60, y: PV(92, 196), 'font-family': BODY, 'font-weight': 700, 'font-size': F(13),")
srep(2, "return el('circle', { cx: 66 + k * 22, cy: 116, r: 5,", "return el('circle', { cx: 66 + k * PV(22, 30), cy: PV(116, 232), r: PV(5, 7),")
srep(2, "var wmg = wordmark(hud, 940, 64, 0.32, true);", "var wmg = wordmark(hud, PV(940, 60), PV(64, 56), PV(0.32, 0.36), true);")
srep(2, "r.setAttribute('x', (600 - Math.min(half, 900)).toFixed(1));", "r.setAttribute('x', (CX - Math.min(half, 900)).toFixed(1));")
srep(2, "var pe = OUT(enter), sc = lerp(0.12, 1, BACK(enter));\n        var tx = lerp(600 - 200 * 0.12, 400, pe), ty = lerp(Y0 - 43 - 107 * 0.12, 168, pe);",
     "var CS = PV(1, 1.3), pe = OUT(enter), sc = lerp(0.12, CS, BACK(enter));\n        var tx = lerp(CX - 200 * 0.12, CX - 200 * CS, pe), ty = lerp(Y0 - 43 - 107 * 0.12, PV(168, 320), pe);")
srep(2, "d.setAttribute('r', j === k && on ? 6.5 : 5);", "d.setAttribute('r', (j === k && on ? 6.5 : 5) * PV(1, 1.4));")

# ---------- 3. gathering ----------
srep(3, "var tag = tagline(over, over, 600, 708, 42);", "var tag = tagline(over, over, CX, PV(708, 960), PV(42, 40));")
srep(3, "var WX = 268, WY = 250, WSC = 1.0;", "var WX = PV(268, 28), WY = PV(250, 520), WSC = 1.0, HX = CX, HY = PV(330, 560);")
srep(3, "var hp = new Path2D(), hx = 600, hy = 330, hs = 11.5;", "var hp = new Path2D(), hx = HX, hy = HY, hs = PV(11.5, 10.5);")
srep(3, "var sx = 600 + Math.cos(ang) * rad, sy = 410 + Math.sin(ang) * rad * 0.8;", "var sx = CX + Math.cos(ang) * rad, sy = PV(410, 640) + Math.sin(ang) * rad * PV(0.8, 1.2);")
srep(3, "x = 600 + (x - 600) * (1 + 0.06 * beat); y = 330 + (y - 330) * (1 + 0.06 * beat);", "x = HX + (x - HX) * (1 + 0.06 * beat); y = HY + (y - HY) * (1 + 0.06 * beat);")
srep(3, "ctx.arc(600, 330, 60 + 260 * OUT(rp)", "ctx.arc(HX, HY, 60 + 260 * OUT(rp)")
srep(3, "((x - 268) / 664 - shimmer)", "((x - WX) / 664 - shimmer)")

# ---------- 4. around the meal ----------
srep(4, "var TX = 250, TY = 300, TW = 700, TH = 170;", "var TX = PV(250, 30), TY = PV(300, 480), TW = PV(700, 660), TH = 170;")
srep(4, "var seats = [], XS = [340, 462, 738, 860], n = 4;", "var seats = [], XS = PORTRAIT ? [105, 220, 500, 615] : [340, 462, 738, 860], n = 4;")
srep(4, "var heart = icon(g, ICN.heart, 600 - 48, TY + TH / 2 - 48, 2);", "var heart = icon(g, ICN.heart, CX - 48, TY + TH / 2 - 48, 2);")
srep(4, "x: 600, y: 165, 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': 17,", "x: CX, y: PV(165, 300), 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': F(17),")
srep(4, "var tag = tagline(svg, g, 600, 690, 50);", "var tag = tagline(svg, g, CX, PV(690, 920), PV(50, 40));")
srep(4, "heart.g.setAttribute('transform', 'translate(' + (600 - 48 * hb)", "heart.g.setAttribute('transform', 'translate(' + (CX - 48 * hb)")

# ---------- 5. community ----------
srep(5, "var Y = 560, FS = 300;", "var Y = PV(560, 700), FS = PV(300, 196), TL = PV(1060, 670);")
srep(5, "var wordClip = el('text', { x: 600, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: 1060,",
     "var wordClip = el('text', { x: CX, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: TL,")
srep(5, "var ph = el('image', { href: PH.crew, x: 40, y: Y - FS * 0.95, width: 1120,", "var ph = el('image', { href: PH.crew, x: PV(40, 20), y: Y - FS * 0.95, width: PV(1120, 680),")
srep(5, "var ghost = el('text', { x: 600, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: 1060,",
     "var ghost = el('text', { x: CX, y: Y, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 600, 'font-size': FS, textLength: TL,")
srep(5, "var t = el('text', { x: 600, y: box.y - 22, 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 500, 'font-size': 64,", "var t = el('text', { x: CX, y: box.y - PV(22, 40), 'text-anchor': 'middle', 'font-family': HEAD, 'font-weight': 500, 'font-size': PV(64, 50),")
srep(5, "var t = el('text', { x: 600, y: box.y + box.height + 64, 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': 14,", "var t = el('text', { x: CX, y: box.y + box.height + 64, 'text-anchor': 'middle', 'font-family': BODY, 'font-weight': 700, 'font-size': F(14),")
srep(5, "var cut = el('rect', { x: 600, y: box.y - 6,", "var cut = el('rect', { x: CX, y: box.y - 6,")
srep(5, "cut.setAttribute('x', (600 - cw).toFixed(1));", "cut.setAttribute('x', (CX - cw).toFixed(1));")

open('/home/claude/anim/app.js', 'w').write(s)
print('ok 1-5')

# ---------- 6. partners ----------
srep(6, "var AY = 400, GAP = 300, X0 = 560;", "var AY = PV(400, 560), GAP = 300, X0 = 560, LIGHT = PV(820, 480);")
srep(6, "var x = X0 + i * GAP, up = i % 2 === 0, y1 = up ? 200 : 600;", "var x = X0 + i * GAP, up = i % 2 === 0, y1 = up ? PV(200, 330) : PV(600, 790);")
srep(6, "over(s, x, py + 26, p[1], C.G, 'middle').setAttribute('font-size', 11);", "over(s, x, py + 26, p[1], C.G, 'middle').setAttribute('font-size', F(11));")
srep(6, "var count = txt(hud, 110, 790, '0', { head: true, size: 64, fill: C.G });\n    var hudL = over(hud, 186, 782, 'PARTNERS AND COLLABORATORS', C.C);",
     "var HX0 = PV(110, 60), count = txt(hud, HX0, PV(790, 1230), '0', { head: true, size: 64, fill: C.G });\n    var hudL = over(hud, 186, PV(782, 1222), 'PARTNERS AND COLLABORATORS', C.C);")
srep(6, "var fin = headBlock(svg, all, 110, 0, [\n      { y: 600, s: 'WE GO FURTHER', o: { head: true, size: 64, ls: 1 } },\n      { y: 662, s: 'TOGETHER', o: { head: true, size: 64, ls: 1, fill: C.G } }]);\n    var finLine = txt(all, 112, 698,",
     "var fin = headBlock(svg, all, PV(110, 60), 0, [\n      { y: PV(600, 960), s: 'WE GO FURTHER', o: { head: true, size: 64, ls: 1 } },\n      { y: PV(662, 1022), s: 'TOGETHER', o: { head: true, size: 64, ls: 1, fill: C.G } }]);\n    var finLine = txt(all, PV(112, 62), PV(698, 1066),")
srep(6, "var CAM0 = 760, CAM1 = -(XL - 880), TOTAL = 51;", "var CAM0 = PV(760, 400), CAM1 = -(XL - PV(880, 540)), TOTAL = 51;")
srep(6, "ks = 1060 / (XL - X0 + 420), wc = (X0 + XL) / 2;", "ks = PV(1060, 660) / (XL - X0 + 420), wc = (X0 + XL) / 2;")
srep(6, "var tx = lerp(cam, 600 - wc * ks, z), ty = lerp(0, 300 - AY * ks, z),", "var tx = lerp(cam, CX - wc * ks, z), ty = lerp(0, PV(300, 520) - AY * ks, z),")
srep(6, "var hx = 820 - cam;", "var hx = LIGHT - cam;")
srep(6, "q = seg(sx, 1060, 800);", "q = seg(sx, LIGHT + 240, LIGHT - 20);")
srep(6, "if (sx < 830 || z > 0) passed++;", "if (sx < LIGHT + 10 || z > 0) passed++;")
srep(6, "var arrive = seg(sx, 840, 780);", "var arrive = seg(sx, LIGHT + 20, LIGHT - 40);")
srep(6, "hudL.setAttribute('x', (110 + count.getComputedTextLength() + 16).toFixed(1));", "hudL.setAttribute('x', (HX0 + count.getComputedTextLength() + 16).toFixed(1));")

# ---------- 7. flagship events ----------
srep(7, "var BX = 820, BY = 330;", "var BX = PV(820, 360), BY = PV(330, 430);")
srep(7, "el('line', { x1: 690, y1: 250, x2: 690, y2: 450,", "el('line', { x1: BX - 130, y1: BY - 80, x2: BX - 130, y2: BY + 120,")
srep(7, "el('line', { x1: 950, y1: 250, x2: 950, y2: 450,", "el('line', { x1: BX + 130, y1: BY - 80, x2: BX + 130, y2: BY + 120,")
srep(7, "var RD = 'M720 520C760 400 860 520 900 400S800 240 950 226S1110 300 1090 160';", "var RD = PV('M720 520C760 400 860 520 900 400S800 240 950 226S1110 300 1090 160', 'M150 770C190 650 300 770 340 650S240 480 390 466S580 540 570 330');")
srep(7, """      return headBlock(svg, all, 110, 0, [
        { y: 560, s: ov, o: { size: 15, w: 700, ls: 3.2, fill: C.G } },
        { y: 652, s: h, o: { head: true, size: 92, ls: 1 } },
        { y: 696, s: line, o: { size: 19 } }]);""",
"""      if (PORTRAIT) {
        var lw = String(line).split(' '), l1 = '', l2 = '';
        lw.forEach(function (w) { if ((l1 + ' ' + w).trim().length <= 36 && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); });
        var rows = [{ y: 880, s: ov, o: { size: 15, w: 700, ls: 3.2, fill: C.G } }, { y: 966, s: h, o: { head: true, size: 80, ls: 1 } }, { y: 1016, s: l1, o: { size: 19 } }];
        if (l2) rows.push({ y: 1054, s: l2, o: { size: 19 } });
        return headBlock(svg, all, 60, 0, rows);
      }
      return headBlock(svg, all, 110, 0, [
        { y: 560, s: ov, o: { size: 15, w: 700, ls: 3.2, fill: C.G } },
        { y: 652, s: h, o: { head: true, size: 92, ls: 1 } },
        { y: 696, s: line, o: { size: 19 } }]);""")
srep(7, "fline = el('path', { d: 'M360 300H840',", "FY = PV(300, 430), fline = el('path', { d: 'M' + (CX - 240) + ' ' + FY + 'H' + (CX + 240),")
srep(7, "var g = el('g', { transform: 'translate(' + (360 + k * 240) + ',300)' }, fin)", "var g = el('g', { transform: 'translate(' + (CX - 240 + k * 240) + ',' + FY + ')' }, fin)")
srep(7, """    var F = headBlock(svg, all, 600, 0, [
      { y: 552, s: 'OUR FLAGSHIP EVENTS', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: 640, s: 'WHERE FUN MEETS <tspan fill="' + C.G + '">IMPACT</tspan>', o: { head: true, size: 84, ls: 1, anchor: 'middle', html: true } }]);""",
"""    var F = PORTRAIT ? headBlock(svg, all, CX, 0, [
      { y: 720, s: 'OUR FLAGSHIP EVENTS', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: 820, s: 'WHERE FUN MEETS', o: { head: true, size: 84, ls: 1, anchor: 'middle' } },
      { y: 904, s: 'IMPACT', o: { head: true, size: 84, ls: 1, anchor: 'middle', fill: C.G } }]) : headBlock(svg, all, 600, 0, [
      { y: 552, s: 'OUR FLAGSHIP EVENTS', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: 640, s: 'WHERE FUN MEETS <tspan fill="' + C.G + '">IMPACT</tspan>', o: { head: true, size: 84, ls: 1, anchor: 'middle', html: true } }]);""")
srep(7, "var T0 = [-140, 780], T1 = [300, -80], T2 = [BX, BY];", "var T0 = PV([-140, 780], [-140, 1100]), T1 = PV([300, -80], [100, 60]), T2 = [BX, BY];")
srep(7, "var bx = lerp(pos[0], 720, shrink), by = lerp(pos[1], 520, shrink)", "var bx = lerp(pos[0], PV(720, 150), shrink), by = lerp(pos[1], PV(520, 770), shrink)")
srep(7, "fl1.setAttribute('d', flagPath(690, 250, 80 * fpop, 52, t, 1)); fl2.setAttribute('d', flagPath(950, 250, 80 * fpop, 52, t + 0.4, -1));",
     "fl1.setAttribute('d', flagPath(BX - 130, BY - 80, 80 * fpop, 52, t, 1)); fl2.setAttribute('d', flagPath(BX + 130, BY - 80, 80 * fpop, 52, t + 0.4, -1));")

# ---------- 8. every 100 meals ----------
srep(8, ", GX = 676, GY = 182, CELL = 46, bowls = [];", ", GX = PV(676, CX - 207), GY = PV(182, 560), CELL = 46, bowls = [], OX = PV(110, 188), OYS = PV(0, -120);")
srep(8, "var odo = el('g', { transform: 'translate(110,0)' }, all),", "var odo = el('g', { transform: 'translate(' + OX + ',' + OYS + ')' }, all),")
srep(8, "var label = over(all, 112, 284, 'MEALS SHARED SINCE 2020', C.G);", "var label = over(all, OX + 2, 284 + OYS, 'MEALS SHARED SINCE 2020', C.G);")
srep(8, "el('g', { transform: 'translate(470,330) rotate(-6)' }, all)", "el('g', { transform: PV('translate(470,330) rotate(-6)', 'translate(' + (OX + 340) + ',' + (330 + OYS - 110) + ') rotate(-6)') }, all)")
srep(8, "return el('rect', { x: 112, y: 470 + k * 22, width: 300,", "return el('rect', { x: OX + 2, y: 470 + OYS + k * 22, width: PV(300, 344),")
srep(8, """    var fin = headBlock(svg, all, 112, 0, [
      { y: 600, s: 'A NEW MILESTONE', o: { head: true, size: 56, ls: 1 } },
      { y: 640, s: 'Every one of them shared with someone in our community.', o: { size: 18 } },""",
"""    var fin = headBlock(svg, all, PV(112, 60), 0, PORTRAIT ? [
      { y: 1084, s: 'A NEW MILESTONE', o: { head: true, size: 56, ls: 1 } },
      { y: 1126, s: 'Every one of them shared with someone', o: { size: 18 } },
      { y: 1160, s: 'in our community.', o: { size: 18 } },
      { y: 1216, s: 'NEXT STOP: 14,100', o: { size: 14, w: 700, ls: 3, fill: C.G } }] : [
      { y: 600, s: 'A NEW MILESTONE', o: { head: true, size: 56, ls: 1 } },
      { y: 640, s: 'Every one of them shared with someone in our community.', o: { size: 18 } },""")
srep(8, "var conf = confetti(all, 70, 11, 260, 380, 3.4),", "var conf = confetti(all, 70, 11, PV(260, CX), PV(380, 260), 3.4),")
srep(8, "setT(odo, 'translate(110,0) translate(0,366) scale(", "setT(odo, 'translate(' + OX + ',' + OYS + ') translate(0,366) scale(")
srep(8, "b.setAttribute('width', (300 + 230 * q).toFixed(1));", "b.setAttribute('width', (PV(300, 344) + PV(230, 0) * q).toFixed(1));")

# ---------- 9. from our outbox ----------
srep(9, "var EX = 600, EY = 640;", "var EX = CX, EY = PV(640, 980);")
srep(9, "var hd = over(all, 110, 110, 'FROM OUR OUTBOX', C.G);", "var hd = over(all, PV(110, 60), PV(110, 340), 'FROM OUR OUTBOX', C.G);")
srep(9, """    var fin = headBlock(svg, all, 110, 0, [
      { y: 600, s: 'STAYING CLOSE,', o: { head: true, size: 64, ls: 1 } },
      { y: 664, s: 'ONE EMAIL AT A TIME', o: { head: true, size: 64, ls: 1, fill: C.G } },
      { y: 704, s: 'What the Hub sent to our community lately.', o: { size: 18 } }]);""",
"""    var fin = headBlock(svg, all, PV(110, 60), 0, [
      { y: PV(600, 1040), s: 'STAYING CLOSE,', o: { head: true, size: 64, ls: 1 } },
      { y: PV(664, 1104), s: 'ONE EMAIL AT A TIME', o: { head: true, size: 64, ls: 1, fill: C.G } },
      { y: PV(704, 1150), s: 'What the Hub sent to our community lately.', o: { size: 18 } }]);""")
srep(9, "var y = lerp(EY + 160, 330, up);", "var y = lerp(EY + 160, PV(330, 570), up);")
srep(9, "var tx = lerp(EX, 985, fly), ty = lerp(y, 150 + i * 118, fly),", "var tx = lerp(EX, PV(985, i % 2 ? 540 : 180), fly), ty = lerp(y, PV(150 + i * 118, 130 + Math.floor(i / 2) * 104), fly),")

# ---------- 10. a shout-out ----------
srep(10, "var CX = 600, CY = 300;", "var CX = W / 2, CY = PV(300, 440);")
srep(10, "d: 'M0 0L-150 760L150 760Z'", "d: 'M0 0L-150 ' + PV(760, 1200) + 'L150 ' + PV(760, 1200) + 'Z'")
srep(10, "setT(b.p, 'translate(' + (CX + b.s * 520) + ',-40)", "setT(b.p, 'translate(' + (CX + b.s * PV(520, 330)) + ',-40)")
srep(10, "{ y: 572, s: 'SHOUT-OUT FROM THE HUB'", "{ y: PV(572, 880), s: 'SHOUT-OUT FROM THE HUB'")
srep(10, "{ y: 668, s: 'TERRY'", "{ y: PV(668, 980), s: 'TERRY'")
srep(10, "{ y: 712, s: 'Operations, Montreal", "{ y: PV(712, 1030), s: 'Operations, Montreal")

# ---------- 11. a team on the move ----------
srep(11, "var TOTAL = 96, DONE = 52, RX0 = 130, RX1 = 1070, RY = 470;", "var TOTAL = 96, DONE = 52, RX0 = PV(130, 60), RX1 = PV(1070, 660), RY = PV(470, 720);")
srep(11, "var chip = el('g', { transform: 'translate(110,120)' }, top);", "var chip = el('g', { transform: 'translate(' + PV(110, 60) + ',120)' }, top);")
srep(11, "var H1 = headBlock(svg, all, 110, 0, [", "var H1 = headBlock(svg, all, PV(110, 60), 0, [")
srep(11, "var pct = txt(all, 1090, 250, '0%', { head: true, size: 150, anchor: 'end', fill: C.G });", "var pct = txt(all, PV(1090, 56), PV(250, 470), '0%', { head: true, size: 150, anchor: PV('end', 'start'), fill: C.G });")
srep(11, "var cnt = txt(all, 110, 580, '',", "var cnt = txt(all, PV(110, 60), PV(580, 850), '',")
srep(11, "var left = txt(all, 110, 612, 'TASKS DONE OF '", "var left = txt(all, PV(110, 60), PV(612, 886), 'TASKS DONE OF '")
srep(11, "var fin = headBlock(svg, all, 110, 0, [\n      { y: 716, s: 'PAST HALFWAY.", "var fin = headBlock(svg, all, PV(110, 60), 0, [\n      { y: PV(716, 1020), s: 'PAST HALFWAY.")
open('/home/claude/anim/app.js', 'w').write(s)
print('ok all')
