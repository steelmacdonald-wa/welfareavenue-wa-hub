-- 06/12/26 - wave368: each person's page and forms on the Itinerary tab, and the forms listed on the volunteer's page (release).
-- A good run ends with index.html at 0f7dff3ae3182af4dbba4768b26fea81 and c/index.html at a4a35d5a802be60c690736a2d1f707bf. It changes only site_files ('c/index.html' and 'index.html'),
-- logs two change_log rows and asks host-sync to publish. Run it as one transaction: a failed check changes nothing.
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wc368_0$  function teaserHtml() {
$wc368_0$,
          $wc368_1$  /* ---------- wave368 (06/12/26): the forms for this person's role, in one list ----------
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
$wc368_1$],
    array[$wc368_2$        + teaserHtml() + tallyHtml() + talkHtml() + (S.inv && S.inv.open ? invHtml() : '') + spotHtml()$wc368_2$,
          $wc368_3$        + teaserHtml() + formsHtml() + tallyHtml() + talkHtml() + (S.inv && S.inv.open ? invHtml() : '') + spotHtml()$wc368_3$],
    array[$wc368_4$    h += '</div><footer class="ifoot" style="'$wc368_4$,
          $wc368_5$    h += formsBook();   /* wave368 */
    h += '</div><footer class="ifoot" style="'$wc368_5$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'c/index.html';
  v_md5 := md5(v);
  if v_md5 = 'a4a35d5a802be60c690736a2d1f707bf' then raise notice 'c/index.html is already released, left as it is.'; return; end if;
  if v_md5 <> '264a878642b25da276e467ef53d41859' then raise exception 'Nothing was changed: the live c/index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    -- a paste on Windows turns line ends into CR LF; the pages hold LF only
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of c/index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> 'a4a35d5a802be60c690736a2d1f707bf' or octet_length(v) <> 218129 then raise exception 'Nothing was changed: the edited c/index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in c/index.html.'; end if;
  len := length(v); chunk := ceil(len / 1.0);
  for i in 1 .. 1 loop
    update public.site_files set content = substr(v, pos, case when i = 1 then len else chunk end), updated_at = now() where path = 'c/index.html' and part = i;
    if not found then raise exception 'site_files part % of c/index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'c/index.html';
  if v_md5 <> 'a4a35d5a802be60c690736a2d1f707bf' then raise exception 'post-check failed for c/index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'c/index.html', 'wave368 release', '264a878642b25da276e467ef53d41859', 'a4a35d5a802be60c690736a2d1f707bf', 'Claude (for Steel, 06/12/26)');
end $rel$;
do $rel$
declare
  v text; v_md5 text; n int; i int; chunk int; pos int := 1; len int; o text; nw text;
  edits text[][] := array[
    array[$wi368_0$  var AGE = { child: 'Child', youth: 'Youth', adult: 'Adult', senior: 'Senior', unknown: 'Not noted' };$wi368_0$,
          $wi368_1$  var AGE = { child: 'Child (0-12)', youth: 'Teen (13-19)', young_adult: 'Young adult (20-29)', adult: 'Adult', senior: 'Senior (60+)', unknown: 'Not noted' };   /* wave368: the Tracking form's bands; Adult was 20-59 until 06/12/26, 30-59 since */$wi368_1$],
    array[$wi368_2$  setTimeout(fold, 700);
})();
</script>
</body>$wi368_2$,
          $wi368_3$  setTimeout(fold, 700);
})();
/* =====================================================================
   WA v368 (06/12/26): each person's page and forms, on the serving's Itinerary tab.
   Steel (06/12/26), after the Program Leaders meeting of 03/12/26 with Shima: "The volunteer manager should be able to show what
   each person's confirmation link looks like. Once they confirm they should have all their details on the itinerary show up and
   the volunteers depending on their position should have the necessary surveys to fill in [...] easily editable via the program
   builder app and visible on the itinerary page of the volunteer manager event page."
   - Itinerary tab, first card: every person on the serving with the forms their role gets (the database's own rules:
     pb_may_count, pb_may_talk), See their page and See their itinerary (their link with ?test=1: a preview, nothing is saved)
     and Copy their link. Their page cannot be framed (the site's headers), so the preview opens in a new tab.
   - Under it, the four forms of the serving, who fills each, the links to a form on its own (pb_links_for, made on a click)
     and the way into Program Builder, Forms, where the questions are edited.
   Reads wa368_people (staff; links only for people who may message volunteers). No timers beyond the card's own check.
   ===================================================================== */
