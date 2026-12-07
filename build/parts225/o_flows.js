
  /* =====================================================================
     wave369 (06/12/26): Keyword replies (#studio/flows)
     Steel, 06/12/26, after reading a guide that named FewChat (a self-hosted ManyChat): "Okay set up FewChat in content studio".
     When someone comments a flow's keyword on our Instagram, the Hub sends them the flow's direct message (Instagram's private
     reply) and, when set, a public reply under their comment. Built on the Hub's own Meta app, so people stay in one place.
     Steel's standing rule (17/11/26): nothing goes out from the Hub unless a person chooses it. Sending starts Off and every
     flow starts off; marketing leads and admins turn them on. The marketing team writes and edits flows that are off.
     Data social_flows / social_flow_runs, hub_settings studio_flows; functions wa369_flow_save, wa369_flow_set,
     wa369_flow_archive, wa369_flows_mode; edge function social-flows (status, try, scan; meta-events calls comment).
     ===================================================================== */
  var css369 = document.createElement('style'); css369.id = 'wa369css';
  css369.textContent = ''
    + '#w225host .w369flow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 16px;padding:14px 4px;border-top:1px solid rgba(16,63,57,.07);}'
    + '#w225host .w369flow:first-child{border-top:0;}'
    + '#w225host .w369nm{margin:0;font:700 15px ' + BODY + ';color:' + INK + ';display:flex;gap:8px;align-items:center;flex-wrap:wrap;}'
    + '#w225host .w369keys{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0;}'
    + '#w225host .w369key{display:inline-block;background:rgba(180,70,122,.10);color:#7a2c52;border-radius:999px;padding:3px 10px;font-weight:700;font-size:12.5px;}'
    + '#w225host .w369dm{margin:10px 0 0;max-width:520px;background:' + GREEN + ';color:#FFFAF2;border-radius:16px 16px 16px 4px;padding:9px 13px;font-size:13.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word;}'
    + '#w225host .w369pub{margin:6px 0 0;font-size:12.5px;color:' + MUTED + ';}'
    + '#w225host .w369meta{margin:8px 0 0;font-size:12px;color:' + MUTED + ';display:flex;flex-wrap:wrap;gap:4px 12px;}'
    + '#w225host .w369acts{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start;justify-content:flex-end;}'
    + '#w225host .w369f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;}'
    + '#w225host .w369f .full{grid-column:1 / -1;}'
    + '#w225host .w369f label{display:block;font-size:12px;font-weight:700;color:' + MUTED + ';margin:0 0 4px;}'
    + '#w225host .w369f input,#w225host .w369f select,#w225host .w369f textarea{width:100%;box-sizing:border-box;}'
    + '#w225host .w369f small{display:block;font-size:11.5px;color:' + MUTED + ';margin-top:4px;}'
    + '#w225host .w369note{border-radius:14px;padding:11px 14px;font-size:13px;line-height:1.5;margin:0 0 14px;}'
    + '#w225host .w369note.gold{background:rgba(220,165,39,.14);color:#6b4b00;}'
    + '#w225host .w369note.teal{background:rgba(42,140,122,.10);color:#1c6b5d;}'
    + '#w225host .w369run{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:4px 12px;padding:8px 4px;border-top:1px solid rgba(16,63,57,.07);font-size:13px;align-items:baseline;}'
    + '#w225host .w369run:first-child{border-top:0;}'
    + '#w225host .w369run .why{grid-column:2 / -1;font-size:12px;color:' + MUTED + ';}'
    + '#w225host .w369try{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}'
    + '#w225host .w369try input{flex:1;min-width:220px;}'
    + '@media (max-width:760px){#w225host .w369flow{grid-template-columns:minmax(0,1fr);}#w225host .w369acts{justify-content:flex-start;}#w225host .w369f{grid-template-columns:minmax(0,1fr);}#w225host .w369run{grid-template-columns:minmax(0,1fr) auto;}#w225host .w369run .when{grid-column:1 / -1;font-size:11.5px;color:' + MUTED + ';}#w225host .w369run .why{grid-column:1 / -1;}}';
  document.head.appendChild(css369);

  var M369 = { loaded: 0, flows: [], runs: [], set: { mode: 'off', test_handles: [], hourly_cap: 100 }, limited: false, edit: null, tryText: '', tryRes: null, handles: null, busy: {}, err: '' };
  async function load369(force) {
    if (M369.loaded && !force && Date.now() - M369.loaded < 45000) return;
    try {
      var rs = await Promise.all([
        db.from('social_flows').select('*').order('id'),
        db.from('social_flow_runs').select('id, flow_id, media_external_id, author_handle, keyword, status, public_replied, error, source, created_at, sent_at').order('created_at', { ascending: false }).limit(300),
        q(db.from('hub_settings').select('key, value').in('key', ['studio_flows', 'studio_dm_sync']))
      ]);
      if (rs[0].error) throw rs[0].error;
      if (rs[1].error) throw rs[1].error;
      M369.flows = (rs[0].data || []).filter(function (f) { return !f.archived_at; });
      M369.runs = rs[1].data || [];
      (rs[2].data || []).forEach(function (r) {
        var v = r.value || {};
        if (r.key === 'studio_flows') M369.set = { mode: v.mode === 'live' ? 'live' : (v.mode === 'test' ? 'test' : 'off'), test_handles: v.test_handles || [], hourly_cap: Number(v.hourly_cap) || 100 };
        if (r.key === 'studio_dm_sync') M369.limited = !!(v.result && v.result.instagram && v.result.instagram.limited);
      });
      M369.err = '';
    } catch (e) { M369.err = (e && e.message) || String(e); }
    M369.loaded = Date.now();
  }
  var RST = { sent: ['Sent', 'ok'], held: ['Held (test)', ''], repeat: ['Already sent today', ''], capped: ['Over the hourly limit', 'warn'], failed: ['Did not send', 'bad'], claimed: ['Sending', ''] };
  var MODE369 = { off: ['Off', 'Nothing is sent. Flows can be written and tried.'], test: ['Test', 'Only comments from the test Instagram accounts get the message. Everyone else who matches is listed as held.'], live: ['Live', 'Every comment with a keyword gets the message at once.'] };
  function igPosts369() { return (S.social || []).filter(function (p) { return p.platform === 'instagram' && p.external_id; }).slice(0, 25); }
  function postLabel369(p) { return (p.published_at ? niceDate(dayOf(p.published_at), { month: 'short', day: 'numeric' }) + ': ' : '') + clip(p.caption || 'a post with no caption', 60); }
  function flowById369(id) { return M369.flows.filter(function (f) { return String(f.id) === String(id); })[0] || null; }

  function editor369() {
    var e = M369.edit; if (!e) return '';
    var posts = igPosts369(), known = posts.some(function (p) { return String(p.external_id) === String(e.media_external_id || ''); });
    var opts = '<option value="">Every Instagram post</option>' + posts.map(function (p) { return '<option value="' + E(p.external_id) + '"' + (String(p.external_id) === String(e.media_external_id || '') ? ' selected' : '') + '>' + E(postLabel369(p)) + '</option>'; }).join('') +
      (e.media_external_id && !known ? '<option value="' + E(e.media_external_id) + '" selected>' + E(e.media_label || 'An earlier post') + '</option>' : '');
    var links = (S.links || []).filter(function (l) { return l.active !== false && l.code; }).slice(0, 40);
    var linkSel = links.length ? '<select data-w369link aria-label="Add one of our short links to the message"><option value="">Add a short link…</option>' + links.map(function (l) { return '<option value="' + E(l.code) + '">' + E(clip(l.label || l.code, 50)) + '</option>'; }).join('') + '</select>' : '';
    return '<div class="card" id="w369editor"><h3 style="margin:0 0 12px">' + (e.id ? 'Edit the flow' : 'A new flow') + '</h3><div class="w369f">' +
      '<div><label for="w369name">Name (only the team sees it)</label><input type="text" id="w369name" data-w369f="name" maxlength="80" value="' + E(e.name || '') + '" placeholder="Gift basket drive link"></div>' +
      '<div><label for="w369post">Which post</label><select id="w369post" data-w369f="media_external_id">' + opts + '</select></div>' +
      '<div><label for="w369keys">Keywords, with commas between them</label><input type="text" id="w369keys" data-w369f="keywords" maxlength="300" value="' + E(e.keywords || '') + '" placeholder="basket, panier"><small>Letters and numbers. Capitals, accents and # make no difference. Ten at most.</small></div>' +
      '<div><label for="w369match">A comment matches when</label><select id="w369match" data-w369f="match"><option value="word"' + (e.match !== 'exact' ? ' selected' : '') + '>it has the keyword anywhere in it</option><option value="exact"' + (e.match === 'exact' ? ' selected' : '') + '>it is the keyword and nothing else</option></select></div>' +
      '<div class="full"><label for="w369dm">The direct message they get</label><textarea id="w369dm" data-w369f="dm_text" rows="4" maxlength="900" placeholder="Thanks for asking! Here is the link to build a basket: ">' + E(e.dm_text || '') + '</textarea>' +
      '<div class="row" style="margin-top:6px"><small style="margin:0" id="w369count">' + String(e.dm_text || '').length + ' of 900</small><span class="sp"></span>' + linkSel + '</div><small>Put the link in the message. {handle} becomes their @name. Instagram allows one message per comment.</small></div>' +
      '<div class="full"><label for="w369pub">A public reply under their comment (optional)</label><input type="text" id="w369pub" data-w369f="public_reply" maxlength="280" value="' + E(e.public_reply || '') + '" placeholder="Sent! Check your messages."><small>Posted only when the message went. Leave it empty for no public reply.</small></div>' +
      '</div><div class="row" style="margin-top:14px"><a class="btn225 pri" data-w369save="1"' + (M369.busy.save ? ' disabled' : '') + '>' + (M369.busy.save ? 'Saving…' : 'Save the flow') + '</a><a class="btn225" data-w369cancel="1">Cancel</a>' +
      '<span class="muted" style="font-size:12px">Saving never turns a flow on.</span></div></div>';
  }
  function flowRow369(f) {
    var mine = M369.runs.filter(function (r) { return String(r.flow_id) === String(f.id); });
    var sent = mine.filter(function (r) { return r.status === 'sent'; }), bad = mine.filter(function (r) { return r.status === 'failed'; }).length;
    var lastSent = sent.length ? sent[0].sent_at || sent[0].created_at : null;
    var canEdit = S.pub || (S.mk && !f.active);
    var acts = '';
    if (S.pub) acts += '<a class="btn225 sm' + (f.active ? '' : ' pri') + '" data-w369on="' + f.id + '|' + (f.active ? '0' : '1') + '"' + (M369.busy['f' + f.id] ? ' disabled' : '') + '>' + (f.active ? 'Pause' : 'Turn on') + '</a>';
    if (canEdit) acts += '<a class="btn225 sm" data-w369edit="' + f.id + '">Edit</a>';
    if (S.pub) acts += '<a class="btn225 sm bad" data-w369arch="' + f.id + '">Remove</a>';
    return '<div class="w369flow" data-w369row="' + f.id + '"><div style="min-width:0"><div class="w369nm"><span data-w198skip>' + E(f.name) + '</span> <span class="pill' + (f.active ? ' ok' : '') + '">' + (f.active ? 'On' : 'Off') + '</span></div>' +
      '<div class="w369keys">' + (f.keywords || []).map(function (k) { return '<span class="w369key">' + E(k) + '</span>'; }).join('') + '</div>' +
      '<div class="w369dm" data-w198skip>' + E(clip(f.dm_text, 260)) + '</div>' +
      (f.public_reply ? '<p class="w369pub">Public reply: <span data-w198skip>' + E(clip(f.public_reply, 140)) + '</span></p>' : '') +
      '<div class="w369meta"><span>' + (f.media_external_id ? 'One post: ' + E(clip(f.media_label || 'a chosen post', 60)) : 'Every Instagram post') + '</span><span>' + (f.match === 'exact' ? 'The comment is only the keyword' : 'The keyword anywhere in the comment') + '</span>' +
      '<span>' + sent.length + ' sent' + (lastSent ? ', last ' + E(ago(lastSent)) : '') + '</span>' + (bad ? '<span style="color:' + FLAG + ';font-weight:700">' + bad + ' did not send</span>' : '') +
      (!S.pub && f.active ? '<span>On: a marketing lead or an admin changes it</span>' : '') + '</div></div>' +
      '<div class="w369acts">' + acts + '</div></div>';
  }
  function flowsHtml() {
    if (!S.mk && !S.pub) return '<div class="card"><div class="empty">Keyword replies are for the marketing team and admins.</div></div>';
    if (!M369.loaded) { load369().then(paint); return '<div class="card"><div class="empty">Loading the keyword replies…</div></div>'; }
    if (M369.err) return '<div class="card"><div class="empty">Keyword replies are not set up yet (' + E(clip(M369.err, 120)) + ').</div></div>';
    var st = M369.set, mode = st.mode, wk = Date.now() - 7 * 86400000;
    var week = M369.runs.filter(function (r) { return new Date(r.created_at).getTime() >= wk; });
    var c = { sent: 0, failed: 0, held: 0 }; week.forEach(function (r) { c[r.status] = (c[r.status] || 0) + 1; });
    var on = M369.flows.filter(function (f) { return f.active; }).length;
    var head = '<div class="kpis"><div class="kpi"><b class="' + (mode === 'live' ? 'ok' : '') + '">' + MODE369[mode][0] + '</b><span>Sending</span></div>' +
      '<div class="kpi"><b>' + on + '</b><span>flow' + (on === 1 ? '' : 's') + ' on</span></div>' +
      '<div class="kpi"><b>' + c.sent + '</b><span>messages sent, 7 days</span></div>' +
      '<div class="kpi"><b class="' + (c.failed ? 'warn' : '') + '">' + c.failed + '</b><span>did not send, 7 days</span>' + (mode === 'test' && c.held ? '<em>' + c.held + ' held on Test</em>' : '') + '</div></div>';
    var handles = M369.handles != null ? M369.handles : (st.test_handles || []).map(function (h) { return '@' + h; }).join(', ');
    var sending = '<div class="card" id="w369sending"><h3 style="margin:0 0 6px">Sending</h3><p class="muted" style="margin:0 0 10px;font-size:13px">' + E(MODE369[mode][1]) + '</p>' +
      (S.pub ? '<div class="row"><span class="seg" role="group" aria-label="Sending">' + ['off', 'test', 'live'].map(function (m) { return '<a data-w369mode="' + m + '" class="' + (mode === m ? 'on' : '') + '"' + (M369.busy.mode ? ' disabled' : '') + '>' + MODE369[m][0] + '</a>'; }).join('') + '</span>' +
        '<span class="muted" style="font-size:12px">' + st.hourly_cap + ' messages an hour at most</span></div>' +
        '<div class="row" style="margin-top:12px"><input type="text" data-w369handles aria-label="Test Instagram accounts" style="flex:1;min-width:220px" maxlength="400" placeholder="@yourname, @ateammate" value="' + E(handles) + '"><a class="btn225" data-w369hsave="1">Save the test accounts</a></div>' +
        '<p class="muted" style="margin:6px 0 0;font-size:12px">On Test, only these Instagram accounts get the message when they comment a keyword.</p>'
        : '<p class="muted" style="margin:0;font-size:12.5px">A marketing lead or an admin turns Sending on and off.</p>') + '</div>';
    var limit = M369.limited ? '<div class="w369note gold" id="w369limit"><b>Meta is still limiting who the Hub can message.</b> Until Meta approves Advanced Access for Instagram messages, a keyword reply only reaches people with a role on our Meta app (testers), and anyone else shows below as Did not send. Flows can be written and tested now. <a data-w225go="#studio/connections" style="cursor:pointer;font-weight:700;color:inherit;text-decoration:underline">Connections has the state of the Meta app</a>.</div>' : '';
    var rows = M369.flows.map(flowRow369).join('');
    var list = '<div class="card"><h3 style="margin:0 0 4px">Flows<span class="sp"></span>' + (M369.edit ? '' : '<a class="btn225 sm rose" data-w369new="1">' + I('plus') + ' New flow</a>') + '</h3>' +
      (rows || '<div class="empty">No flow yet. A flow is a keyword, the post it listens on and the message people get: for example “basket” on the Gift Basket Drive reel sends the link to build a basket.</div>') + '</div>';
    var t = M369.tryRes, tryOut = '';
    if (t) tryOut = t.error ? '<p class="w369note gold" style="margin:10px 0 0">Could not check: ' + E(clip(t.error, 160)) + '</p>'
      : t.match ? '<div class="w369note teal" style="margin:10px 0 0" id="w369tryres">“' + E(t.match.name) + '” answers this comment (keyword: ' + E(t.match.keyword) + ').' + (t.match.active ? '' : ' That flow is off, so nothing would go.') + (t.mode === 'off' ? ' Sending is off, so nothing would go.' : '') + '<div class="w369dm" style="margin-top:8px" data-w198skip>' + E(clip(t.match.dm_text, 300)) + '</div></div>'
      : '<p class="w369note gold" style="margin:10px 0 0" id="w369tryres">No flow answers this comment.</p>';
    var tryCard = '<div class="card"><h3 style="margin:0 0 4px">Try a comment</h3><p class="muted" style="margin:0 0 10px;font-size:13px">Type what someone might comment to see which flow would answer. Nothing is sent.</p>' +
      '<div class="w369try"><input type="text" data-w369try maxlength="300" aria-label="A comment to try" placeholder="Basket please!" value="' + E(M369.tryText || '') + '"><a class="btn225" data-w369trygo="1"' + (M369.busy.tryit ? ' disabled' : '') + '>' + (M369.busy.tryit ? 'Checking…' : 'Check') + '</a></div>' + tryOut + '</div>';
    var runs = M369.runs.slice(0, 40).map(function (r) {
      var f = flowById369(r.flow_id), s = RST[r.status] || [r.status, ''];
      return '<div class="w369run"><span class="when muted">' + E(ago(r.created_at)) + '</span><span><b>' + (r.author_handle ? '@' + E(r.author_handle) : 'Someone') + '</b> commented “' + E(r.keyword || '') + '”' + (f ? ' <span class="muted">· ' + E(f.name) + '</span>' : '') + (r.public_replied ? ' <span class="muted">· public reply posted</span>' : '') + '</span><span class="pill ' + s[1] + '">' + s[0] + '</span>' +
        (r.error ? '<span class="why">' + E(clip(r.error, 220)) + '</span>' : '') + '</div>';
    }).join('');
    var activity = '<div class="card"><h3 style="margin:0 0 4px">What happened<span class="sp"></span><a class="btn225 sm" data-w369scan="1"' + (M369.busy.scan ? ' disabled' : '') + '>' + I('refresh') + ' ' + (M369.busy.scan ? 'Checking…' : 'Check now') + '</a></h3>' +
      (runs || '<div class="empty">Nothing yet. Each comment that matched a keyword shows here, with whether the message went.</div>') + '</div>';
    var note = '<p class="muted" style="margin:10px 2px 0;font-size:12px">Instagram’s rules: one direct message per comment, within 7 days of it, and only to someone who commented. Say in the caption that commenting the keyword gets them a message, so nobody is surprised. If they answer, the conversation continues in Messages for 24 hours. The same person gets a flow’s message once a day at most.</p>';
    return head + limit + sending + editor369() + list + tryCard + activity + note;
  }

  function blank369() { return { id: null, name: '', keywords: '', match: 'word', media_external_id: '', media_label: '', dm_text: '', public_reply: '' }; }
  function readForm369() {
    var e = M369.edit; if (!e) return null;
    document.querySelectorAll('#w225host [data-w369f]').forEach(function (el) { e[el.getAttribute('data-w369f')] = el.value; });
    var p = igPosts369().filter(function (x) { return String(x.external_id) === String(e.media_external_id || ''); })[0];
    if (p) e.media_label = clip(p.caption || 'a post with no caption', 80); else if (!e.media_external_id) e.media_label = '';
    return e;
  }
  async function save369() {
    var e = readForm369(); if (!e || M369.busy.save) return;
    var keys = String(e.keywords || '').split(/[,;\n]+/).map(function (k) { return k.trim(); }).filter(Boolean);
    if (!String(e.name || '').trim()) { toastS('Give the flow a name'); return; }
    if (!keys.length) { toastS('Add at least one keyword'); return; }
    if (String(e.dm_text || '').trim().length < 5) { toastS('Write the message people receive'); return; }
    M369.busy.save = true; paint();
    try {
      var r = await db.rpc('wa369_flow_save', { p: { id: e.id || null, name: e.name, keywords: keys, match: e.match || 'word', media_external_id: e.media_external_id || null, media_label: e.media_label || null, dm_text: e.dm_text, public_reply: e.public_reply || null } });
      if (r.error) throw r.error;
      M369.edit = null; toastS(e.id ? 'Flow saved' : 'Flow saved. It is off until a marketing lead or an admin turns it on.');
      await load369(true);
    } catch (x) { toastS(x.message || String(x)); }
    M369.busy.save = false; paint();
  }
  async function setOn369(id, on) {
    M369.busy['f' + id] = true; paint();
    try {
      var r = await db.rpc('wa369_flow_set', { p_id: Number(id), p_active: on }); if (r.error) throw r.error;
      toastS(on ? (M369.set.mode === 'off' ? 'The flow is on. Nothing goes out until Sending is on Test or Live.' : 'The flow is on') : 'The flow is paused');
      await load369(true);
    } catch (x) { toastS(x.message || String(x)); }
    delete M369.busy['f' + id]; paint();
  }
  async function archive369(id) {
    var f = flowById369(id); if (!f) return;
    if (!window.confirm('Remove “' + f.name + '”? It stops answering comments. Its history is kept.')) return;
    try { var r = await db.rpc('wa369_flow_archive', { p_id: Number(id) }); if (r.error) throw r.error; toastS('Flow removed'); if (M369.edit && String(M369.edit.id) === String(id)) M369.edit = null; await load369(true); }
    catch (x) { toastS(x.message || String(x)); }
    paint();
  }
  function handles369() { var inp = document.querySelector('#w225host [data-w369handles]'); var v = inp ? inp.value : (M369.handles || ''); return String(v || '').split(/[\s,;]+/).map(function (h) { return h.replace(/^@/, '').trim(); }).filter(Boolean); }
  async function mode369(mode, withHandles) {
    if (M369.busy.mode) return;
    if (mode === 'live' && M369.set.mode !== 'live' && !window.confirm('Turn Sending to Live? Every comment with a keyword of a flow that is on gets its message at once.')) return;
    if (mode === 'test' && !handles369().length && !(M369.set.test_handles || []).length) { toastS('Add a test Instagram account first, then choose Test'); return; }
    M369.busy.mode = true; paint();
    try {
      var args = { p_mode: mode, p_handles: null, p_cap: null }; if (withHandles || mode === 'test') args.p_handles = handles369();
      var r = await db.rpc('wa369_flows_mode', args); if (r.error) throw r.error;
      M369.handles = null; toastS(withHandles && mode === M369.set.mode ? 'Test accounts saved' : 'Sending is ' + MODE369[mode][0].toLowerCase());
      await load369(true);
    } catch (x) { toastS(x.message || String(x)); }
    M369.busy.mode = false; paint();
  }
  async function try369() {
    var inp = document.querySelector('#w225host [data-w369try]'); M369.tryText = inp ? inp.value : M369.tryText;
    if (!String(M369.tryText || '').trim()) { toastS('Type a comment first'); return; }
    M369.busy.tryit = true; paint();
    try { M369.tryRes = await fn('social-flows', { action: 'try', text: M369.tryText }); }
    catch (x) { M369.tryRes = { error: x.message || String(x) }; }
    M369.busy.tryit = false; paint();
  }
  async function scan369() {
    if (M369.busy.scan) return; M369.busy.scan = true; paint();
    try {
      var r = await fn('social-flows', { action: 'scan' });
      var n = 0; Object.keys((r && r.results) || {}).forEach(function (k) { if (k === 'sent') n += r.results[k]; });
      toastS(r && r.mode === 'off' ? 'Sending is off: nothing to check' : (n ? n + (n === 1 ? ' message sent' : ' messages sent') : 'Checked: nothing new'));
    } catch (x) { toastS('Could not check: ' + (x.message || x)); }
    M369.busy.scan = false; await load369(true); paint();
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!inApp(t)) return;
    var el = t.closest('[data-w369new],[data-w369edit],[data-w369save],[data-w369cancel],[data-w369on],[data-w369arch],[data-w369mode],[data-w369hsave],[data-w369trygo],[data-w369scan]'); if (!el) return;
    if (el.hasAttribute('disabled')) { e.preventDefault(); return; }
    var x;
    if (el.hasAttribute('data-w369new')) { M369.edit = blank369(); paint(); var n0 = document.getElementById('w369name'); if (n0) n0.focus(); return; }
    if ((x = el.getAttribute('data-w369edit'))) { var f = flowById369(x); if (!f) return; M369.edit = { id: f.id, name: f.name, keywords: (f.keywords || []).join(', '), match: f.match, media_external_id: f.media_external_id || '', media_label: f.media_label || '', dm_text: f.dm_text, public_reply: f.public_reply || '' }; paint(); var ed = document.getElementById('w369editor'); if (ed && ed.scrollIntoView) ed.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (el.hasAttribute('data-w369save')) { save369(); return; }
    if (el.hasAttribute('data-w369cancel')) { M369.edit = null; paint(); return; }
    if ((x = el.getAttribute('data-w369on'))) { var p = x.split('|'); setOn369(p[0], p[1] === '1'); return; }
    if ((x = el.getAttribute('data-w369arch'))) { archive369(x); return; }
    if ((x = el.getAttribute('data-w369mode'))) { if (x !== M369.set.mode) mode369(x, false); return; }
    if (el.hasAttribute('data-w369hsave')) { mode369(M369.set.mode, true); return; }
    if (el.hasAttribute('data-w369trygo')) { try369(); return; }
    if (el.hasAttribute('data-w369scan')) { scan369(); return; }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!inApp(t) || !t.matches) return;
    if (t.matches('[data-w369f]')) { if (M369.edit) M369.edit[t.getAttribute('data-w369f')] = t.value; if (t.id === 'w369dm') { var cEl = document.getElementById('w369count'); if (cEl) cEl.textContent = t.value.length + ' of 900'; } return; }
    if (t.matches('[data-w369handles]')) { M369.handles = t.value; return; }
    if (t.matches('[data-w369try]')) { M369.tryText = t.value; return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!inApp(t) || !t.matches) return;
    if (t.matches('[data-w369f]')) { if (M369.edit) M369.edit[t.getAttribute('data-w369f')] = t.value; return; }
    if (t.matches('[data-w369link]')) {
      if (!t.value || !M369.edit) return;
      var ta = document.getElementById('w369dm'), cur = ta ? ta.value : (M369.edit.dm_text || ''), add = shortUrl(t.value);
      var next = (cur && !/\s$/.test(cur) ? cur + ' ' : cur) + add; if (next.length > 900) { toastS('The message would pass 900 characters'); t.value = ''; return; }
      M369.edit.dm_text = next; if (ta) { ta.value = next; var cEl = document.getElementById('w369count'); if (cEl) cEl.textContent = next.length + ' of 900'; } t.value = ''; return;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return; var i = e.target && e.target.closest && e.target.closest('#w225host [data-w369try]'); if (!i) return;
    e.preventDefault(); try369();
  });
