-- 06/12/26 - wave367: the event page's Emails tab (UNDO, only if needed). Puts the page back as it was before the release; a good run ends with live_md5 428b7aeeed264971385f92c846888c73.
-- Run the whole file once in the Supabase SQL editor. It changes only site_files 'index.html', logs one change_log row
-- and asks host-sync to publish. It stops with "Nothing was changed" if the live page is not the one it expects.
do $rel$
declare
  v text; v_md5 text; e text[]; n int; i int; chunk int; pos int := 1; len int;
  edits text[][] := array[
    array[$w366_0$     reduced motion.
   wave367 (06/12/26, Steel: "a section where it shows emails sent out"): the Emails tab, for people with the CRM. The
   confirmation emails the event's forms send and the email campaigns linked to it, each counted (sent, opened,
   clicked, failed), never listed by person (wa367_event_emails; link kind 'email').$w366_0$,
          $w366_1$     reduced motion.$w366_1$],
    array[$w366_2$  function tabsFor(d) { return d && d.staff ? [['overview', 'Overview'], ['money', 'Money'], ['forms', 'Forms'], ['vols', 'Volunteers'], ['links', 'Links']].concat(d.crm ? [['emails', 'Emails']] : []).concat([['tasks', 'Tasks']]) : [['overview', 'Overview'], ['money', 'Money']]; }$w366_2$,
          $w366_3$  function tabsFor(d) { return d && d.staff ? [['overview', 'Overview'], ['money', 'Money'], ['forms', 'Forms'], ['vols', 'Volunteers'], ['links', 'Links'], ['tasks', 'Tasks']] : [['overview', 'Overview'], ['money', 'Money']]; }$w366_3$],
    array[$w366_4$  }
  function loadMail(force) {
    var id = S.id; if (!id) return Promise.resolve(null);
    if (!force && S.mail && S.mailId === id) return Promise.resolve(S.mail);
    if (S.mailBusy) return S.mailBusy;
    S.mailBusy = rpc('wa367_event_emails', { p_id: Number(id) }).then(function (d) { S.mailBusy = null; if (S.id === id) { S.mail = d || {}; S.mailId = id; } return d; }, function (e) { S.mailBusy = null; S.mail = { err: String(e.message || e) }; S.mailId = id; return null; });
    return S.mailBusy;
  }
  function mailChips(x) {
    var sent = Number(x.sent || 0), pct = function (n) { return sent ? ' (' + Math.round(Number(n || 0) / sent * 100) + '%)' : ''; };
    return '<span class="w366chip"><b>' + sent + '</b> sent</span><span class="w366chip"><b>' + Number(x.opened || 0) + '</b> opened' + pct(x.opened) + '</span><span class="w366chip"><b>' + Number(x.clicked || 0) + '</b> clicked' + pct(x.clicked) + '</span>'
      + (Number(x.failed) ? '<span class="w366chip" style="border-color:#8a2f22;color:#8a2f22"><b>' + Number(x.failed) + '</b> did not arrive</span>' : '');
  }
  function emailsHtml(f) {
    var M = S.mail && S.mailId === S.id ? S.mail : null, edit = canEdit();
    if (!M) return '<div class="w366box"><h3>Emails sent</h3><p>Loading the emails\u2026</p></div>';
    if (M.err) return '<div class="w366box"><h3>Emails sent</h3><p class="w366err">The emails could not be loaded: ' + E(M.err) + '</p></div>';
    var fm = M.forms || [], cs = M.campaigns || [];
    var total = fm.concat(cs).reduce(function (a, x) { return a + Number(x.sent || 0); }, 0);
    return '<div class="w366box"><h3>Emails sent<small>' + n1(total, '1 email', 'N emails') + ' \u00b7 counted, never listed by person</small></h3>'
      + '<p>Sent for this event and its campaigns: what its forms send by themselves when someone answers, and any email stamped with one of its campaigns.</p>'
      + (fm.length ? fm.map(function (x) {
        return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(x.name) + '</b><span data-w198skip>' + E(x.subject || '') + '</span><span>' + E((x.lang === 'fr' ? 'French' : 'English') + (x.last_at ? ' \u00b7 last sent ' + localDay(x.last_at) : '') + (Number(x.week) ? ' \u00b7 ' + x.week + ' this week' : '')) + '</span></span><span class="rt">' + mailChips(x) + '</span></div>';
      }).join('') : '<p><b>None yet.</b> A linked form sends one when its confirmation email is switched on in the CRM.</p>')
      + '<h3 style="margin-top:16px">Email campaigns</h3><p>Emails the team sent to a list for this event.</p>'
      + (cs.length ? cs.map(function (c) {
        return '<div class="w366row"><span class="tt"><b data-w198skip>' + E(c.name) + '</b><span data-w198skip>' + E(c.subject || '') + '</span><span>' + E(c.sent_at ? 'Sent ' + localDay(c.sent_at) : (c.status || 'draft')) + '</span></span><span class="rt">' + mailChips(c)
          + (edit ? '<button type="button" class="w366lnk" data-w366unlink="email:' + c.id + '">Unlink</button>' : '') + '</span></div>';
      }).join('') : '<p>No email campaign is linked to this event yet.</p>')
      + pickHtml('email', M.other, 'Link an email campaign', function (c) { return c.name + (c.sent_at ? ' (sent ' + localDay(c.sent_at) + ')' : ' (' + (c.status || 'draft') + ')'); })
      + '<div><a class="w366lnk" data-w124go="#crm/insights">Email insights in the CRM</a></div></div>';
  }
  function tasksHtml(f, tasks) {$w366_4$,
          $w366_5$  }
  function tasksHtml(f, tasks) {$w366_5$],
    array[$w366_6$    html += '<div data-w366body="' + S.tab + '">' + (S.tab === 'money' ? moneyHtml(f, d) : S.tab === 'forms' ? formsHtml(f, d) : S.tab === 'vols' ? volsHtml(f, d) : S.tab === 'links' ? linksHtml(f, d) : S.tab === 'emails' ? emailsHtml(f) : S.tab === 'tasks' ? tasksHtml(f, tasks) : overviewHtml(f, d, tasks)) + '</div>';$w366_6$,
          $w366_7$    html += '<div data-w366body="' + S.tab + '">' + (S.tab === 'money' ? moneyHtml(f, d) : S.tab === 'forms' ? formsHtml(f, d) : S.tab === 'vols' ? volsHtml(f, d) : S.tab === 'links' ? linksHtml(f, d) : S.tab === 'tasks' ? tasksHtml(f, tasks) : overviewHtml(f, d, tasks)) + '</div>';$w366_7$],
    array[$w366_8$        if (S.id !== id) { S.id = id; S.tab = 'overview'; S.peek = {}; S.d = null; S.err = ''; S.saving = ''; S.mail = null; }$w366_8$,
          $w366_9$        if (S.id !== id) { S.id = id; S.tab = 'overview'; S.peek = {}; S.d = null; S.err = ''; S.saving = ''; }$w366_9$],
    array[$w366_10$    rpc('wa366_link', { p_event: Number(S.id), p_kind: kind, p_ref: Number(ref), p_on: !!on }).then(function () { S.saving = ''; S.listAt = 0; if (kind === 'email') { S.mail = null; return loadMail(true).then(function () { return loadEvent(true); }); } return loadEvent(true); }, function (e) { S.saving = 'That did not save: ' + String(e.message || e); return loadEvent(true); }).then(repaint);$w366_10$,
          $w366_11$    rpc('wa366_link', { p_event: Number(S.id), p_kind: kind, p_ref: Number(ref), p_on: !!on }).then(function () { S.saving = ''; S.listAt = 0; return loadEvent(true); }, function (e) { S.saving = 'That did not save: ' + String(e.message || e); return loadEvent(true); }).then(repaint);$w366_11$],
    array[$w366_12$    if ((el = t.closest('[data-w366tab]'))) { S.tab = el.getAttribute('data-w366tab'); if (S.tab === 'emails' && !(S.mail && S.mailId === S.id)) loadMail(false).then(function () { if (S.tab === 'emails') repaint(); }); repaint(); var nb = host() && host().querySelector('[data-w366tab="' + S.tab + '"]'); if (nb) nb.focus(); return; }$w366_12$,
          $w366_13$    if ((el = t.closest('[data-w366tab]'))) { S.tab = el.getAttribute('data-w366tab'); repaint(); var nb = host() && host().querySelector('[data-w366tab="' + S.tab + '"]'); if (nb) nb.focus(); return; }$w366_13$]
  ];
