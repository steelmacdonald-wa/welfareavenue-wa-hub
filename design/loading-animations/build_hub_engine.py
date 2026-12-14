import re, json
src = open('/home/claude/anim/app.js').read()
a = src.index('(function () {') + len('(function () {')
b = src.index('  /* ---------- the player ---------- */')
eng = src[a:b]

def rep(old, new, cnt=1):
    global eng
    n = eng.count(old)
    assert n == cnt, (old[:80], n)
    eng = eng.replace(old, new)

# ids and classes, prefixed so nothing clashes with the Hub page
for i in ['cr', 'glow', 'soft', 'blobg', 'vig2', 'vig', 'beamG', 'envclip', 'odoclip', 'word']:
    eng = eng.replace('id="%s"' % i, 'id="w387%s"' % i).replace("id: '%s'" % i, "id: 'w387%s'" % i).replace('url(#%s)' % i, 'url(#w387%s)' % i)
rep("var id = 'cl' + (svg._clip++);", "var id = 'w387cl' + (svg._clip++);")
rep("card.className = 'card';", "card.className = 'w387card';")
rep("cv.className = 'cv';", "cv.className = 'w387cv';")
rep("class: 'scn'", "class: 'w387scn'")
rep('class="mail"', 'class="w387mail"')
# photos tinted green in the browser (the same duotone as the preview), except the COMMUNITY letters' photo
rep("'<filter id=\"w387glow\"", "'<filter id=\"w387duo\" color-interpolation-filters=\"sRGB\"><feColorMatrix type=\"matrix\" values=\".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0\"/><feComponentTransfer><feFuncR type=\"table\" tableValues=\".024 .11 .69\"/><feFuncG type=\"table\" tableValues=\".133 .337 .839\"/><feFuncB type=\"table\" tableValues=\".118 .298 .769\"/></feComponentTransfer></filter>' +\n      '<filter id=\"w387glow\"")
rep("var img = src ? el('image', { href: src, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice' }, g) : null;",
    "var img = src ? el('image', { href: src, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice', filter: 'url(#w387duo)' }, g) : null;")
rep("var g = el('g', {}, svg), imgs = srcs.map(function (s) { return el('image', { href: s, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice', opacity: 0 }, g); });",
    "var g = el('g', {}, svg), imgs = srcs.map(function (s) { return el('image', { href: s, x: -60, y: -40, width: W + 120, height: H + 80, preserveAspectRatio: 'xMidYMid slice', opacity: 0, filter: 'url(#w387duo)' }, g); });")
# scene 2 a little quicker on a loading screen
rep("var A0 = 1.7, D = 3.0, TRAVEL = 1.05;", "var A0 = 1.7, D = 2.4, TRAVEL = 1.05;")

# ---- scene 6: partners from the Hub ----
rep("""    var P = [['CHEZ DORIS', 'MONTREAL'], ['YOUTH WITHOUT SHELTER', 'TORONTO'], ['OLD BREWERY MISSION', 'MONTREAL'], ['JMCC', 'MONTREAL'],
      ['HORIZONS FOR YOUTH', 'TORONTO'], ['MISSION BON ACCUEIL', 'MONTREAL'], ['YMCA DU QUÉBEC', 'MONTREAL'], ['NOT FAR FROM THE TREE', 'TORONTO'],
      ['MONTREAL FLAG FOOTBALL', 'MONTREAL'], ['SCATTERED', 'MONTREAL'], ['DESTA', 'MONTREAL'], ['CONCORDIA UNIVERSITY', 'MONTREAL']];""",
"""    var P = ((FEED.partners && FEED.partners.list) || []).filter(function (p) { return p && p.name && p.name.length <= 34; }).slice(0, 12).map(function (p) { return [String(p.name).toUpperCase(), String(p.city || '').toUpperCase()]; });
    if (P.length < 6) P = [['CHEZ DORIS', 'MONTREAL'], ['YOUTH WITHOUT SHELTER', 'TORONTO'], ['SCATTERED', 'MONTREAL'], ['NOT FAR FROM THE TREE', 'TORONTO'], ['YMCA DU QU\\u00c9BEC', 'MONTREAL'], ['MONTREAL FLAG FOOTBALL LEAGUE', 'MONTREAL']];""")
rep("var CAM0 = PV(760, 400), CAM1 = -(XL - PV(880, 540)), TOTAL = 51;", "var CAM0 = PV(760, 400), CAM1 = -(XL - PV(880, 540)), TOTAL = Math.max(P.length, +(FEED.partners && FEED.partners.count) || P.length);")
rep("'Montreal and Toronto, on the same avenue.'", "'Montreal and Toronto, on the same avenue.'")
# ---- scene 7: the latest flag football result ----
rep("var A = act('AUGUST · MONTREAL', 'FLAG FOOTBALL', '13 teams and 78 players, one day for the community.');",
"""var fm = /(\\d+) teams and (\\d+) players/.exec(FEED.flag_note || '');
    var A = act('AUGUST \\u00b7 MONTREAL', 'FLAG FOOTBALL', fm ? fm[1] + ' teams and ' + fm[2] + ' players, one day for the community.' : 'A day of games, for the community.');""")
