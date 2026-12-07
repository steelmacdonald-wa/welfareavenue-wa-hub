# wave368: the edits to the live volunteer page (c/index.html). Each old string must match exactly once.
NEW_FN = r'''  /* ---------- wave368 (06/12/26): the forms for this person's role, in one list ----------
     Steel, after the Program Leaders meeting of 03/12/26 with Shima: once a volunteer confirms, their link shows their details,
     their itinerary and "depending on their position [...] the necessary surveys to fill in". The confirmed page and the
     itinerary list the forms this person fills (the count and Conversations for the people the database gives them to, the
     team leader's storage check, the debrief or the survey), each with Open once it is time, or when it opens. */
  function formsList() {
    var d = S.d || {}, fr = S.lang === 'fr', role = String(d.role || '').toLowerCase(), L = [];
    if (d.cancelled || d.state === 'declined') return L;
    var lead = role === 'community_debrief' || role === 'community_talker';
    var soon = fr ? 'Ouvre une heure avant le début du service' : 'Opens an hour before the serving starts';
    if (S.tal) L.push({ id: 'tally', t: fr ? 'Le décompte' : 'The count', p: fr ? 'Un choix par personne servie, pendant le service.' : 'One tap for each person we serve, during the serving.', on: tallyShow(), w: soon });
    if (S.tk && (S.tk.mine_form || S.tk.can_share)) L.push({ id: 'talk', t: 'Conversations', p: fr ? 'Après chaque conversation : ce que les gens vous disent.' : 'After each conversation: what people tell you.', on: talkShow(), w: soon });
    if (role === 'team_leader' && S.inv) L.push({ id: 'inv', t: fr ? 'La vérification de l’entrepôt' : 'The storage check', p: fr ? 'Ce qui manque ou est à remplacer, une fois le matériel rangé.' : 'What is missing or needs restocking, once the equipment is back.', on: !!(S.inv.open || S.test), w: fr ? 'Après le service' : 'After the serving' });
    var sv = d.survey || null;
    L.push({ id: 'survey', t: lead ? (fr ? 'Votre bilan de responsable communautaire' : 'Your community lead debrief') : (fr ? 'Votre sondage' : 'Your survey'),
      p: lead ? (fr ? 'Vêtements comptés, besoins entendus, le repas et le service.' : 'Clothing counted, needs heard, how the meal and the serving went.') : (fr ? 'Deux minutes sur votre expérience.' : 'Two minutes on how it went for you.'),
      on: !!(sv && (sv.open || S.test)), done: !!(sv && sv.submitted_at), w: fr ? 'Ouvre une heure après le début du service' : 'Opens an hour after the serving starts' });
    return L;
  }
  function formsRows() {
    var fr = S.lang === 'fr';
    if (!document.getElementById('f368css')) { var st = document.createElement('style'); st.id = 'f368css';
      st.textContent = '.f368{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid rgba(16,63,57,.12)}.f368.first{border-top:0}.f368 > div{min-width:0}.f368 b{display:block;font-size:16px;color:#103F39}.f368 span{display:block;font-size:14px;line-height:1.4;color:#585B57}.f368 button{flex:none;width:auto;min-height:44px;margin:0;padding:0 18px;border-radius:999px;border:0;background:#103F39;color:#FFFAF2;font:inherit;font-weight:700;font-size:15px;cursor:pointer;touch-action:manipulation}.f368 i{flex:none;max-width:46%;font-style:normal;font-size:13px;line-height:1.35;color:#585B57;text-align:right}@media print{.f368 button{display:none}}';
      document.head.appendChild(st); }
    return formsList().map(function (f, i) {
      return '<div class="f368' + (i ? '' : ' first') + '"><div><b>' + E(f.t) + '</b><span>' + E(f.p) + '</span></div>'
        + (f.on ? '<button type="button" data-f368="' + f.id + '">' + E(f.done ? (fr ? 'Revoir' : 'Review') : (fr ? 'Ouvrir' : 'Open')) + '</button>' : '<i>' + E(f.w) + '</i>') + '</div>';
    }).join('');
  }
  function formsHtml() {
    var rows = ''; try { rows = formsRows(); } catch (e) { rows = ''; }   /* a list of what is already on the page: never in its way */
    if (!rows) return '';
    var fr = S.lang === 'fr';
    return '<div class="sec" id="forms368"><h3 style="font-size:26px">' + E(fr ? 'Vos formulaires pour ce service' : 'Your forms for this serving') + '</h3><p class="m" style="margin:0 0 6px">' + E(fr ? 'Tout se remplit ici, sur cette page.' : 'Everything is filled in here, on this page.') + '</p>' + rows + '</div>';
  }
  function formsBook() {
    var rows = ''; try { rows = formsRows(); } catch (e) { rows = ''; }
    if (!rows) return '';
    var fr = S.lang === 'fr';
    return sec(fr ? 'Formulaires' : 'Forms', fr ? 'Vos formulaires pour ce service' : 'Your forms for this serving', rows, 'forms368');
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-f368]') : null; if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-f368');
    if (S.view === 'it') showView('page');
    setTimeout(function () { var el = document.getElementById(id); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  });
  function teaserHtml() {
'''
EDITS = [
  ("  function teaserHtml() {\n", NEW_FN),
  ("        + teaserHtml() + tallyHtml() + talkHtml() + (S.inv && S.inv.open ? invHtml() : '') + spotHtml()",
   "        + teaserHtml() + formsHtml() + tallyHtml() + talkHtml() + (S.inv && S.inv.open ? invHtml() : '') + spotHtml()"),
  ("    h += '</div><footer class=\"ifoot\" style=\"'",
   "    h += formsBook();   /* wave368 */\n    h += '</div><footer class=\"ifoot\" style=\"'"),
]