begin
  select string_agg(content, '' order by part) into v from public.site_files where path = 'index.html';
  v_md5 := md5(v);
  if v_md5 = '428b7aeeed264971385f92c846888c73' then raise exception 'Nothing was changed: this has already been run.'; end if;
  if v_md5 <> 'f95060ef6dd70715952ede0acb8cd0b1' then raise exception 'Nothing was changed: the live page is not the one this file was built on (%).', v_md5; end if;
  for i in 1 .. array_length(edits, 1) loop
    n := (length(v) - length(replace(v, edits[i][1], ''))) / length(edits[i][1]);
    if n <> 1 then raise exception 'Nothing was changed: edit % matches % places.', i, n; end if;
    v := replace(v, edits[i][1], edits[i][2]);
  end loop;
  if md5(v) <> '428b7aeeed264971385f92c846888c73' or octet_length(v) <> 9506196 then raise exception 'Nothing was changed: the edited page does not match the tested build (%).', md5(v); end if;
  if right(v, 8) <> E'</html>\n' then raise exception 'Nothing was changed: tail mismatch.'; end if;
  len := length(v); chunk := ceil(len / 10.0);
  for i in 1 .. 10 loop
    update public.site_files set content = substr(v, pos, case when i = 10 then len else chunk end), updated_at = now() where path = 'index.html' and part = i;
    if not found then raise exception 'site_files part % not found', i; end if;
    pos := pos + chunk;
  end loop;
  select md5(string_agg(content, '' order by part)) into v_md5 from public.site_files where path = 'index.html';
  if v_md5 <> '428b7aeeed264971385f92c846888c73' then raise exception 'post-check failed: %', v_md5; end if;
  insert into public.change_log (entity_type, entity_id, field, old_value, new_value, changed_by)
  values ('site_deploy', 'index.html', 'wave367 undo', 'f95060ef6dd70715952ede0acb8cd0b1', '428b7aeeed264971385f92c846888c73', 'Claude (for Steel, 06/12/26)');
end $rel$;
select public.call_edge('host-sync', '{}'::jsonb) as rid, md5(string_agg(content, '' order by part)) as live_md5 from public.site_files where path = 'index.html';
