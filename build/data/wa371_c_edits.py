# wave371 (07/12/26): the volunteer's page shows one form at a time (Steel: "the community leads page is quite messy.
# It's very long and has many surveys please find a way to make it mobile friendly"). When a person has two or more
# forms open, the list Your forms for this serving becomes the switch: one form is open under it, the others are folded.
# Nothing about the forms themselves changes, and what was typed stays when a form is folded (it is hidden, not redrawn).
EDITS = [
  # the fold rules, in the list's own stylesheet
  ("      st.textContent = '.f368{display:flex;",
   "      st.textContent = '#app[data-fold] #tally,#app[data-fold] #talk,#app[data-fold] #inv,#app[data-fold] #survey{display:none}#app[data-fold=\"tally\"] #tally,#app[data-fold=\"talk\"] #talk,#app[data-fold=\"inv\"] #inv,#app[data-fold=\"survey\"] #survey{display:block}.f368.cur b{color:#1F201E}.f368.cur{box-shadow:inset 3px 0 0 #DCA527;padding-left:12px}.f368 button.sec368{background:#FFFAF2;color:#103F39;box-shadow:inset 0 0 0 1px rgba(16,63,57,.3)}.f368{display:flex;"),
  # each row knows whether its form is the open one
  ("      return '<div class=\"f368' + (i ? '' : ' first') + '\"><div><b>' + E(f.t) + '</b><span>' + E(f.p) + '</span></div>'\n        + (f.on ? '<button type=\"button\" data-f368=\"' + f.id + '\">' + E(f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '</button>'",
   "      var cur = !!(S.foldOn && S.fold === f.id);\n      return '<div class=\"f368' + (i ? '' : ' first') + (cur ? ' cur' : '') + '\" data-f368row=\"' + f.id + '\"><div><b>' + E(f.t) + '</b><span>' + E(f.p) + '</span></div>'\n        + (f.on ? '<button type=\"button\" data-f368=\"' + f.id + '\" data-f368l=\"' + E(f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '\"' + (cur ? ' class=\"sec368\" aria-expanded=\"true\"' : '') + '>' + E(cur ? (fr ? 'Fermer' : 'Close') : f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '</button>'"),
  # the list decides the fold before it draws
  ("  function formsHtml() {\n    var rows = ''; try { rows = formsRows(); } catch (e) { rows = ''; }",
   "  function foldSet() {\n    var L = formsList().filter(function (f) { return f.on; });\n    S.foldOn = L.length >= 2;\n    if (!S.foldOn) { app.removeAttribute('data-fold'); return; }\n    if (S.fold === undefined || (S.fold && !L.some(function (f) { return f.id === S.fold; }))) S.fold = L[0].id;   /* the first one, open */\n    app.setAttribute('data-fold', S.fold || 'none');\n  }\n  function formsHtml() {\n    var rows = ''; try { foldSet(); rows = formsRows(); } catch (e) { rows = ''; app.removeAttribute('data-fold'); }"),
  # a tap opens that form and folds the others, without redrawing anything
  ("    if (S.view === 'it') showView('page');\n    setTimeout(function () { var el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);",
   "    var wasIt = S.view === 'it'; if (wasIt) showView('page');\n    if (S.foldOn) {\n      S.fold = (S.fold === id && !wasIt) ? '' : id;\n      app.setAttribute('data-fold', S.fold || 'none');\n      var fr = S.lang === 'fr';\n      Array.prototype.forEach.call(document.querySelectorAll('[data-f368row]'), function (row) {\n        var on = row.getAttribute('data-f368row') === S.fold, bt = row.querySelector('[data-f368]');\n        row.classList.toggle('cur', on);\n        if (bt) { bt.classList.toggle('sec368', on); bt.textContent = on ? (fr ? 'Fermer' : 'Close') : (bt.getAttribute('data-f368l') || 'Open'); if (on) bt.setAttribute('aria-expanded', 'true'); else bt.removeAttribute('aria-expanded'); }\n      });\n      if (!S.fold) return;\n    }\n    setTimeout(function () { var el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);"),
  # on the day, the list leads the page too
  ("spotHtml() + tallyHtml() + talkHtml() + invHtml() + surveyHtml() + teaserHtml() + linksHtml() + callHtml();",
   "spotHtml() + formsHtml() + tallyHtml() + talkHtml() + invHtml() + surveyHtml() + teaserHtml() + linksHtml() + callHtml();"),
]