(function () {
  if (window.w368) return;
  var ST = { d: {}, at: {}, busy: {}, links: {}, lbusy: false, all: {} };
  var ROLE = { team_leader: 'Team leader', cook: 'Cook', driver: 'Driver', server: 'Server', dishwasher: 'Dishwasher', photographer: 'Photographer', community_debrief: 'Community lead', community_talker: 'Community lead' };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(m) { if (typeof toast === 'function') toast(m); }
  function evId() { var m = String(location.hash || '').match(/^#volunteering\/e\/(\d+)/); return m ? m[1] : null; }
  function roleName(k) { return ROLE[k] || (k ? String(k).charAt(0).toUpperCase() + String(k).slice(1).replace(/_/g, ' ') : 'Volunteer'); }
  function isLead(p) { return p.role === 'community_debrief' || p.role === 'community_talker'; }
  function formsOf(p) {
    var f = [];
    if (p.count) f.push('The count');
    if (p.talk) f.push('Conversations');
    if (p.check) f.push('Storage check');
    f.push(isLead(p) ? 'Community lead debrief' : 'Volunteer survey');
    return f;
  }
  function css() {
    if (document.getElementById('w368css')) return;
    var st = document.createElement('style'); st.id = 'w368css';
    st.textContent = '#w368card{padding:16px;margin:0 0 16px;}#w368card h4{margin:0 0 4px;font-size:18px;color:#103f39;}#w368card .w368p{margin:0 0 12px;font-size:13.5px;line-height:1.45;color:#585B57;max-width:70ch;}'
      + '#w368card .w368r{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 0;border-top:1px solid rgba(16,63,57,.1);}'
      + '#w368card .w368n{flex:1 1 220px;min-width:0;}#w368card .w368n b{display:block;font-size:14.5px;color:#1F201E;overflow-wrap:anywhere;}#w368card .w368n span{display:block;font-size:12.5px;color:#585B57;}'
      + '#w368card .w368f{flex:2 1 260px;display:flex;flex-wrap:wrap;gap:6px;}#w368card .w368c{display:inline-block;padding:3px 9px;border-radius:999px;background:rgba(16,63,57,.07);font-size:12px;font-weight:600;color:#103f39;white-space:nowrap;}'
      + '#w368card .w368c.gold{background:rgba(220,165,39,.2);}#w368card .w368a{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:6px;}'
      + '#w368card .w368b{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(16,63,57,.25);background:#FFFAF2;font:inherit;font-size:12.5px;font-weight:600;color:#103f39;text-decoration:none;cursor:pointer;}'
      + '#w368card .w368b:hover{background:rgba(16,63,57,.05);}#w368card .w368b.gold{background:#dca527;border-color:#dca527;color:#1F201E;}#w368card .w368m{font-size:12.5px;color:#585B57;}'
      + '#w368card .w368h{margin:16px 0 2px;font-size:11.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#6d6a60;}'
      + '@media (max-width:640px){#w368card .w368a{flex:1 1 100%;}}';
    document.head.appendChild(st);
  }
  function load(id, force) {
    if (ST.busy[id]) return;
    if (!force && ST.d[id] !== undefined && Date.now() - (ST.at[id] || 0) < 60000) return;
    ST.busy[id] = true;
    try {
      db.rpc('wa368_people', { p_event: Number(id) }).then(function (r) {
        ST.busy[id] = false; ST.at[id] = Date.now();
        ST.d[id] = (r && !r.error && r.data) ? r.data : (ST.d[id] || { err: true });
        paint();
      }, function () { ST.busy[id] = false; ST.at[id] = Date.now(); if (ST.d[id] === undefined) ST.d[id] = { err: true }; paint(); });
    } catch (e) { ST.busy[id] = false; ST.at[id] = Date.now(); ST.d[id] = { err: true }; }
  }
  function personRow(p) {
    var h = '<div class="w368r"><div class="w368n"><b data-w198skip>' + E(p.name || 'Volunteer') + '</b><span>' + E(roleName(p.role)) + ' · ' + (p.confirmed ? 'Confirmed' : 'Not confirmed yet') + '</span></div>'
      + '<div class="w368f">' + formsOf(p).map(function (f) { return '<span class="w368c">' + E(f) + '</span>'; }).join('') + '</div><div class="w368a">';
    if (p.link) {
      h += '<a class="w368b gold" href="' + E(p.link) + '?test=1" target="_blank" rel="noopener" title="Opens their page as a preview: nothing you tap is saved">See their page</a>'
        + '<a class="w368b" href="' + E(p.link) + '?test=1&amp;it=1" target="_blank" rel="noopener" title="Their itinerary, as a preview. It fills in once the serving\'s itinerary is ready">See their itinerary</a>'
        + '<button type="button" class="w368b" data-w368copy="' + E(p.link) + '">Copy their link</button>';
    } else h += '<span class="w368m">No link yet: make it under Messages</span>';
    return h + '</div></div>';
  }
  function html(id) {
    var d = ST.d[id];
    var h = '<h4>Each person’s page and forms</h4><p class="w368p">One link per volunteer. They confirm on it, then it shows their details, their itinerary and the forms for their role. '
      + 'See their page opens it as a preview: nothing you tap is saved.</p>';
    if (d === undefined) return h + '<p class="w368m">Loading…</p>';
    if (!d || d.err) return h + '<p class="w368m">The list could not load. Open the tab again in a moment.</p>';
    var ppl = d.people || [], show = ST.all[id] ? ppl : ppl.slice(0, 12);
    if (!ppl.length) h += '<p class="w368m">Nobody is on this serving yet.</p>';
    else if (!d.can) h += '<p class="w368m">The links show for people who can message volunteers. The forms each role gets are listed below.</p>';
    h += show.map(personRow).join('');
    if (ppl.length > show.length) h += '<div class="w368r"><button type="button" class="w368b" data-w368all="1">Show all ' + ppl.length + '</button></div>';
    var L = ST.links[id];
    h += '<p class="w368h">The forms on this serving</p>'
      + '<div class="w368r"><div class="w368n"><b>The count</b><span>The team leader, or the community lead given the count, during the serving</span></div><div class="w368a">' + (L && L.count ? '<button type="button" class="w368b" data-w368copy="' + E(L.count) + '">Copy the form’s link</button>' : '') + '</div></div>'
      + '<div class="w368r"><div class="w368n"><b>Conversations</b><span>Community leads, after each conversation</span></div><div class="w368a">' + (L && L.talk ? '<button type="button" class="w368b" data-w368copy="' + E(L.talk) + '">Copy the form’s link</button>' : '') + '</div></div>'
      + '<div class="w368r"><div class="w368n"><b>Community lead debrief</b><span>Community leads, on their own page after the serving</span></div></div>'
      + '<div class="w368r"><div class="w368n"><b>Volunteer survey</b><span>Every other volunteer, on their own page an hour after the serving starts</span></div></div>'
      + '<div class="w368r"><div class="w368a">' + (L ? '' : '<button type="button" class="w368b" data-w368links="1"' + (ST.lbusy ? ' disabled' : '') + '>Get the links to share a form on its own</button>')
      + '<a class="w368b" href="#programs/forms">' + (d.edit ? 'Edit the questions in Program Builder' : 'See the questions in Program Builder') + '</a></div></div>';
    return h;
  }
  function paint() {
    var id = evId(); if (!id) return;
    var root = document.getElementById('w119'); if (!root || root.getAttribute('data-w307tab') !== 'day') return;
    var b = root.querySelector('#w191stages .w191stage[data-stage="day_of"] > .b') || root.querySelector('#w191stages .w191stage[data-stage="prepare"] > .b'); if (!b) return;
    css();
    var card = b.querySelector(':scope > #w368card');
    if (!card) { card = document.createElement('div'); card.id = 'w368card'; card.className = 'cardy'; b.insertBefore(card, b.firstChild); }
    load(id, false);
    var h = html(id); if (card.__h !== h) { card.__h = h; card.innerHTML = h; }
  }
  function copy(t) {
    var ok = function () { say('Link copied'); }, no = function () { say('Could not copy: select it and copy it yourself'); };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(ok, no); return; }
    try { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var done = document.execCommand('copy'); ta.remove(); if (done) ok(); else no(); } catch (e) { no(); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#w368card [data-w368copy],#w368card [data-w368all],#w368card [data-w368links]') : null; if (!b) return;
    var id = evId(); if (!id) return;
    if (b.hasAttribute('data-w368copy')) { e.preventDefault(); copy(b.getAttribute('data-w368copy')); return; }
    if (b.hasAttribute('data-w368all')) { e.preventDefault(); ST.all[id] = true; paint(); return; }
    if (b.hasAttribute('data-w368links')) {
      e.preventDefault(); if (ST.lbusy) return; ST.lbusy = true; paint();
      db.rpc('pb_links_for', { p_event: Number(id) }).then(function (r) {
        ST.lbusy = false;
        if (r && !r.error && r.data) ST.links[id] = r.data; else say('Could not make the links: ' + String((r && r.error && r.error.message) || 'try again').slice(0, 140));
        paint();
      }, function () { ST.lbusy = false; say('Could not make the links: try again'); paint(); });
    }
  });
  setInterval(paint, 1200);
  window.w368 = { paint: paint, state: function () { return ST; }, formsOf: formsOf };
})();
</script>
</body>$wi368_3$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '0f7dff3ae3182af4dbba4768b26fea81' then raise notice 'index.html is already released, left as it is.'; return; end if;
  if v_md5 <> 'f95060ef6dd70715952ede0acb8cd0b1' then raise exception 'Nothing was changed: the live index.html is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    -- a paste on Windows turns line ends into CR LF; the pages hold LF only
    o := replace(edits[i][1], chr(13), ''); nw := replace(edits[i][2], chr(13), '');
    n := (length(v) - length(replace(v, o, ''))) / length(o);
    if n <> 1 then raise exception 'Nothing was changed: edit % of index.html matches % places.', i, n; end if;
    v := replace(v, o, nw);
  end loop;
  if md5(v) <> '0f7dff3ae3182af4dbba4768b26fea81' or octet_length(v) <> 9521155 then raise exception 'Nothing was changed: the edited index.html does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch in index.html.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % of index.html not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '0f7dff3ae3182af4dbba4768b26fea81' then raise exception 'post-check failed for index.html: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave368 release', 'f95060ef6dd70715952ede0acb8cd0b1', '0f7dff3ae3182af4dbba4768b26fea81', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'index.html') as live_md5, (select md5(string_agg(content, '' order by part)) from public.site_files where path = 'c/index.html') as c_md5;