# ---- scene 8: the one meals figure ----
rep("var BASE = 13900, GX = PV(676", "var MEALS = Math.max(100, Math.floor((+FEED.meals || 0) / 100) * 100), BASE = MEALS - 100, GX = PV(676")
rep("{ y: 700, s: 'NEXT STOP: 14,100', o:", "{ y: 700, s: 'NEXT STOP: ' + (MEALS + 100).toLocaleString('en-CA'), o:")
rep("{ y: 1216, s: 'NEXT STOP: 14,100', o:", "{ y: 1216, s: 'NEXT STOP: ' + (MEALS + 100).toLocaleString('en-CA'), o:")
# ---- scene 9: the emails the Hub sent ----
i0 = eng.index("    var MAIL = ["); i1 = eng.index("]];", i0) + 3
eng = eng[:i0] + """    var MAIL = (FEED.mails || []).slice(0, 4).map(function (m) {
      return [esc(String(m.date || '').toUpperCase() + ' \\u00b7 ' + (m.label || '')), esc(m.subject || ''), esc((m.people || 0) + ' ' + ((m.people === 1) ? 'person' : 'people') + (m.both ? ', in English and French' : ''))];
    });""" + eng[i1:]

rep("var S0 = 1.0, STEP = 2.15;\n    return {\n      dur: 12.6, hold: 11.4,",
    "var S0 = 1.0, STEP = 2.15, DUR9 = S0 + MAIL.length * STEP + 3.4;\n    return {\n      dur: DUR9, hold: DUR9 - 1.2,")
rep("op(all, 1 - SOFT(seg(t, 12.1, 12.6)));", "op(all, 1 - SOFT(seg(t, DUR9 - 0.5, DUR9)));")
# ---- scene 10: this week's shout-out ----
rep("""    txt(av, CX, CY + 36, 'T', { head: true, w: 600, size: 80, anchor: 'middle' });""",
"""    var SH = SHOUT || { person: 'Welfare Avenue', team: '', text: 'Thank you for everything you do on the avenue.', kind: 'auto' };
    var first = String(SH.person || '').split(/\\s+/)[0] || 'You';
    txt(av, CX, CY + 36, first.charAt(0).toUpperCase(), { head: true, w: 600, size: 80, anchor: 'middle' });""")
rep("""    var fin = headBlock(svg, all, CX, 0, [
      { y: PV(572, 880), s: 'SHOUT-OUT FROM THE HUB', o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: PV(668, 980), s: 'TERRY', o: { head: true, size: 104, ls: 2, anchor: 'middle' } },
      { y: PV(712, 1030), s: 'Operations, Montreal · for the hours given to Sunday Servings', o: { size: 19, anchor: 'middle' } }]);""",
"""    var lines = wrap(String(SH.text || ''), PV(70, 36), PV(2, 3)), team = TEAMS[SH.team] || '';
    var rows = [
      { y: PV(552, 860), s: (SH.kind === 'manual' ? 'A MILESTONE' : 'SHOUT-OUT FROM THE HUB') + (team ? ' \\u00b7 ' + team : ''), o: { size: 15, w: 700, ls: 3.2, fill: C.G, anchor: 'middle' } },
      { y: PV(648, 960), s: first.toUpperCase(), o: { head: true, size: 104, ls: 2, anchor: 'middle' } },
      { y: PV(694, 1012), s: lines[0] || '', o: { size: 19, anchor: 'middle' } }];
    if (lines[1]) rows.push({ y: PV(722, 1052), s: lines[1], o: { size: 19, anchor: 'middle' } });
    if (lines[2]) rows.push({ y: 1092, s: lines[2], o: { size: 19, anchor: 'middle' } });
    var fin = headBlock(svg, all, CX, 0, rows);""")
# ---- scene 11: a team project on the move ----
rep("""    var TOTAL = 96, DONE = 52, RX0 = PV(130, 60), RX1 = PV(1070, 660), RY = PV(470, 720);""",
"""    var PJ = FEED.project || { name: 'Content', team: 'marketing', done: 52, total: 96 };
    var TOTAL = Math.max(1, +PJ.total || 1), DONE = Math.min(TOTAL, Math.max(0, +PJ.done || 0)), RX0 = PV(130, 60), RX1 = PV(1070, 660), RY = PV(470, 720), RATIO = DONE / TOTAL;""")
