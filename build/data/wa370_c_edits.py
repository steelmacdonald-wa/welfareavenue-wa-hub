# wave370: the volunteer survey on a serving's shared link (c/index.html). Each old string must match exactly once.
NEW = r'''  /* ---------- wave370 (07/12/26): the survey on one link per serving ----------
     Steel: one link the team can post in the WhatsApp group; whoever is on the serving taps their name and answers the
     survey for their role. Their answer lands on their own spot (pb_link_survey_submit); one already in is never shown. */
  function surveyLinkPaint(I, fr) {
    var dayTxt = ''; try { dayTxt = I.day ? day(I.day) : ''; } catch (e) { dayTxt = String(I.day || ''); }
    var h = '<h2>' + E(fr ? 'Comment ça s’est passé?' : 'How did it go?') + '</h2><div class="rule"></div><p style="margin:0 0 4px">' + E(dayTxt) + (I.city ? ' · ' + E(I.city) : '') + '</p>';
    var ppl = I.people || [], me = null; ppl.forEach(function (p) { if (String(p.id) === String(S.fl.who || '')) me = p; });
    if (S.d && S.d.survey && S.d.survey.submitted_at) S.fl.done = true;   /* sent: thank them; the shared link never reopens an answer */
    if (!I.open) h += '<div class="banner info">' + E(fr ? 'Le sondage ouvre une heure après le début du service et reste ouvert deux semaines.' : 'The survey opens an hour after the serving starts, and stays open for two weeks.') + '</div>';
    else if (!me) {
      h += '<p style="margin:14px 0 10px;font-weight:700">' + E(fr ? 'Touchez votre nom' : 'Tap your name') + '</p><div style="display:flex;flex-wrap:wrap;gap:8px">'
        + ppl.map(function (p) { return '<button type="button" data-flwho="' + E(p.id) + '"' + (p.done ? ' disabled' : '') + ' style="width:auto;min-height:44px;margin:0;padding:0 16px;border-radius:999px;border:1px solid rgba(16,63,57,.3);background:#FFFAF2;color:#103F39;font:inherit;font-weight:600;font-size:15px;' + (p.done ? 'opacity:.5' : 'cursor:pointer') + '">' + E(p.name) + (p.done ? ' ✓' : '') + '</button>'; }).join('')
        + '</div><p class="m" style="margin-top:14px">' + E(fr ? 'Votre nom n’y est pas? Écrivez à l’équipe : ' : 'Not on the list? Text the team: ') + '<a href="sms:' + OPS_TEL + '">' + OPS + '</a></p>';
    } else if (S.fl.done) {
      h += '<div class="banner ok">' + E(fr ? 'Merci, ' + me.name + ' : votre sondage est déjà reçu.' : 'Thank you, ' + me.name + ': your survey is already in.') + '</div><p><button type="button" data-flwho="0" style="width:auto;background:none;border:0;padding:0;color:#103F39;text-decoration:underline;font:inherit;cursor:pointer">' + E(fr ? 'Ce n’est pas vous?' : 'Not you?') + '</button></p>';
    } else {
      h += '<p style="margin:14px 0 0">' + E(fr ? 'Vous répondez en tant que ' : 'Answering as ') + '<b>' + E(me.name) + '</b> · <button type="button" data-flwho="0" style="width:auto;background:none;border:0;padding:0;color:#103F39;text-decoration:underline;font:inherit;cursor:pointer">' + E(fr ? 'Ce n’est pas vous?' : 'Not you?') + '</button></p>'
        + (S.d && S.d.survey ? surveyHtml() : '<p class="m">' + E(fr ? 'Un instant…' : 'One moment…') + '</p>');
    }
    app.innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-flwho]') : null; if (!b || !S.fl || !S.fl.info || S.fl.info.kind !== 'survey') return;
    e.preventDefault();
    var id = b.getAttribute('data-flwho');
    S.fl.who = id === '0' ? '' : id; S.fl.done = false; S.sv = null; S.svEdit = false; S.d = { first: '', role: '' };
    paint(); if (!S.fl.who) return;
    rpc('pb_link_survey_get', { p_code: S.fl.code, p_roster: Number(id) }).then(function (r) {
      if (!S.fl || String(S.fl.who) !== String(id)) return;
      if (!r.ok || !r.body) { S.fl.who = ''; paint(); return; }
      if (r.body.done) { S.fl.done = true; paint(); return; }
      S.d = { first: '', role: r.body.role || '', survey: r.body.survey }; paint();
    });
  });
  function formPaint() {
'''
EDITS = [
  ("    if (fn === 'pb_link_get') return [fn, body];\n",
   "    if (fn === 'pb_link_get' || fn === 'pb_link_survey_get') return [fn, body];\n    if (fn === 'volunteer_survey_submit') return ['pb_link_survey_submit', { p_code: c, p_roster: Number(S.fl.who) || 0, p: (body && body.p) || {} }];   /* wave370 */\n"),
  ("      if (r.body.kind === 'count') tallyLoad(); else talkLoad();\n",
   "      if (r.body.kind === 'survey') return;   /* wave370: nothing to load until they tap their name */\n      if (r.body.kind === 'count') tallyLoad(); else talkLoad();\n"),
  ("  function formPaint() {\n", NEW),
  ("    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';\n    var nmEl = document.getElementById('flName')",
   "    var I = (S.fl && S.fl.info) || {}, fr = S.lang === 'fr';\n    if (I.kind === 'survey') { surveyLinkPaint(I, fr); return; }   /* wave370 */\n    var nmEl = document.getElementById('flName')"),
]
