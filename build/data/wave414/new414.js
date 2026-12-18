  /* ---------- WA v414 (18/12/26): the Goals page redesigned ----------
     Steel (18/12/26): "the goals page honestly needs to be way better done ... it is a lot of information and a little bit
     difficult to set up ... I just want to be able to add any live number in the hub to any of these goals", then "think
     about the architecture between projects, goals, milestones, KPIs, and other pieces of the puzzle".
     How the pieces fit, and how the page now says it:
     - A goal is measured by live numbers (goal_measures, any row of the catalogue hub_live_numbers; wa414_numbers counts
       them), reached through milestones (what has to be true, by when; a quarter's board checkpoint is one of them), and
       moved by the work: the teams' projects (with their tasks) and the fundraising events. A milestone can follow a live
       number (measure_key, target_value), so the number ticks it; a project says which milestones it moves.
     - Goals opens on Overview: one row a goal (owners, the headline number, this year's milestones, what is due next) and
       Next up. This year and The plan are the two other views (#orggoals/year, #orggoals/plan); nothing was taken away.
     - A goal opens on its own page (#orggoals/goal/<id>, as before): its numbers, its milestones by quarter, the work, and
       the goal on paper. Owners and admins see Edit, which shows the add and remove controls and a set-up check.
     - Motion: transform, opacity and clip-path only; the two curves below; nothing over 300ms but the drawer and the rare
       moments (a milestone reached, the first count); a keyboard press opens menus at once; reduced motion keeps the fades. */
  var W414 = { edit: {}, tab: 'overview', paper: lsGet('w414paper') === '1', fresh: false, seg: null, segKb: false, pop: null, back: null, newNum: null, litProj: null, litMs: null };
  var EIO = 'cubic-bezier(.77,0,.175,1)', EDR = 'cubic-bezier(.32,.72,0,1)';
  (function () {
    if (document.getElementById('wa414css')) return;
    var MAP = { GREEN: GREEN, CREAM: CREAM, GROUND: GROUND, PURPLE: PURPLE, GOLD: GOLD, MUTED: MUTED, FLAG: FLAG, TEAL: TEAL, HEAD: HEAD, BODY: BODY, EIO: EIO, EDR: EDR, E: EASE };
    var c = document.createElement('style'); c.id = 'wa414css';
    c.textContent = W414CSS.replace(/\$(GREEN|CREAM|GROUND|PURPLE|GOLD|MUTED|FLAG|TEAL|HEAD|BODY|EIO|EDR|E)\b/g, function (m, k) { return MAP[k]; });
    document.head.appendChild(c);
  })();

  /* the numbers: the catalogue and every value; the older count if the new function is not there yet */
  function numbersCall() {
    return q(db.rpc('wa414_numbers')).then(function (r) {
      if (r && r.data && r.data.numbers) { var all = r.data.numbers; all._as_of = r.data.as_of; S.cat = r.data.catalog || []; return { data: all }; }
      return q(db.rpc('wa353_measures'));
    });
  }
  function catOf(k) { return (S.cat || []).filter(function (c) { return c.key === k; })[0] || null; }
  function periodText(p) { return { fy: 'Since Oct 1', now: 'Right now', '6m': 'Last 6 months', '90d': 'Last 90 days', '30d': 'Last 30 days', '4w': 'Last 4 weeks' }[p] || 'Live'; }
  function numState(m) {
    var c = catOf(m.key) || {}, x = mv(m.key) || {}, loaded = !!S.mv && !S.mvErr;
    var ok = loaded && x.tracked !== false && x.v != null, unit = m.unit != null ? m.unit : c.unit;
    var text = ok ? fmtN(x.v, unit) : !loaded ? (S.mvErr ? 'Not loaded' : '\u2013') : x.tracked === false ? 'Not tracked yet' : 'Nothing to count yet';
    return { m: m, x: x, ok: ok, unit: unit, text: text, p: ok && m.target_fy27 != null ? pctOf(x.v, m.target_fy27) : null, label: m.label || c.label || m.key,
      source: c.source || m.source || '', how: x.note || c.how || '', period: c.period || '', word: unit && unit !== '$' && unit !== '%' ? unit : '' };
  }
  function headOf(gid) { var list = measuresOf(gid); return list.filter(function (m) { return m.is_headline; })[0] || list[0] || null; }
  function nextTargets(g, k) {
    var fy = thisFy(), u = (measureByKey(k) || catOf(k) || {}).unit;
    var l = msOf(g.id).filter(function (m) { return m.measure_key === k && m.target_value != null && m.fy > fy && m.fy !== 'FY30' && m.fy !== 'FY31'; });
    return l.length ? 'Then ' + l.map(function (m) { return fmtN(m.target_value, u) + ' in ' + m.fy; }).join(', ') : '';
  }
  function measuresHtml(g) {   /* the numbers under the band: every live number but the headline, then when they were counted */
    var list = measuresOf(g.id), head = headOf(g.id), rest = list.filter(function (m) { return m !== head; }), can = canEdit(g), asOf = S.mv && S.mv._as_of, fy = thisFy();
    var stale = asOf && (Date.now() - new Date(asOf).getTime()) > 30 * 60000;
    return (rest.length ? '<div class="w353meas" data-w353meas="' + g.id + '" aria-label="More live numbers for goal ' + E(g.number) + '">' + rest.map(function (m) {
      var n = numState(m);
      return '<button type="button" class="w353m' + (n.ok ? '' : ' off') + (String(W414.newNum) === String(m.id) ? ' new' : '') + '" data-w414num="' + m.id + '" aria-label="' + E(n.label + ': ' + n.text + (n.ok && n.word ? ' ' + n.word : '') + '. Open for how it is counted') + '">' +
        '<span class="lab" data-w198skip>' + E(n.label) + '</span>' +
        '<span class="num"><b>' + E(n.text) + '</b>' + (n.ok && n.word ? '<small>' + E(n.word) + '</small>' : '') + (n.ok ? trendHtml(n.x, n.unit) : '') + '</span>' +
        (n.p != null ? '<span class="w353bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n.p + '" aria-label="' + E(n.label) + ' against the ' + E(fy) + ' target"><i style="--p:' + (n.p / 100) + '"></i></span>' +
          '<span class="tg">' + (n.p >= 100 ? E(fy) + ' target reached: <b>' + fmtN(m.target_fy27, n.unit) + '</b>' : '<b>' + n.p + '%</b> of ' + fmtN(m.target_fy27, n.unit) + ' for ' + E(fy)) + '</span>' : '') +
        '<span class="src"><i class="dot' + (n.ok ? ' on' : '') + '"></i>' + E(periodText(n.period)) + (n.source ? ' \u00b7 ' + E(n.source) : '') + '</span></button>';
    }).join('') + '</div>' : '') +
      '<div class="w414numft">' +
      (asOf ? '<p class="w353asof">Counted by the Hub ' + E(fmtWhen(asOf)) + (stale ? '. They may have moved since' : '') + '. <button type="button" class="w205link" data-w353refresh="1">Count again</button></p>'
            : (S.mvErr ? '<p class="w353asof">The live numbers did not load (' + E(clip(S.mvErr, 90)) + '). <button type="button" class="w205link" data-w353refresh="1">Try again</button></p>' : '<p class="w353asof"></p>')) +
      (can && head ? '<button type="button" class="w205btn sm" data-w414numadd="' + g.id + '">' + I('plus') + ' Add a live number</button>' : '') + '</div>';
  }
  function paintNums(gid) {
    var g = byId(S.goals, gid), el = document.querySelector('#w205 [data-w414nums="' + gid + '"]');
    if (g && el) { el.innerHTML = measuresHtml(g); w353After(); }
    paintChain(gid); paintSetup(gid);
  }
  function numDrawer(st) {
    var m = byId(S.measures, st.id), g = m ? byId(S.goals, m.goal_id) : null;
    if (!m || !g) return drawerShell('Live number', '', '<div class="w205empty"><b>That number is no longer on the goal</b>Close this and pick another.</div>');
    var n = numState(m), can = canEdit(g), fy = thisFy(), asOf = S.mv && S.mv._as_of, list = measuresOf(g.id), at = list.indexOf(m);
    var follow = msOf(g.id).filter(function (x) { return x.measure_key === m.key && x.target_value != null; });
    var body = '<div class="w414big"><b>' + E(n.text) + '</b>' + (n.ok && n.word ? '<small>' + E(n.word) + '</small>' : '') + (n.ok ? trendHtml(n.x, n.unit) : '') + '</div>' +
      (n.p != null ? '<div class="w353bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n.p + '"><i style="--p:' + (n.p / 100) + '"></i></div><p style="font-size:13px;color:' + MUTED + ';margin:6px 0 0">' + (n.p >= 100 ? E(fy) + ' target reached: ' : n.p + '% of ') + fmtN(m.target_fy27, n.unit) + (n.p >= 100 ? '' : ' for ' + E(fy)) + '</p>' : '') +
      '<ul class="w414facts"><li><span>Covers</span><b>' + E(periodText(n.period)) + '</b></li>' +
      (n.source ? '<li><span>Counted from</span><b>' + E(n.source) + '</b></li>' : '') +
      (n.how ? '<li><span>How</span><em style="font-style:normal">' + E(n.how) + '</em></li>' : '') +
      (asOf ? '<li><span>Counted</span><em style="font-style:normal">' + E(fmtWhen(asOf)) + '</em></li>' : '') +
      (follow.length ? '<li><span>Milestones</span><em style="font-style:normal" data-w198skip>' + follow.map(function (x) { return E(x.fy + ': ' + clip(x.body, 60)); }).join('<br>') + '</em></li>' : '') + '</ul>' +
      (can ? '<label class="w414f">Name on this goal<input type="text" maxlength="80" data-w414nlabel="' + m.id + '" value="' + E(m.label || '') + '" data-w198skip /></label>' +
        '<label class="w414f">' + E(fy) + ' target<input type="text" inputmode="decimal" data-w414ntarget="' + m.id + '" value="' + (m.target_fy27 == null ? '' : E(Number(m.target_fy27))) + '" placeholder="No target" />' +
        '<small>The bar on the tile fills toward it. Leave it empty for no target.</small></label>' +
        '<div class="w414acts">' + (m.is_headline ? '<span class="w205badge ok">' + I('star') + ' The headline number</span>' : '<button type="button" class="w205btn sm" data-w414nhead="' + m.id + '">' + I('star') + ' Make it the headline</button>') +
        '<button type="button" class="w205btn sm" data-w414nmove="' + m.id + ':-1"' + (at <= 0 ? ' disabled' : '') + '>Move earlier</button>' +
        '<button type="button" class="w205btn sm" data-w414nmove="' + m.id + ':1"' + (at >= list.length - 1 ? ' disabled' : '') + '>Move later</button></div>' : '');
    var foot = can ? '<div class="acts" style="margin:0"><button type="button" class="w205btn sm ghost" style="color:' + FLAG + '" data-w414nrm="' + m.id + '">Take it off this goal</button><span class="sp"></span><button type="button" class="w205btn pri sm" data-w205close="1">Done</button></div>'
      : '<small style="color:' + MUTED + '">The goal\u2019s owners choose its numbers and their targets.</small>';
    return drawerShell('<span data-w198skip>' + E(n.label) + '</span>', 'Goal ' + E(g.number) + ' \u00b7 a live number', body, foot);
  }
  function numAddDrawer(st) {
    var g = byId(S.goals, st.goal); if (!g) return drawerShell('Add a live number', '', '');
    var cat = S.cat || [], qv = lower(st.q || ''), on = {}; measuresOf(g.id).forEach(function (m) { on[m.key] = 1; });
    var body;
    if (!cat.length) body = '<div class="w205empty"><b>The list of numbers did not load</b>Reload the page and try again.</div>';
    else {
      var list = cat.filter(function (c) { return !qv || lower(c.label + ' ' + c.grp + ' ' + c.source + ' ' + c.how).indexOf(qv) >= 0; }), groups = [];
      list.forEach(function (c) { var gr = groups.filter(function (x) { return x.k === c.grp; })[0]; if (!gr) groups.push(gr = { k: c.grp, rows: [] }); gr.rows.push(c); });
      body = '<label class="w205search" style="max-width:none;margin:0 0 10px">' + I('search') + '<input type="search" data-w414nq value="' + E(st.q || '') + '" placeholder="Find a number: meals, donors, followers" aria-label="Find a number" data-w205autofocus /></label>' +
        (list.length ? groups.map(function (gr) {
          return '<div class="w205grp">' + E(gr.k) + '</div><div class="w414cat">' + gr.rows.map(function (c) {
            var x = mv(c.key) || {}, ok = x.tracked !== false && x.v != null;
            return '<button type="button" class="w414n' + (on[c.key] ? ' on' : '') + '" data-w414nadd="' + E(c.key) + '"' + (on[c.key] ? ' aria-disabled="true"' : '') + ' title="' + E(c.how) + '"><b>' + E(c.label) + '</b>' +
              '<small>' + E(periodText(c.period) + ' \u00b7 ' + c.source) + '</small>' +
              '<span class="v">' + E(ok ? fmtN(x.v, c.unit) : x.tracked === false ? 'Not tracked' : '\u2013') + '<em>' + (on[c.key] ? 'On this goal' : 'Add') + '</em></span></button>';
          }).join('') + '</div>';
        }).join('') : '<div class="w205empty"><b>No number matches</b>Try another word. If the Hub should count something new, ask in Something missing in the Hub.</div>');
    }
    return drawerShell('Add a live number', '<span data-w198skip>Goal ' + E(g.number) + ': ' + E(g.title) + '</span>', body, '<small style="color:' + MUTED + '">Every number here is counted by the Hub itself. Pick one and it shows on the goal right away.</small>');
  }
  function msNumDrawer(st) {
    var m = byId(S.milestones, st.ms), g = m ? byId(S.goals, m.goal_id) : null; if (!m || !g) return drawerShell('Follow a live number', '', '');
    var cat = (S.cat && S.cat.length) ? S.cat : measuresOf(g.id).map(function (x) { return { key: x.key, label: x.label, unit: x.unit, grp: 'On this goal' }; });
    var sel = st.key != null ? st.key : (m.measure_key || ''), groups = [];
    cat.forEach(function (c) { var gr = groups.filter(function (x) { return x.k === c.grp; })[0]; if (!gr) groups.push(gr = { k: c.grp, rows: [] }); gr.rows.push(c); });
    var c0 = sel ? (catOf(sel) || measureByKey(sel) || {}) : {}, x = sel ? (mv(sel) || {}) : {}, ok = x.tracked !== false && x.v != null;
    var body = '<p style="font-size:13.5px;line-height:1.5;margin:0 0 4px" data-w198skip>' + E(m.body || 'This milestone') + '</p>' +
      '<label class="w414f">The number it follows<select data-w414mskey><option value="">None: someone ticks it</option>' + groups.map(function (gr) {
        return '<optgroup label="' + E(gr.k) + '">' + gr.rows.map(function (c) { return '<option value="' + E(c.key) + '"' + (c.key === sel ? ' selected' : '') + '>' + E(c.label) + '</option>'; }).join('') + '</optgroup>';
      }).join('') + '</select>' + (sel ? '<small>' + (ok ? 'Today it stands at ' + fmtN(x.v, c0.unit) + (c0.unit && c0.unit !== '$' && c0.unit !== '%' ? ' ' + E(c0.unit) : '') + '.' : 'The Hub has nothing to count for it yet.') + '</small>' : '') + '</label>' +
      (sel ? '<label class="w414f">Reached at<input type="text" inputmode="decimal" data-w414mstarget value="' + (st.target != null ? E(st.target) : (m.target_value == null ? '' : E(Number(m.target_value)))) + '" placeholder="A number, like 3000" data-w205autofocus />' +
        '<small>When the number gets there, the milestone says so and one tap marks it done.</small></label>' : '');
    return drawerShell('Follow a live number', E(m.fy) + ' milestone \u00b7 goal ' + E(g.number), body,
      '<div class="acts" style="margin:0"><span class="sp"></span><button type="button" class="w205btn sm ghost" data-w205close="1">Cancel</button><button type="button" class="w205btn pri" data-w414mssave="' + m.id + '">Save</button></div>');
  }
  function numClean(v) { v = String(v == null ? '' : v).replace(/[$,\s%]/g, ''); return v; }
  function numAdd(gid, k, el) {
    if (el) { el.disabled = true; var em = el.querySelector('.v em'); if (em) em.textContent = 'Adding\u2026'; }
    rpc('strategy_measure_add', { p_goal: Number(gid), p_key: k }).then(function (row) {
      if (!row || !row.id) throw new Error('The Hub did not answer');
      var cur = byId(S.measures, row.id); if (cur) Object.assign(cur, row); else S.measures.push(row);
      W414.newNum = row.id; paintNums(gid); setTimeout(function () { W414.newNum = null; }, 700);
      if (S.drawer && S.drawer.kind === 'numadd') paintDrawer();
      toastS('On goal ' + goalNum(gid) + ' now. Open its tile to give it a target.');
    }).catch(function (x) { if (S.drawer && S.drawer.kind === 'numadd') paintDrawer(); toastS('Not added: ' + errText(x)); });
  }
  function numSet(id, patch, okText) {
    var m = byId(S.measures, id); if (!m) return Promise.resolve();
    return rpc('strategy_measure_set', { p_id: Number(id), p_patch: patch }).then(function (row) {
      if (!row || !row.id) throw new Error('The Hub did not answer');
      if (row.is_headline) S.measures.forEach(function (x) { if (String(x.goal_id) === String(row.goal_id)) x.is_headline = false; });
      Object.assign(m, row); paintNums(m.goal_id); if (S.drawer && S.drawer.kind === 'num') paintDrawer();
      if (okText) toastS(okText);
    }).catch(function (x) { if (S.drawer && S.drawer.kind === 'num') paintDrawer(); toastS('Not saved: ' + errText(x)); });
  }
  function numRemove(id) {
    var m = byId(S.measures, id); if (!m) return;
    rpc('strategy_measure_remove', { p_id: Number(id) }).then(function (res) {
      var i = S.measures.indexOf(m); if (i >= 0) S.measures.splice(i, 1);
      if (res && res.headline) { var h = byId(S.measures, res.headline); if (h) h.is_headline = true; }
      closeDrawer(); paintNums(m.goal_id);
      toastS('Taken off goal ' + goalNum(m.goal_id) + '. Add a live number brings it back.');
    }).catch(function (x) { toastS('Not taken off: ' + errText(x)); });
  }
  function numMove(id, dir) {
    var m = byId(S.measures, id); if (!m) return;
    var list = measuresOf(m.goal_id), i = list.indexOf(m), j = i + dir; if (j < 0 || j >= list.length) return;
    var ids = list.map(function (x) { return x.id; }); ids.splice(i, 1); ids.splice(j, 0, m.id);
    rpc('strategy_measure_order', { p_goal: Number(m.goal_id), p_ids: ids.map(Number) }).then(function () {
      ids.forEach(function (x, n) { var r = byId(S.measures, x); if (r) r.sort = n + 1; });
      paintNums(m.goal_id); if (S.drawer && S.drawer.kind === 'num') paintDrawer();
    }).catch(function (x) { toastS('Not moved: ' + errText(x)); });
  }

  /* one row for a milestone and for a quarter's board checkpoint: a circle to tick, the words, three dots for the rest */
  function ckBtn(e, row, can) {
    var done = row.status === 'done';
    return '<button type="button" class="w414ck" data-w414ck="' + e + ':' + row.id + '" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + (can ? (done ? 'Done. Press to reopen' : 'Mark done') : (ST_LABEL[row.status] || 'Not started')) + '"' + (can ? '' : ' disabled') +
      ' title="' + E(ST_LABEL[row.status] || 'Not started') + (can && !done ? '. Click to mark it done' : '') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="r" cx="12" cy="12" r="10"/><circle class="d" cx="12" cy="12" r="4"/><path class="c" d="m7.2 12.4 3.3 3.3 6.4-7"/></svg></button>';
  }
  function hidSel(e, row, cls, list) {
    var g = byId(S.goals, row.goal_id), can = canEdit(g), v = row.status || list[0];
    return '<select class="' + cls + ' w414hid s-' + stKey(v) + '" data-w205k="' + E(key(e, row.id, 'status')) + '" tabindex="-1" aria-hidden="true"' + (can ? '' : ' disabled') + '>' +
      list.map(function (s) { return '<option value="' + E(s) + '"' + (s === v ? ' selected' : '') + '>' + E(ST_LABEL[s] || s) + '</option>'; }).join('') + '</select>';
  }
  function msHtml(m, g) {
    var can = canEdit(g);
    return '<div class="w205ms' + (m.status === 'done' ? ' done' : '') + (String(W414.litMs) === String(m.id) ? ' w414lit' : '') + '" data-w205ms="' + m.id + '"><div class="row">' + hidSel('milestone', m, 'w205dot', MS_ST) + ckBtn('milestone', m, can) +
      ed('milestone', m, 'body', { label: m.fy + ' milestone', ph: 'Write the milestone' }) +
      (can ? '<button type="button" class="w414dots" data-w414msmenu="' + m.id + '" aria-haspopup="menu" aria-label="Milestone options">' + I('dots') + '</button>' +
             '<button type="button" class="w205rm w414eo" data-w205rm="milestone:' + m.id + '" aria-label="Remove this milestone">' + I('x') + '</button>' : '') + '</div>' +
      msLive(m) + (msReached(m) && m.status !== 'done' && can ? '<button type="button" class="w353reach" data-w353done="' + m.id + '">' + I('check') + ' The number is there: mark it done</button>' : '') +
      '<div class="w205msft">' + msFootHtml(m, g) + '</div></div>';
  }
  function cpHtml(c, g, Y) {
    var can = canEdit(g), late = isLate(c), kd = key('checkpoint', c.id, 'due_date');
    void Y;
    return '<div class="w207cp w205ms' + (late ? ' late' : '') + (c.status === 'done' ? ' done' : '') + '" data-w207cp="' + c.id + '"><div class="row">' + hidSel('checkpoint', c, 'w207st', CP_ST) + ckBtn('checkpoint', c, can) +
      ed('checkpoint', c, 'body', { label: 'Q' + c.quarter + ' checkpoint', ph: 'Write the checkpoint' }) +
      (can ? '<button type="button" class="w414dots" data-w414cpmenu="' + c.id + '" aria-haspopup="menu" aria-label="Checkpoint options">' + I('dots') + '</button>' : '') + '</div>' +
      '<div class="w414meta ft"><span class="w414tag" title="The owners report on it at the board meeting">Board checkpoint</span>' +
      (c.due_date ? '<span>Due ' + E(fmtDay(c.due_date).replace(/, \d{4}$/, '')) + '</span>' : '') +
      (c.status === 'on track' || c.status === 'at risk' ? '<span class="w414stt" style="color:' + (c.status === 'at risk' ? FLAG : '#1d6b5d') + '">' + E(ST_LABEL[c.status]) + '</span>' : '') +
      '<input type="date" class="w207due w414eo" data-w205k="' + E(kd) + '" value="' + E(String(c.due_date || '').slice(0, 10)) + '" aria-label="Q' + c.quarter + ' due date"' + (can ? '' : ' readonly tabindex="-1"') + ' />' +
      (late ? '<span class="w207late late">Overdue</span>' : '') + '</div>' +
      '<div class="w205msft" data-w207cpft="' + c.id + '">' + cpFootHtml(c) + '</div></div>';
  }
  function yearPanelHtml(g, fy) {
    var ms = msOf(g.id).filter(function (m) { return m.fy === fy; }), can = canEdit(g), now = thisFy();
    var head = '<div class="w353yh"><b>' + E(fy) + '</b><span>' + E(FY_LABEL[fy] || '') + '</span>' + (fy === 'FY31' ? '<em>Only if the FY29 gate is met</em>' : '') + '</div>';
    var add = function (qn) { return can ? '<button type="button" class="w205addms w414eo" data-w205addms="' + g.id + ':' + fy + (qn ? ':' + qn : '') + '">' + I('plus') + (qn ? ' Milestone in Q' + qn : ' Add a milestone') + '</button>' : ''; };
    if (fy !== now) {
      return head + '<div class="w353list">' + ms.map(function (m) { return msHtml(m, g); }).join('') + '</div>' +
        (ms.length ? '' : '<p class="w353none">' + (can ? 'No milestone yet. Press Edit to add one.' : 'No milestone for this year.') + '</p>') + add(null);
    }
    var Y = yearState(), t = targetOf(g.id, fy), cps = t ? cpsOfTarget(t.id) : [];
    var top = t ? '<div class="w207yb" data-w207yb="' + g.id + '"><div class="top"><div><div class="w205lab">' + E(fy) + ' target <span class="who" data-w205who="' + E(key('target', t.id, 'body')) + '" hidden></span></div>' + ed('target', t, 'body', { label: fy + ' target', ph: 'Write the target' }) + '</div>' +
      '<div><div class="w205lab">Who reports on it <span class="who" data-w205who="' + E(key('target', t.id, 'owners')) + '" hidden></span></div>' + ed('target', t, 'owners', { label: fy + ' owners', ph: 'Who reports on it' }) + '</div></div></div>' : '';
    var cols = [1, 2, 3, 4].map(function (qn) {
      var c = cps.filter(function (x) { return x.quarter === qn; })[0], list = ms.filter(function (m) { return Number(m.quarter) === qn; }), isNow = Y.fy === fy && Y.quarter === qn, past = Y.fy === fy && Y.quarter != null && qn < Y.quarter;
      var n = list.length + (c ? 1 : 0), d = list.filter(function (m) { return m.status === 'done'; }).length + (c && c.status === 'done' ? 1 : 0);
      return '<div class="w353q' + (isNow ? ' now' : '') + (past ? ' past' : '') + '" data-w353qcol="' + qn + '"><div class="qh"><b>Q' + qn + '</b><span>' + E(Q_SPAN[qn]) + '</span>' + (isNow ? '<em>Now</em>' : '') + (n ? '<span class="n">' + d + ' of ' + n + '</span>' : '') + '</div>' +
        (c ? cpHtml(c, g, Y) : '') + list.map(function (m) { return msHtml(m, g); }).join('') + (n ? '' : '<p class="w353none" style="margin:0 4px 8px">Nothing due.</p>') + add(qn) + '</div>';
    }).join('');
    var any = ms.filter(function (m) { return !m.quarter; });
    return head + top + '<div class="w353qs">' + cols + '</div>' +
      (any.length || can ? '<div class="w353any' + (any.length ? '' : ' w414eo') + '"><div class="w205lab">Any time in ' + E(fy) + '</div><div class="w353list">' + any.map(function (m) { return msHtml(m, g); }).join('') + '</div>' + add(null) + '</div>' : '');
  }
  function msQuarter(id, qn) {
    var m = byId(S.milestones, id); if (!m) return;
    rpc('strategy_milestone_meta', { p_id: Number(m.id), p_quarter: qn, p_measure_key: m.measure_key || null, p_target: m.target_value == null ? null : Number(m.target_value) }).then(function () {
      m.quarter = qn; W414.litMs = m.id; paintYears(m.goal_id); setTimeout(function () { W414.litMs = null; }, 1000);
      toastS(qn ? 'Moved to Q' + qn + '.' : 'Any time this year.');
    }).catch(function (x) { toastS('Not moved: ' + errText(x)); });
  }
  function setStatus(e, id, v) {
    var sel = fieldEl(key(e, id, 'status')); if (!sel || sel.disabled || sel.value === v) return;
    if (v === 'done') sel.setAttribute('data-w414was', sel.value);
    sel.value = v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true }));
    var b = sel.nextElementSibling; if (b && b.classList.contains('w414ck')) { b.setAttribute('aria-pressed', v === 'done' ? 'true' : 'false'); b.title = ST_LABEL[v] || v; }
  }

  /* a milestone or a checkpoint reached: the row settles, the Hub's hearts rise from it (WA v413), the year's ring fills */
  function celebrate(el) {
    try {
      if (!el) return;
      el.classList.remove('w353pop'); void el.offsetWidth; el.classList.add('w353pop');
      setTimeout(function () { el.classList.remove('w353pop'); }, 700);
      if (RM || hearts(el)) return;   /* the small burst below is only for a Hub without the hearts */
      var ck = el.querySelector('.w414ck'), r = (ck || el).getBoundingClientRect(), box = document.createElement('div'); box.className = 'w353burst'; box.setAttribute('aria-hidden', 'true');
      box.style.left = (r.left + (ck ? r.width / 2 : 20)) + 'px'; box.style.top = (r.top + Math.min(r.height, 44) / 2) + 'px';
      var cols = [GOLD, TEAL, GREEN, '#F0CF73', PURPLE];
      for (var i = 0; i < 14; i++) {
        var s = document.createElement('i'), a = (Math.PI * 2 * i) / 14 + Math.random() * 0.35, d = 22 + Math.random() * 30;
        s.style.setProperty('--x', (Math.cos(a) * d).toFixed(1) + 'px'); s.style.setProperty('--y', (Math.sin(a) * d - 6).toFixed(1) + 'px');
        s.style.background = cols[i % cols.length]; s.style.animationDelay = Math.round(Math.random() * 50) + 'ms';
        box.appendChild(s);
      }
      document.body.appendChild(box); setTimeout(function () { box.remove(); }, 1000);
    } catch (e) { /* cosmetic */ }
  }
  function hearts(el) { try { if (window.w409 && typeof window.w409.hearts === 'function') { window.w409.hearts(true, el); return true; } } catch (e) { /* only a flourish */ } return false; }   /* WA v413: the Hub's own flourish, from the row */
  function msDone(m) {
    var g = byId(S.goals, m.goal_id); if (!g) return;
    var list = msOf(g.id).filter(function (x) { return x.fy === m.fy; }), done = list.filter(function (x) { return x.status === 'done'; }).length;
    celebrate(document.querySelector('#w205 [data-w205ms="' + m.id + '"]'));
    paintRings(g.id); paintChain(g.id);
    toastS(done === list.length ? 'Every ' + m.fy + ' milestone on goal ' + g.number + ' is done. That is the year.' : 'Milestone reached. ' + m.fy + ' on goal ' + g.number + ': ' + done + ' of ' + list.length + ' done.');
  }
  function cpDone(c) {
    var g = byId(S.goals, c.goal_id); if (!g) return;
    celebrate(document.querySelector('#w205 [data-w207cp="' + c.id + '"]'));
    toastS('Q' + c.quarter + ' checkpoint done on goal ' + g.number + '.');
  }

  /* ---------- the Overview ---------- */
  function qEnd(fy, qn) { var y = 2000 + Number(String(fy).slice(2)); return qn === 1 ? (y - 1) + '-12-31' : qn === 2 ? y + '-03-31' : qn === 3 ? y + '-06-30' : y + '-09-30'; }
  function scopeHtml() {
    var Y = yearState(), left = Y.quarter != null ? daysTo(qEnd(Y.fy, Y.quarter)) : null;
    return '<p class="w414scope"><b>' + E(Y.fy) + '</b>' + (Y.quarter != null ? '<i></i><span>Q' + Y.quarter + ', ' + E(Q_SPAN[Y.quarter]) + '</span><i></i><span>' + (left === 0 ? 'The quarter ends today' : plural(left, 'day') + ' left in the quarter') + '</span>' : '') +
      (approved() ? '' : '<span class="w414draft" title="' + E(approvalLabel()) + '">Draft</span>') + '</p>';
  }
  function topHtml(title) {
    return '<header class="w414top"><div><div class="crumb">' + (boardMode() ? 'Board' : 'Strategy') + '</div><h1>' + E(title) + '</h1>' + scopeHtml() + '</div><span class="sp" style="flex:1"></span><div class="w205pres" data-w205pres></div></header>';
  }
  var TABS = [['overview', 'Overview', '#orggoals'], ['year', 'This year', '#orggoals/year'], ['plan', 'The plan', '#orggoals/plan']];
  function segHtml() {
    return '<div class="w414seg still" role="tablist" aria-label="Views of the goals" data-w414seg>' + TABS.map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (W414.tab === t[0] ? 'true' : 'false') + '" data-w414tab="' + t[0] + '" data-w205go="' + t[2] + '">' + t[1] + '</button>';
    }).join('') + '<div class="on" aria-hidden="true">' + TABS.map(function (t) { return '<span>' + t[1] + '</span>'; }).join('') + '</div></div>';
  }
  function segMove() {
    var seg = document.querySelector('#w205 [data-w414seg]'); if (!seg) { return; }
    var b = seg.querySelector('button[aria-selected="true"]'), on = seg.querySelector('.on'); if (!b || !on) return;
    var w = seg.clientWidth - 6, l = b.offsetLeft - 3, r = w - l - b.offsetWidth;
    var to = 'inset(0 ' + Math.max(0, Math.round(r)) + 'px 0 ' + Math.max(0, Math.round(l)) + 'px round 999px)';
    if (W414.seg && W414.seg !== to && !RM && !W414.segKb) { on.style.clipPath = W414.seg; void on.offsetWidth; seg.classList.remove('still'); }
    on.style.clipPath = to; W414.seg = to; W414.segKb = false;
  }
  function thisFyMs(g) { var fy = thisFy(); return msOf(g.id).filter(function (m) { return m.fy === fy; }); }
  function nextOf(g) {
    var fy = thisFy(), today = todayStr(), list = [];
    cpsOfGoal(g.id).forEach(function (c) { if (cpFy(c) === fy && c.status !== 'done' && c.due_date) list.push({ due: String(c.due_date).slice(0, 10), body: c.body }); });
    thisFyMs(g).forEach(function (m) { if (m.status !== 'done' && m.quarter) list.push({ due: qEnd(fy, Number(m.quarter)), body: m.body }); });
    list.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    var ahead = list.filter(function (x) { return x.due >= today; });
    return ahead[0] || list[0] || null;
  }
  function ringHtml(done, total) {
    return '<svg class="w414ring' + (total && done === total ? ' full' : '') + '" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" style="--o:' + (97.4 * (1 - (total ? done / total : 0))).toFixed(1) + '"/></svg>';
  }
  function rowHtml(g, i) {
    var m = headOf(g.id), n = m ? numState(m) : null, fy = thisFy();
    var ms = thisFyMs(g), done = ms.filter(function (x) { return x.status === 'done'; }).length;
    var nx = nextOf(g), late = cpsOfGoal(g.id).filter(isLate).length;
    var own = ownersOf(g.id).map(function (o) { return memberById(o.member_id); }).filter(Boolean);
    var kpi = !n ? '<div class="lab">Headline number</div><div class="val off"><b>' + (canEdit(g) ? 'None yet. Open the goal to add one' : 'None yet') + '</b></div>'
      : '<div class="lab" data-w198skip>' + E(n.label) + '</div><div class="val' + (n.ok ? '' : ' off') + '"><b' + (n.ok ? ' data-w353n="' + E(Number(n.x.v)) + '" data-w353u="' + E(n.unit || '') + '" data-w353k="row:' + E(m.key) + '"' : '') + '>' + E(n.text) + '</b>' +
        (n.ok ? '<small>' + (m.target_fy27 != null ? 'of ' + fmtN(m.target_fy27, n.unit) + (n.word ? ' ' + E(n.word) : '') : E(n.word)) + '</small>' : '') + '</div>' +
        (n.p != null ? '<div class="w353bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n.p + '" aria-label="' + E(n.label) + ' against the ' + E(fy) + ' target"><i style="--p:' + (n.p / 100) + '"></i></div>' : '');
    return '<div class="w414row" style="--i:' + i + '" data-w205jump="' + g.id + '" tabindex="0" role="link" aria-label="Goal ' + E(g.number) + ': ' + E(g.title) + '. Open">' +
      '<div class="id"><span class="w205num" aria-hidden="true">' + E(g.number) + '</span><div style="min-width:0"><h3 data-w198skip>' + E(g.title) + '</h3>' +
      '<div class="w414who">' + (own.length ? '<span class="avs">' + own.slice(0, 3).map(function (p) { return '<span>' + av(p, 22) + '</span>'; }).join('') + '</span><span class="nm" data-w198skip>' + E(own.map(function (p) { return p.name; }).join(', ')) + '</span>' : '<span>No owner yet</span>') +
      (g.status && g.status !== 'not started' ? '<span class="w414st s-' + stKey(g.status) + '">' + E(ST_LABEL[g.status] || g.status) + '</span>' : '') + '</div></div></div>' +
      '<div class="kpi">' + kpi + '</div>' +
      '<div class="yr">' + ringHtml(done, ms.length) + '<div><b>' + done + ' of ' + ms.length + '</b><small>milestones</small></div></div>' +
      '<div class="nx"><small>Next' + (nx ? ' \u00b7 due ' + E(fmtDay(nx.due).replace(/, \d{4}$/, '')) : '') + (late ? ' <em>' + late + ' overdue</em>' : '') + '</small><span data-w198skip>' + E(nx ? nx.body : 'Nothing left to come due this year.') + '</span></div>' +
      '<span class="go" aria-hidden="true">' + I('chev') + '</span></div>';
  }
  function overviewHtml() {
    return '<div class="w414tabv"><section class="w414rows" aria-label="The five goals">' + S.goals.map(rowHtml).join('') + '</section>' +
      '<section class="w414nextwrap" style="--i:' + (S.goals.length + 1) + '" aria-label="Next up"><div class="w414sh"><h4>Next up</h4><span class="hint">What comes due first, across the goals</span></div>' + yearViewHtml(true) + '</section>' +
      (canComment() && S.goals.some(function (g) { return canEdit(g); }) ? '' : '<p class="w414foot">' + E(readOnlyWhy()) + '</p>') + '</div>';
  }
  function archHtml() {
    var A = [['Goal', 'Where we want to be', 'Five of them, set with the board. Each has one to three owners and a headline number.'],
      ['Live numbers', 'How we know', 'Counted by the Hub from the work itself. Owners pick any number the Hub counts and give it this year\u2019s target.'],
      ['Milestones', 'What, by when', 'What has to be true each year and each quarter. A quarter\u2019s board checkpoint is one of them. A milestone can follow a live number.'],
      ['Projects and events', 'The work', 'The teams\u2019 projects and the fundraising events. Each one says which goal it serves and which milestones it moves.'],
      ['Tasks', 'Day to day', 'Tasks sit inside projects. Closing them is what moves a project, a milestone, and in the end the number.']];
    return '<div class="w205sec"><h2>How the pieces fit</h2><span class="hint">Read left to right: each one is measured or moved by the next.</span></div><div class="w414arch" data-w414arch>' +
      A.map(function (a) { return '<div><b>' + a[0] + '</b><em>' + a[1] + '</em><span>' + a[2] + '</span></div>'; }).join('') + '</div>';
  }
  function planTabHtml() {
    var p = S.plan;
    return '<div class="w414tabv">' + heroHtml() + statusHtml() + whyHtml() + archHtml() + glanceHtml() + coverageHtml() + roadHtml() + libPreviewHtml() + unlinkedHtml() +
      '<div class="w205more"><button type="button" class="w205tile" data-w205go="#goalmap"><b>Goal alignment</b><span>Every project and the goal it serves, on one map.</span></button>' +
      '<button type="button" class="w205tile" data-w205go="#projects"><b>Projects</b><span>Every team\u2019s projects, their leads and their goals.</span></button>' +
      '<button type="button" class="w205tile" data-w205go="#orggoals/retired"><b>Retired goals (' + S.retired.length + ')</b><span>The department goals and the three earlier org goals, kept with their wins and comments.</span></button></div>' +
      (p.source && p.source.title ? '<p style="font-size:12px;color:' + MUTED + ';margin:18px 0 0">From the draft "' + E(p.source.title) + '".</p>' : '') + '</div>';
  }

  /* ---------- a goal on its own page ---------- */
  function taskStats(pid) {
    var list; try { list = (typeof DB_TASKS !== 'undefined' && DB_TASKS) || []; } catch (e) { list = []; }
    var t = list.filter(function (x) { return String(x.project_id) === String(pid) && !x.confidential && !x.board_only && (!x.visibility || x.visibility === 'department') && !x.banked_at; });
    return { open: t.filter(function (x) { return !x.done; }).length, done: t.filter(function (x) { return !!x.done; }).length };
  }
  function goalTasks(gid) { return projOf(gid).reduce(function (n, p) { return n + taskStats(p.id).open; }, 0); }
  function projectsHtml(g) {
    var all = projOf(g.id), byMs = {}; msOf(g.id).forEach(function (m) { byMs[m.id] = m; });
    if (!all.length) return '<p class="w353none">' + (canComment() ? 'No project serves this goal yet. Link the first one.' : 'No project linked yet.') + '</p>';
    return '<div class="w414projs">' + all.map(function (p) {
      var ids = projMs(p.id).concat(p.milestone_id ? [String(p.milestone_id)] : []).filter(function (x, i, a) { return byMs[x] && a.indexOf(x) === i; });
      var t = boardMode() ? { open: 0, done: 0 } : taskStats(p.id), tot = t.open + t.done;
      return '<button type="button" class="w414pj' + (String(W414.litProj) === String(p.id) ? ' w414lit' : '') + '" data-w205proj="' + p.id + '" title="' + E(deptLabel(p.department) + ': ' + p.name) + '">' +
        '<span class="t"><i style="background:' + E(deptColor(p.department)) + '"></i><b data-w198skip>' + E(p.name) + '</b></span>' +
        '<small>' + E(deptLabel(p.department)) + ' \u00b7 ' + (ids.length === 1 ? 'moves <span data-w198skip>' + E(clip(byMs[ids[0]].body, 34)) + '</span>' : ids.length ? 'moves ' + ids.length + ' milestones' : 'serves the goal as a whole') + '</small>' +
        (tot ? '<span class="w353bar" aria-hidden="true"><i style="--p:' + (t.done / tot).toFixed(3) + '"></i></span><small>' + (t.open ? plural(t.open, 'open task') : 'No open task') + (t.done ? ' \u00b7 ' + t.done + ' done' : '') + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function eventsHtml(g) {
    var list = eventsOf(g.id), now = thisFy();
    if (!list.length && !canComment()) return '';
    var sortE = function (a, b) { return String(a.start_date || evFy(a) || 'z').localeCompare(String(b.start_date || evFy(b) || 'z')); };
    var cur = list.filter(function (e) { var f = evFy(e); return !f || f >= now; }).sort(sortE), past = list.filter(function (e) { var f = evFy(e); return f && f < now; }).sort(sortE);
    var tg = cur.reduce(function (n, e) { return n + Number(e.target_max || e.target_min || 0); }, 0), rz = cur.reduce(function (n, e) { return n + Number(e.raised || 0); }, 0);
    var first = cur.slice(0, 3), rest = cur.slice(3);
    return '<div class="w414sub"><h5>Key events' + (list.length ? ' (' + list.length + ')' : '') + '</h5><span>' + (cur.length ? (tg ? fmtN(rz, '$') + ' raised of ' + fmtN(tg, '$') + ' in targets' : (rz ? fmtN(rz, '$') + ' raised so far' : 'Targets still to set')) : 'Fundraising events and drives that feed this goal') + '</span><span class="sp"></span>' +
      (canComment() ? '<button type="button" class="w205btn sm" data-w353evadd="' + g.id + '">' + I('plus') + ' Link an event</button>' : '') + '</div>' +
      (cur.length ? '<div class="w353evs">' + first.map(evCard).join('') + '</div>' : '<p class="w353none">No event feeds this goal yet.</p>') +
      (rest.length ? '<details class="w414more"><summary>' + I('chev') + ' ' + rest.length + ' more this year and ahead</summary><div class="w353evs">' + rest.map(evCard).join('') + '</div></details>' : '') +
      (past.length ? '<details class="w414more"><summary>' + I('chev') + ' Earlier events (' + past.length + ')</summary><div class="w353evs">' + past.map(evCard).join('') + '</div></details>' : '');
  }
  function chainHtml(g) {   /* the band: the headline number, counted live, and what stands behind it */
    var m = headOf(g.id), n = m ? numState(m) : null, can = canEdit(g), fy = thisFy(), ms = thisFyMs(g), done = ms.filter(function (x) { return x.status === 'done'; }).length, pj = projOf(g.id).length, ev = eventsOf(g.id).length, tk = boardMode() ? 0 : goalTasks(g.id);
    var nx = m ? nextTargets(g, m.key) : '';
    var st = function (jump, big, small) { return '<button type="button" data-w414jump="' + jump + '"><b>' + E(big) + '</b><small>' + E(small) + '</small></button>'; };
    return (n ? '<button type="button" class="w414hn' + (n.ok ? '' : ' off') + (String(W414.newNum) === String(m.id) ? ' new' : '') + '" data-w414num="' + m.id + '" aria-label="' + E(n.label + ': ' + n.text + (n.ok && n.word ? ' ' + n.word : '') + '. Open for how it is counted') + '">' +
        '<span class="lab" data-w198skip>' + E(n.label) + '</span>' +
        '<span class="num"><b' + (n.ok ? ' data-w353n="' + E(Number(n.x.v)) + '" data-w353u="' + E(n.unit || '') + '" data-w353k="' + E(m.key) + '"' : '') + '>' + E(n.text) + '</b>' + (n.ok && n.word ? '<small>' + E(n.word) + '</small>' : '') + (n.ok ? trendHtml(n.x, n.unit) : '') + '</span>' +
        (n.p != null ? '<span class="w353bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + n.p + '" aria-label="' + E(n.label) + ' against the ' + E(fy) + ' target"><i style="--p:' + (n.p / 100) + '"></i></span>' : '') +
        (n.p != null || nx ? '<span class="tg">' + (n.p == null ? '' : n.p >= 100 ? E(fy) + ' target reached: <b>' + fmtN(m.target_fy27, n.unit) + '</b>' : '<b>' + n.p + '%</b> of ' + fmtN(m.target_fy27, n.unit) + ' for ' + E(fy)) + (n.p != null && nx ? ' \u00b7 ' : '') + E(nx) + '</span>' : '') +
        '<span class="src"><i class="dot' + (n.ok ? ' on' : '') + '"></i>' + E(periodText(n.period)) + (n.source ? ' \u00b7 ' + E(n.source) : '') + '</span></button>'
      : '<div class="w414hn none"><span class="lab">Live number</span><span class="num"><b>None yet</b></span><span class="tg">' + (can ? 'Pick the number that says how this goal is doing. The Hub counts it.' : 'Its owners add one.') + '</span>' +
        (can ? '<button type="button" class="w205btn sm" data-w414numadd="' + g.id + '">' + I('plus') + ' Add a live number</button>' : '') + '</div>') +
      '<div class="w414hs">' + st('milestones', done + ' of ' + ms.length, fy + (ms.length === 1 ? ' milestone' : ' milestones')) +
      st('work', String(pj), (pj === 1 ? 'project' : 'projects') + (tk ? ', ' + plural(tk, 'open task') : '')) + st('work', String(ev), ev === 1 ? 'key event' : 'key events') + '</div>';
  }
  function paintChain(gid) { var el = document.querySelector('#w205 [data-w414chain="' + gid + '"]'), g = byId(S.goals, gid); if (el && g) el.innerHTML = chainHtml(g); }
  function setupItems(g) {
    var own = ownersOf(g.id), ms = thisFyMs(g), head = measuresOf(g.id).filter(function (m) { return m.is_headline; })[0], fy = thisFy(), pj = projOf(g.id).length;
    var loose = ms.filter(function (m) { return !msProjects(m.id).length && !m.measure_key; }).length;
    return [
      { ok: own.some(function (o) { return o.is_lead; }), t: own.length ? (own.some(function (o) { return o.is_lead; }) ? 'Owners and a lead' : 'Pick the lead owner') : 'Add an owner', j: 'top' },
      { ok: !!head, t: head ? 'A headline number' : 'Add a headline number', j: 'numbers' },
      { ok: !!head && head.target_fy27 != null, t: head && head.target_fy27 != null ? 'Its ' + fy + ' target' : 'Give the headline a ' + fy + ' target', j: 'numbers' },
      { ok: ms.length > 0, t: ms.length ? plural(ms.length, 'milestone') + ' this year' : 'Add this year\u2019s milestones', j: 'milestones' },
      { ok: ms.length > 0 && !loose, t: loose ? plural(loose, 'milestone') + ' with no project or number behind ' + (loose === 1 ? 'it' : 'them') : 'Work behind every milestone', j: 'milestones' },
      { ok: pj > 0, t: pj ? 'Projects linked' : 'Link a project', j: 'work' },
      { ok: gactsOf(g.id).length > 0, t: gactsOf(g.id).length ? 'A charitable activity' : 'Anchor it on a charitable activity', j: 'paper' }
    ];
  }
  function setupHtml(g) {
    var it = setupItems(g), ok = it.filter(function (x) { return x.ok; }).length;
    return '<div class="w414setup" role="group" aria-label="Set-up check"><b>Set-up check: ' + ok + ' of ' + it.length + '</b>' + it.map(function (x) {
      return '<button type="button" class="' + (x.ok ? '' : 'todo') + '" data-w414jump="' + x.j + '">' + (x.ok ? I('check') : '<i></i>') + E(x.t) + '</button>';
    }).join('') + '</div>';
  }
  function paintSetup(gid) { var el = document.querySelector('#w205 [data-w414setup="' + gid + '"]'), g = byId(S.goals, gid); if (el && g) el.innerHTML = setupHtml(g); }
  function paperHtml(g) {
    var can = canEdit(g);
    return '<details class="w414sec w414paper" data-w414sec="paper" data-w414paper' + (W414.paper || W414.edit[g.id] ? ' open' : '') + '><summary><h4>The goal on paper</h4><span class="hint">Why it matters, how we get there, the targets and the charitable activities</span>' + I('chev') + '</summary>' +
      '<div class="w205two"><div><div class="w205lab">Why <span class="who" data-w205who="' + E(key('goal', g.id, 'why')) + '" hidden></span></div>' + ed('goal', g, 'why', { label: 'Why', ph: 'Why this goal matters' }) + '</div>' +
      '<div><div class="w205lab">Paths: how we get there<span class="sp" style="flex:1"></span>' + (can ? '<button type="button" class="w205btn sm ghost w414eo" data-w205addpath="' + g.id + '">' + I('plus') + ' Add a path</button>' : '') + '</div><div data-w205paths="' + g.id + '">' + pathsHtml(g) + '</div></div></div>' +
      '<div class="w205meas">' + [['measure', 'Headline measure'], ['baseline', 'Baseline'], ['target_fy29', 'FY29 target'], ['target_fy31', 'FY31 target, gated']].map(function (x) {
        return '<div' + (x[0] === 'target_fy29' ? ' class="t29"' : '') + '><div class="w205lab">' + E(x[1]) + ' <span class="who" data-w205who="' + E(key('goal', g.id, x[0])) + '" hidden></span></div>' + ed('goal', g, x[0], { label: x[1], ph: 'Add it' }) + '</div>';
      }).join('') + '</div>' +
      '<div class="w207acts" data-w207acts="' + g.id + '">' + actsHtml(g) + '</div></details>';
  }
  function goalBodyHtml(g) {
    var can = canEdit(g), n = projOf(g.id).length;
    return (can ? '<div class="w414eo" data-w414setup="' + g.id + '">' + setupHtml(g) + '</div>' : '') +
      '<section class="w414sec w414numsec" data-w414sec="numbers" aria-label="Live numbers"><div class="w414band" data-w414chain="' + g.id + '">' + chainHtml(g) + '</div><div data-w414nums="' + g.id + '">' + measuresHtml(g) + '</div></section>' +
      '<section class="w414sec" data-w414sec="milestones"><div class="w414sh"><h4>Milestones</h4><span class="hint">What has to be true, and by when</span><span class="sp"></span><div class="w205prog" style="margin:0" data-w205prog="' + g.id + '">' + progHtml(g) + '</div></div>' +
      '<div class="w205years" data-w205years="' + g.id + '">' + yearsHtml(g) + '</div></section>' +
      '<section class="w414sec" data-w414sec="work"><div class="w414sh"><h4>The work</h4><span class="hint">The projects and events that move this goal</span></div>' +
      '<div class="w414sub" style="margin-top:0"><h5>Projects <span data-w205pcount="' + g.id + '">' + (n ? '(' + n + ')' : '') + '</span></h5><span>Each one says which milestones it moves</span><span class="sp"></span>' +
      (canComment() ? '<button type="button" class="w205btn sm" data-w205link="' + g.id + '">' + I('link') + ' Link a project</button>' : '') + '</div>' +
      '<div data-w205projs="' + g.id + '">' + projectsHtml(g) + '</div>' +
      '<div data-w353evbox="' + g.id + '">' + eventsHtml(g) + '</div></section>' + paperHtml(g);
  }
  function goalHtml(g) {
    var can = canEdit(g), edit = can && !!W414.edit[g.id], n = commentsOf(g.id).length;
    return '<nav class="w414back" aria-label="Goals"><button type="button" class="w205btn sm ghost" data-w205go="#orggoals">' + I('back') + ' All goals</button>' +
      '<span class="w414sw" role="group" aria-label="Switch goal">' + S.goals.map(function (x) {
        var cur = String(x.id) === String(g.id);
        return '<button type="button" class="w205num' + (cur ? ' on' : '') + '"' + (cur ? ' aria-current="true" disabled' : ' data-w205jump="' + x.id + '"') + ' title="' + E(x.title) + '" aria-label="Goal ' + E(x.number) + ': ' + E(x.title) + '">' + E(x.number) + '</button>';
      }).join('') + '</span><span class="sp"></span><div class="w205pres" style="margin:0" data-w205pres></div></nav>' +
      '<article class="w205goal w414g' + (edit ? ' editing' : '') + '" id="w205g-' + g.id + '" data-w205goal="' + g.id + '" aria-labelledby="w205gt-' + g.id + '">' +
      '<div class="w205ghd" data-w414sec="top"><span class="w205num" aria-hidden="true">' + E(g.number) + '</span><div class="tw" id="w205gt-' + g.id + '">' + ed('goal', g, 'title', { cls: 'title', label: 'Goal ' + g.number + ' title', ph: 'Name the goal' }) + '</div>' +
      '<div class="side"><span class="w205pres" style="margin:0" data-w205gpres="' + g.id + '"></span>' + stSel('goal', g, 'status', GOAL_ST) + '<span class="w205saved" data-w205saved="' + g.id + '" aria-live="polite"></span>' +
      (can ? '<button type="button" class="w205btn sm' + (edit ? ' pri' : '') + '" data-w414edit="' + g.id + '" aria-pressed="' + (edit ? 'true' : 'false') + '" title="' + (edit ? 'Hide the add and remove controls' : 'Show the add and remove controls and the set-up check') + '">' + (edit ? 'Done' : I('edit') + ' Edit') + '</button>' : '') + '</div></div>' +
      '<div class="w414lede"><div class="w205lab" style="margin:0"><span class="who" data-w205who="' + E(key('goal', g.id, 'detail')) + '" hidden></span></div>' + ed('goal', g, 'detail', { label: 'The goal as the board reads it', ph: 'Write the goal as the board will read it' }) + '</div>' +
      '<div class="w205owners" data-w205owners="' + g.id + '">' + ownersHtml(g) + '</div>' +
      '<div class="w205owners w353contribs" data-w353contribs="' + g.id + '">' + contribHtml(g) + '</div>' +
      '<div class="w205gbody" data-w205gbody="' + g.id + '">' + goalBodyHtml(g) + '</div>' +
      '<div class="w205gft"><button type="button" class="w205btn sm" data-w205cmtsft="' + g.id + '" data-w205cmts="' + g.id + '">' + I('chat') + ' Comments' + (n ? ' (' + n + ')' : '') + '</button>' +
      '<button type="button" class="w205btn sm" data-w205hist="' + g.id + '">' + I('clock') + ' History</button>' +
      '<span class="sp"></span><span>Due ' + E(fmtDay(g.due_date)) + (can ? '' : ' \u00b7 read only') + '</span></div></article>' +
      (can ? '' : '<p class="w414foot">' + E(readOnlyWhy()) + '</p>');
  }
  function goalsViewHtml() {
    var p = S.plan;
    if (!S.goals.length) {
      return mastHtml('Goals', p.window || '') + heroHtml() + '<div class="w205empty"><b>No organizational goals yet</b>' + (S.err ? 'The goals could not be read (' + E(clip(S.err, 120)) + ').' : 'When the goals are written, they show here.') + '</div>';
    }
    var g = S.goalId ? byId(S.goals, S.goalId) : null;
    if (g) return goalHtml(g);
    return topHtml('Goals') + segHtml() + (W414.tab === 'year' ? '<div class="w414tabv">' + yearViewHtml() + '</div>' : W414.tab === 'plan' ? planTabHtml() : overviewHtml());
  }
  function afterPaint414(h) {
    segMove();
    if (W414.fresh) { h.classList.add('w414fresh'); W414.fresh = false; clearTimeout(W414.fT); W414.fT = setTimeout(function () { h.classList.remove('w414fresh'); }, 900); }
    if (!S.goalId && W414.back) {
      var row = h.querySelector('.w414row[data-w205jump="' + W414.back + '"]'); W414.back = null;
      if (row && !S.drawer) row.focus({ preventScroll: true });
    }
  }

  /* ---------- the options menu: it opens from its button, and at once when the keyboard asked for it ---------- */
  function closePop(refocus) {
    var p = document.getElementById('w414pop'), st = W414.pop; W414.pop = null;
    if (p) { p.classList.remove('open'); p.setAttribute('hidden', ''); p.innerHTML = ''; }
    if (st && st.trigger) { st.trigger.setAttribute('aria-expanded', 'false'); if (refocus && document.body.contains(st.trigger)) st.trigger.focus(); }
  }
  function openPop(trigger, html, kb) {
    closePop(false);
    var p = document.getElementById('w414pop');
    if (!p) {
      p = document.createElement('div'); p.id = 'w414pop'; p.setAttribute('role', 'menu'); document.body.appendChild(p);
      p.addEventListener('click', function (e) { popClick(e.target); });
    }
    p.removeAttribute('hidden'); p.className = kb ? 'kb' : ''; p.innerHTML = html;
    var r = trigger.getBoundingClientRect(), w = p.offsetWidth, hgt = p.offsetHeight, up = r.bottom + 8 + hgt > window.innerHeight && r.top - 8 - hgt > 0;
    var left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)), top = up ? r.top - 6 - hgt : r.bottom + 6;
    p.style.left = left + 'px'; p.style.top = top + 'px';
    p.style.setProperty('--ox', Math.round(r.left + r.width / 2 - left) + 'px'); p.style.setProperty('--oy', up ? '100%' : '0px');
    void p.offsetWidth; p.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true'); W414.pop = { trigger: trigger };
    if (kb) { var f = p.querySelector('button[aria-checked="true"]') || p.querySelector('button'); if (f) f.focus(); }
  }
  function popItem(attr, label, on, cls) { return '<button type="button" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') + '"' + (cls ? ' class="' + cls + '"' : '') + ' ' + attr + '><span class="k">' + (on ? I('check') : '') + '</span>' + E(label) + '</button>'; }
  function msMenu(m) {
    var cur = m.fy === thisFy();
    return '<div class="g">Status</div>' + MS_ST.map(function (s) { return popItem('data-w414set="milestone:' + m.id + ':' + E(s) + '"', ST_LABEL[s] || s, m.status === s); }).join('') +
      (cur ? '<hr><div class="g">Due in</div><div class="qs">' + [['', 'Any time'], ['1', 'Q1'], ['2', 'Q2'], ['3', 'Q3'], ['4', 'Q4']].map(function (o) {
        return '<button type="button" role="menuitemradio" aria-checked="' + (String(m.quarter || '') === o[0] ? 'true' : 'false') + '" data-w414q="' + m.id + ':' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' : '') +
      '<hr><button type="button" role="menuitem" data-w414follow="' + m.id + '"><span class="k"></span>' + (m.measure_key ? 'Change the number it follows' : 'Follow a live number') + '</button>' +
      '<button type="button" role="menuitem" class="danger" data-w414rmms="' + m.id + '"><span class="k"></span>Remove the milestone</button>';
  }
  function cpMenu(c) {
    return '<div class="g">Status</div>' + CP_ST.map(function (s) { return popItem('data-w414set="checkpoint:' + c.id + ':' + E(s) + '"', ST_LABEL[s] || s, c.status === s); }).join('');
  }
  function popClick(t) {
    var el;
    if ((el = t.closest('[data-w414set]'))) { var a = el.getAttribute('data-w414set').split(':'); closePop(true); setStatus(a[0], a[1], a.slice(2).join(':')); return; }
    if ((el = t.closest('[data-w414q]'))) { var b = el.getAttribute('data-w414q').split(':'); closePop(true); msQuarter(b[0], b[1] ? Number(b[1]) : null); return; }
    if ((el = t.closest('[data-w414follow]'))) { var id = el.getAttribute('data-w414follow'); closePop(false); openDrawer({ kind: 'msnum', ms: id }); return; }
    if ((el = t.closest('[data-w414rmms]'))) { var rid = el.getAttribute('data-w414rmms'); closePop(true); var rb = document.querySelector('#w205 [data-w205rm="milestone:' + rid + '"]'); if (rb) rb.click(); return; }
  }
  document.addEventListener('pointerdown', function (e) {
    if (!W414.pop) return; var t = e.target;
    if (t && t.closest && (t.closest('#w414pop') || t.closest('[data-w414msmenu],[data-w414cpmenu]'))) return;
    closePop(false);
  }, true);
  window.addEventListener('scroll', function () { if (W414.pop) closePop(false); }, true);
  window.addEventListener('resize', function () { if (W414.pop) closePop(false); if (onPage()) segMove(); });
  document.addEventListener('toggle', function (e) {
    var t = e.target; if (!t || !t.matches || !t.closest || !t.closest('#w205')) return;
    if (t.matches('[data-w414paper]')) { W414.paper = t.open; lsSet('w414paper', t.open ? '1' : null); }
    if (t.open) t.querySelectorAll('textarea.w205ed').forEach(grow);
  }, true);

  /* the events the page hands to wave414 */
  function w414Click(t, e) {
    var el, kb = !!e && e.detail === 0;
    if ((el = t.closest('[data-w414tab]'))) { W414.segKb = kb; return false; }   /* the tab itself goes through data-w205go */
    if ((el = t.closest('[data-w414ck]'))) {
      var a = el.getAttribute('data-w414ck').split(':'), sel = fieldEl(key(a[0], a[1], 'status')); if (!sel || sel.disabled) return true;
      var to = sel.value === 'done' ? (sel.getAttribute('data-w414was') || (a[0] === 'checkpoint' ? 'on track' : 'in progress')) : 'done';
      setStatus(a[0], a[1], to); return true;
    }
    if ((el = t.closest('[data-w414msmenu]'))) { var m = byId(S.milestones, el.getAttribute('data-w414msmenu')); if (m) { if (W414.pop && W414.pop.trigger === el) closePop(false); else openPop(el, msMenu(m), kb); } return true; }
    if ((el = t.closest('[data-w414cpmenu]'))) { var c = byId(S.checkpoints, el.getAttribute('data-w414cpmenu')); if (c) { if (W414.pop && W414.pop.trigger === el) closePop(false); else openPop(el, cpMenu(c), kb); } return true; }
    if ((el = t.closest('[data-w414edit]'))) {
      var gid = el.getAttribute('data-w414edit'), on = !W414.edit[gid], card = document.getElementById('w205g-' + gid); W414.edit[gid] = on;
      if (card) { card.classList.toggle('editing', on); if (on) { var pd = card.querySelector('[data-w414paper]'); if (pd && !pd.open) pd.open = true; } card.querySelectorAll('textarea.w205ed').forEach(grow); }
      el.className = 'w205btn sm' + (on ? ' pri' : ''); el.setAttribute('aria-pressed', on ? 'true' : 'false'); el.innerHTML = on ? 'Done' : I('edit') + ' Edit';
      el.title = on ? 'Hide the add and remove controls' : 'Show the add and remove controls and the set-up check';
      return true;
    }
    if ((el = t.closest('[data-w414jump]'))) {
      var sec = document.querySelector('#w205 [data-w414sec="' + el.getAttribute('data-w414jump') + '"]');
      if (sec) { if (sec.tagName === 'DETAILS' && !sec.open) sec.open = true; try { sec.scrollIntoView({ behavior: RM || kb ? 'auto' : 'smooth', block: 'start' }); } catch (x) { sec.scrollIntoView(); } }
      return true;
    }
    if ((el = t.closest('[data-w414numadd]'))) { openDrawer({ kind: 'numadd', goal: el.getAttribute('data-w414numadd'), q: '' }); return true; }
    if ((el = t.closest('[data-w414num]'))) { openDrawer({ kind: 'num', id: el.getAttribute('data-w414num') }); return true; }
    if ((el = t.closest('[data-w414nadd]'))) { if (el.getAttribute('aria-disabled') === 'true' || el.disabled) return true; numAdd(S.drawer && S.drawer.goal, el.getAttribute('data-w414nadd'), el); return true; }
    if ((el = t.closest('[data-w414nhead]'))) { el.disabled = true; numSet(el.getAttribute('data-w414nhead'), { headline: true }, 'It is the headline now.'); return true; }
    if ((el = t.closest('[data-w414nmove]'))) { var mvv = el.getAttribute('data-w414nmove').split(':'); numMove(mvv[0], Number(mvv[1])); return true; }
    if ((el = t.closest('[data-w414nrm]'))) { el.disabled = true; numRemove(el.getAttribute('data-w414nrm')); return true; }
    if ((el = t.closest('[data-w414mssave]'))) {
      var ms = byId(S.milestones, el.getAttribute('data-w414mssave')), ks = document.querySelector('#w205drawer [data-w414mskey]'), ts = document.querySelector('#w205drawer [data-w414mstarget]'); if (!ms || !ks) return true;
      var k2 = ks.value || null, tv = k2 && ts ? numClean(ts.value) : '';
      if (k2 && (tv === '' || isNaN(Number(tv)))) { toastS('Give the number it has to reach.'); if (ts) ts.focus(); return true; }
      el.disabled = true;
      rpc('strategy_milestone_meta', { p_id: Number(ms.id), p_quarter: ms.quarter || null, p_measure_key: k2, p_target: k2 ? Number(tv) : null }).then(function () {
        ms.measure_key = k2; ms.target_value = k2 ? Number(tv) : null; closeDrawer(); W414.litMs = ms.id; paintYears(ms.goal_id); paintSetup(ms.goal_id); setTimeout(function () { W414.litMs = null; }, 1000);
        toastS(k2 ? 'It follows the number now.' : 'It no longer follows a number.');
      }).catch(function (x) { el.disabled = false; toastS('Not saved: ' + errText(x)); });
      return true;
    }
    return false;
  }
  function w414Change(t) {
    if (t.hasAttribute('data-w414nlabel')) { var v = t.value.trim(), m = byId(S.measures, t.getAttribute('data-w414nlabel')); if (m && v && v !== m.label) numSet(m.id, { label: v }, 'Renamed.'); else if (m && !v) t.value = m.label || ''; return true; }
    if (t.hasAttribute('data-w414ntarget')) {
      var m2 = byId(S.measures, t.getAttribute('data-w414ntarget')), raw = numClean(t.value); if (!m2) return true;
      if (raw !== '' && isNaN(Number(raw))) { toastS('The target has to be a number.'); t.value = m2.target_fy27 == null ? '' : Number(m2.target_fy27); return true; }
      if (String(raw === '' ? '' : Number(raw)) !== String(m2.target_fy27 == null ? '' : Number(m2.target_fy27))) numSet(m2.id, { target: raw === '' ? null : raw }, raw === '' ? 'Target cleared.' : 'Target saved.');
      return true;
    }
    if (t.hasAttribute('data-w414mskey') && S.drawer) { var tt = document.querySelector('#w205drawer [data-w414mstarget]'); S.drawer.key = t.value; S.drawer.target = tt ? tt.value : null; paintDrawer(); return true; }
    return false;
  }
  function w414Input(t) {
    if (!t.hasAttribute('data-w414nq') || !S.drawer) return false;
    S.drawer.q = t.value; clearTimeout(S.dT);
    S.dT = setTimeout(function () { paintDrawer(); var i = document.querySelector('#w205drawer [data-w414nq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 150);
    return true;
  }
  /* ---------- end of wave414's block ---------- */