rep("""    el('rect', { x: 0, y: -24, width: 224, height: 44, rx: 22, fill: C.P }, chip);
    txt(chip, 112, 6, 'MARKETING TEAM', { size: 14, w: 700, ls: 2.6, anchor: 'middle' });""",
"""    var chipR = el('rect', { x: 0, y: -24, width: 224, height: 44, rx: 22, fill: C.P }, chip);
    var chipT = txt(chip, 22, 6, (TEAMS[PJ.team] || String(PJ.team || '').toUpperCase()) + ' TEAM', { size: 14, w: 700, ls: 2.6 });
    chipR.setAttribute('width', (chipT.getComputedTextLength() + 44).toFixed(0));""")
rep("""      { y: 236, s: 'CONTENT', o: { head: true, size: 104, ls: 1.5 } },""",
    """      { y: 236, s: String(PJ.name || '').toUpperCase(), o: { head: true, size: Math.max(56, Math.min(104, Math.floor(PV(1500, 1000) / Math.max(8, String(PJ.name || '').length)))), ls: 1.5 } },""")
rep("""      var fl = el('path', { d: 'M' + x + ' ' + (RY - 96) + 'h44l-9 14 9 14h-44z', fill: k < 2 ? C.G : 'none', stroke: k < 2 ? 'none' : C.C, 'stroke-width': 2.5, 'stroke-dasharray': k < 2 ? '' : '4 4' }, g);
      var lb = txt(g, x, RY - 112, ['A QUARTER', 'HALFWAY', '75%', 'DONE'][k], { size: 12, w: 700, ls: 2.4, anchor: 'middle', fill: k < 2 ? C.G : C.C });
      if (k >= 2) op(lb, 0.5);""",
"""      var hit = f <= RATIO + 1e-9;
      var fl = el('path', { d: 'M' + x + ' ' + (RY - 96) + 'h44l-9 14 9 14h-44z', fill: hit ? C.G : 'none', stroke: hit ? 'none' : C.C, 'stroke-width': 2.5, 'stroke-dasharray': hit ? '' : '4 4' }, g);
      var lb = txt(g, x, RY - 112, ['A QUARTER', 'HALFWAY', '75%', 'DONE'][k], { size: 12, w: 700, ls: 2.4, anchor: 'middle', fill: hit ? C.G : C.C });
      if (!hit) op(lb, 0.5);""")
rep("""      { y: PV(716, 1020), s: 'PAST HALFWAY. <tspan fill="' + C.G + '">KEEP GOING.</tspan>', o: { head: true, size: 60, ls: 1, html: true } }]);
    var conf = confetti(all, 34, 3, RX0 + (RX1 - RX0) * 0.5, RY - 40, 2.2);""",
"""      { y: PV(716, 1020), s: (RATIO >= 0.75 ? 'THE HOME STRETCH.' : RATIO >= 0.5 ? 'PAST HALFWAY.' : RATIO >= 0.25 ? 'A QUARTER DONE.' : 'OFF TO A GOOD START.') + ' <tspan fill="' + C.G + '">KEEP GOING.</tspan>', o: { head: true, size: PV(60, 50), ls: 1, html: true } }]);
    var LASTF = RATIO >= 0.75 ? 0.75 : RATIO >= 0.5 ? 0.5 : RATIO >= 0.25 ? 0.25 : 0;
    var conf = confetti(all, 34, 3, RX0 + (RX1 - RX0) * (LASTF || 0.5), RY - 40, 2.2);""")
rep("""          if (k < 2) op(f.lb, Math.min(1, raise));""", """          if (f.f <= DONE / TOTAL) op(f.lb, Math.min(1, raise));""")
rep("""          setT(f.fl, 'translate(0,' + (k < 2 ? (54 * (1 - Math.min(1, raise))).toFixed(1) : 0) + ')');
          op(f.fl, k < 2 ? Math.min(1, raise * 2) : 0.5 * SOFT(seg(t, 0.8, 1.4)));""",
"""          var up = f.f <= DONE / TOTAL;
          setT(f.fl, 'translate(0,' + (up ? (54 * (1 - Math.min(1, raise))).toFixed(1) : 0) + ')');
          op(f.fl, up ? Math.min(1, raise * 2) : 0.5 * SOFT(seg(t, 0.8, 1.4)));""")
rep("""        var halfT = R0 + (R1 - R0) * invIO(0.5 * TOTAL / DONE);
        conf(t - halfT);""",
"""        if (LASTF) conf(t - (R0 + (R1 - R0) * invIO(Math.min(1, LASTF * TOTAL / Math.max(1, DONE)))));""")
# DONE can be 0
rep("var p = IO(seg(t, R0, R1)) * DONE / TOTAL,", "var p = IO(seg(t, R0, R1)) * RATIO,")

open('/home/claude/w387/engine.js', 'w').write(eng)
print(len(eng))
