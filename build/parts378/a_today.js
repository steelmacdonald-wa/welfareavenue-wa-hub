/* =====================================================================
   WA v378 The CRM's Today, touchpoints with follow-ups, and Your inbox (12/12/26)
   =====================================================================
   Steel (12/12/26): "donor retention and stewardship is critical, as well as touching base with volunteers if they haven't
   volunteered in 6 months ... Insights like donated last year ... allowing all members to connect their inbox to add contacts,
   partners with contacts linked, touchpoints for each contact and organization. Each person should have a summary generated on
   their touchpoints if possible when asked."
   - Today (#crm/today, first in the CRM's rail): who needs someone today, in five groups: gifts to thank, donors who gave last
     fiscal year and not yet this one, volunteers quiet for six months, new people to welcome, follow-ups due. Each line opens
     the person or logs a touch in place (what happened, and a follow-up day if there is one). Reads crm_today().
   - A touch with an organisation (crm_interactions.partner_id), from the same page.
   - Your inbox: a member connects their own Welfare Avenue Gmail (read-only, Google's own consent). The Hub keeps the subject
     and one or two sentences per thread with an outside contact, never the body; people who are not contacts yet are
     suggestions to add or leave. Through the inbox-connect function; crm_inbox_decide() adds a person.
   - Sum up our touchpoints: on a contact's page, when someone asks (inbox-connect, action brief), from the records only.
   The CRM (wave152) hands the tab over: paintCrm(root, top) and route(parts). No timers, no observers, no wrappers.
   ===================================================================== */
(function () {
  'use strict';
  if (window.w378) return;
  var GREEN = '#103F39', GOLD = '#DCA527', MUTED = '#585B57', FLAG = '#B3402F', CREAM = '#FFFAF2', EASE = 'cubic-bezier(.23,1,.32,1)';
  var GROUPS = [
    ['thank', 'To thank', 'Gave in the last 45 days. Nobody has been in touch since.'],
    ['lapsed', 'Gave last year', 'Gave last fiscal year, not yet this one.'],
    ['quiet', 'Quiet volunteers', 'Have not served in six months.'],
    ['welcome', 'To welcome', 'Joined in the last three weeks. Nobody has reached out yet.'],
    ['follow', 'Follow-ups', 'Due this week, or late.']
  ];
  var KINDS = [['call', 'A call', 'out'], ['meeting', 'A meeting', 'out'], ['email', 'An email', 'out'], ['sms', 'A text', 'out'], ['note', 'A note', 'internal']];
  var S = { d: null, busy: false, err: '', group: 'thank', open: null, saving: false, formErr: '', inbox: null, inboxBusy: false, inboxMsg: '', people: null, peopleOpen: false, partners: null, org: false, orgName: '', sure: '', brief: {}, me: '', trial: null, trialBusy: false, px: {} };
  var ROOT = { el: null, top: '' };

  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(t) { if (typeof toast === 'function') toast(t); }
  function msgOf(e) { return String((e && (e.message || e.details)) || e || '').replace(/^.*?ERROR:\s*/, '').slice(0, 160); }
  function money(n) { var v = Number(n || 0); return '$' + v.toLocaleString('en-CA', { maximumFractionDigits: v % 1 ? 2 : 0, minimumFractionDigits: v % 1 ? 2 : 0 }); }
  function dayTxt(iso) { if (!iso) return ''; var d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? String(iso) : new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }).format(d); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nameOf(email) { var f = String(email || '').split('@')[0].split(/[._-]/)[0]; return f ? f.charAt(0).toUpperCase() + f.slice(1) : 'someone'; }
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || 'them'; }
  function who() {
    if (S.me) return Promise.resolve(S.me);
    return Promise.resolve(db.auth.getSession()).then(function (r) { S.me = String((r && r.data && r.data.session && r.data.session.user && r.data.session.user.email) || '').toLowerCase(); return S.me; });
  }
  function fn(action, body) {
    return Promise.resolve(db.functions.invoke('inbox-connect', { body: Object.assign({ action: action }, body || {}) })).then(function (r) {
      if (r && r.error) throw new Error((r.data && r.data.error) || r.error.message || 'The Hub could not do that.');
      if (r && r.data && r.data.error) throw new Error(r.data.error);
      return (r && r.data) || {};
    });
  }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var st = document.createElement('style'); st.id = 'w378css';
    st.textContent = ''
      + '.w378{font-size:14px;color:#1F201E;max-width:980px;}'
      + '.w378 .lead{margin:0 0 14px;color:' + MUTED + ';font-size:13px;line-height:1.5;max-width:680px;text-wrap:pretty;}'
      + '.w378 .m{color:' + MUTED + ';font-size:12px;}.w378 .err{color:' + FLAG + ';font-weight:600;font-size:13px;}'
      + '.w378 .seg{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 10px;margin:0 -2px;scrollbar-width:none;overscroll-behavior-x:contain;}'
      + '.w378 .seg button{flex:0 0 auto;text-transform:none;letter-spacing:0;font:inherit;font-size:13px;font-weight:600;color:' + GREEN + ';background:#FFFAF2;border:0;box-shadow:0 0 0 1px rgba(16,63,57,.14),0 1px 2px rgba(16,63,57,.05);border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer;touch-action:manipulation;transition:transform 140ms ' + EASE + ',background-color 140ms ease-out,color 140ms ease-out;}'
      + '.w378 .seg button b{font-variant-numeric:tabular-nums;font-weight:700;margin-left:6px;opacity:.7;}'
      + '.w378 .seg button.on{background:' + GREEN + ';color:#FFFAF2;box-shadow:none;}.w378 .seg button.on b{opacity:1;color:' + GOLD + ';}'
      + '.w378 .seg button:active,.w378 .btn:active{transform:scale(.97);}'
      + '.w378 button:focus-visible,.w378 a:focus-visible,.w378 input:focus-visible,.w378 select:focus-visible,.w378 textarea:focus-visible{outline:2px solid ' + GOLD + ';outline-offset:2px;}'
      + '.w378 .list{background:#FFFAF2;border-radius:16px;box-shadow:0 0 0 1px rgba(16,63,57,.10),0 1px 3px rgba(16,63,57,.05);overflow:hidden;}'
      + '.w378 .it{padding:12px 16px;border-top:1px solid rgba(16,63,57,.07);}.w378 .it:first-child{border-top:0;}'
      + '.w378 .it .r{display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap;}.w378 .it .r > *{min-width:0;}'
      + '.w378 .it .n{flex:1 1 220px;}.w378 .it .n a{color:' + GREEN + ';font-weight:700;font-size:15px;text-decoration:none;overflow-wrap:anywhere;cursor:pointer;}'
      + '.w378 .it .n small{display:block;color:' + MUTED + ';font-size:12.5px;line-height:1.45;margin-top:1px;font-variant-numeric:tabular-nums;}'
      + '.w378 .late{color:' + FLAG + ';font-weight:600;}'
      + '.w378 .btn{font:inherit;font-size:13px;font-weight:600;border:0;border-radius:10px;padding:8px 13px;min-height:38px;cursor:pointer;touch-action:manipulation;background:' + GREEN + ';color:#FFFAF2;text-transform:none;letter-spacing:0;box-shadow:none;transition:transform 140ms ' + EASE + ',background-color 140ms ease-out;}'
      + '.w378 .btn.soft{background:#EAF1EF;color:' + GREEN + ';}.w378 .btn.plain{background:transparent;color:' + GREEN + ';padding:8px 8px;}.w378 .btn.gold{background:' + GOLD + ';color:' + GREEN + ';}'
      + '.w378 .btn[disabled]{opacity:.55;cursor:default;}'
      + '@media (hover:hover) and (pointer:fine){.w378 .btn:hover{background:#0B2F2A;}.w378 .btn.soft:hover{background:#DCE8E5;}.w378 .btn.plain:hover{background:#EAF1EF;}.w378 .btn.gold:hover{background:#C9951F;}.w378 .it .n a:hover{text-decoration:underline;}.w378 .seg button:not(.on):hover{background:#EAF1EF;}}'
      + '.w378 .form{margin:10px 0 2px;padding:12px;border-radius:12px;background:rgba(16,63,57,.06);display:grid;gap:8px;transition:opacity 180ms ease-out,transform 180ms ' + EASE + ';}'
      + '@starting-style{.w378 .form{opacity:0;transform:translateY(-4px);}}'
      + '.w378 .form .g{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}.w378 .form label{font-size:12px;font-weight:600;color:' + MUTED + ';display:grid;gap:3px;flex:1 1 150px;}'
      + '.w378 .form select,.w378 .form input,.w378 .form textarea{font:inherit;font-size:16px;color:#1F201E;background:#FFFAF2;border:1px solid rgba(16,63,57,.2);border-radius:10px;padding:8px 10px;width:100%;box-sizing:border-box;}'
      + '@media (min-width:700px){.w378 .form select,.w378 .form input,.w378 .form textarea{font-size:14px;}}'
      + '.w378 .form textarea{min-height:70px;resize:vertical;}'
      + '.w378 .empty{padding:26px 18px;text-align:center;color:' + MUTED + ';}.w378 .empty b{display:block;color:' + GREEN + ';font-size:16px;margin-bottom:4px;}'
      + '.w378 .cols{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;margin-top:4px;}@media (min-width:1000px){.w378 .cols{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);align-items:start;}}'
      + '.w378 .card{background:#FFFAF2;border-radius:16px;box-shadow:0 0 0 1px rgba(16,63,57,.10),0 1px 3px rgba(16,63,57,.05);padding:16px;margin:0 0 14px;}'
      + '.w378 .card h3{font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:' + GREEN + ';font-size:19px;margin:0 0 6px;text-wrap:balance;}'
      + '.w378 .card p{margin:0 0 10px;font-size:13px;line-height:1.5;color:#3B3D39;text-wrap:pretty;}'
      + '.w378 .card ul{margin:0 0 10px;padding:0 0 0 18px;font-size:12.5px;line-height:1.55;color:' + MUTED + ';}'
      + '.w378 .acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}.w378 .acts.sub{gap:2px 4px;padding-top:10px;border-top:1px solid rgba(16,63,57,.08);}.w378 .acts.sub .btn.soft{margin-right:6px;}'
      + '.w378 .pp{display:flex;gap:8px 10px;align-items:center;flex-wrap:wrap;padding:9px 0;border-top:1px solid rgba(16,63,57,.07);}.w378 .pp > span{flex:1 1 160px;min-width:0;overflow-wrap:anywhere;font-size:13px;}.w378 .pp small{display:block;color:' + MUTED + ';font-size:12px;}'
      + '.w378 .tr{max-height:300px;overflow:auto;overscroll-behavior:contain;margin:0 0 8px;border-radius:10px;background:rgba(16,63,57,.05);padding:2px 10px;}.w378 .tl{padding:7px 0;border-top:1px solid rgba(16,63,57,.08);font-size:13px;overflow-wrap:anywhere;}.w378 .tl:first-child{border-top:0;}.w378 .tl small{display:block;font-size:12px;color:' + MUTED + ';}.w378 .tl.k small{color:' + GREEN + ';font-weight:600;}'
      + '.w378p h4{margin-top:14px;}.w378p .row button{all:unset;cursor:pointer;color:' + GREEN + ';font-weight:600;}.w378p .tp{padding:7px 0;border-top:1px solid rgba(16,63,57,.08);font-size:13px;line-height:1.45;}.w378p .tp small{display:block;color:' + MUTED + ';font-size:12px;}.w378p .m{color:' + MUTED + ';font-size:12.5px;margin:4px 0;}'
      + '.w378more{margin:4px 0 10px;}.w378more summary{cursor:pointer;font-size:12.5px;font-weight:600;color:' + GREEN + ';width:fit-content;padding:4px 0;}.w378more[open] summary{margin-bottom:4px;}'
      + '.w378b{margin:0 0 10px;}.w378b button{font:inherit;font-size:13px;font-weight:600;text-transform:none;letter-spacing:0;box-shadow:none;border:0;border-radius:10px;padding:8px 13px;min-height:38px;background:#EAF1EF;color:' + GREEN + ';cursor:pointer;transition:transform 140ms ' + EASE + ';}.w378b button:active{transform:scale(.97);}.w378b button[disabled]{opacity:.6;}'
      + '.w378b .out{margin-top:8px;padding:12px 14px;border-radius:12px;background:rgba(16,63,57,.06);font-size:13.5px;line-height:1.55;}.w378b .out b{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:' + MUTED + ';margin-bottom:4px;}.w378b .out p{margin:0 0 6px;}'
      + '@media (prefers-reduced-motion:reduce){.w378 .btn,.w378 .seg button,.w378 .form,.w378b button{transition:none;}}';
    document.head.appendChild(st);
  }

  /* ---------- data ---------- */
  function load() {
    if (S.busy) return;
    S.busy = true; S.err = '';
    Promise.resolve(db.rpc('crm_today')).then(function (r) {
      S.busy = false;
      if (r && r.error) { S.err = msgOf(r.error); } else { S.d = (r && r.data) || {}; pickGroup(); }
      repaint();
    }, function (e) { S.busy = false; S.err = msgOf(e); repaint(); });
  }
  function pickGroup() {
    if (!S.d) return;
    if ((S.d[S.group] || []).length) return;
    for (var i = 0; i < GROUPS.length; i++) if ((S.d[GROUPS[i][0]] || []).length) { S.group = GROUPS[i][0]; return; }
  }
  function loadInbox() {
    if (S.inboxBusy) return;
    S.inboxBusy = true;
    fn('status').then(function (d) { S.inbox = d; S.inboxBusy = false; repaint(); }, function (e) { S.inbox = { available: false }; S.inboxBusy = false; repaint(); });
  }
  function loadPeople() {
    Promise.resolve(db.from('crm_inbox_people').select('id,email,name,threads,last_at').eq('status', 'suggested').order('threads', { ascending: false }).limit(40)).then(function (r) {
      S.people = (r && !r.error && r.data) || []; repaint();
    });
  }
  function loadPartners() {
    if (S.partners) return;
    Promise.resolve(db.from('wa_partners').select('id,name').order('name').limit(600)).then(function (r) { S.partners = (r && !r.error && r.data) || []; repaint(); });
  }

  /* ---------- the page ---------- */
  function lineOf(g, x) {
    if (g === 'thank') return money(x.amount) + ' on ' + dayTxt(x.donated_at) + (x.campaign ? ' · ' + x.campaign : '');
    if (g === 'lapsed') return 'Gave ' + money(x.last_fy_total) + ' last fiscal year · last gift ' + dayTxt(x.last_donation_at);
    if (g === 'quiet') return 'Served ' + Number(x.servings || 0) + (Number(x.servings) === 1 ? ' time' : ' times') + ' · last on ' + dayTxt(x.last_serving_on);
    if (g === 'welcome') return 'Joined ' + dayTxt(x.created_at) + ((x.kinds || []).length ? ' · ' + x.kinds.join(', ') : '');
    return '';
  }
  function formHtml(key, name) {
    return '<div class="form" data-w378form="' + E(key) + '">'
      + '<div class="g"><label>What happened<select data-w378k>' + KINDS.map(function (k) { return '<option value="' + k[0] + '">' + E(k[1]) + '</option>'; }).join('') + '</select></label>'
      + '<label>Follow up on (optional)<input type="date" data-w378fu min="' + E(today()) + '"></label></div>'
      + '<label>What was said<textarea data-w378t maxlength="1200" placeholder="A line or two the next person will be glad to find…"></textarea></label>'
      + '<label>The follow-up, in a few words (optional)<input type="text" data-w378fn maxlength="160" autocomplete="off" placeholder="Send the sponsorship one-pager…"></label>'
      + '<div class="g" style="justify-content:space-between"><span class="err" aria-live="polite">' + E(S.formErr) + '</span><span class="acts"><button type="button" class="btn plain" data-w378cancel="1">Cancel</button><button type="button" class="btn" data-w378save="' + E(key) + '"' + (S.saving ? ' disabled' : '') + '>' + (S.saving ? 'Saving…' : 'Save the touch') + '</button></span></div>'
      + '</div>';
  }
  function listHtml() {
    var g = S.group, rows = (S.d && S.d[g]) || [];
    var blurb = GROUPS.filter(function (x) { return x[0] === g; })[0];
    var h = '<p class="lead">' + E(blurb ? blurb[2] : '') + '</p>';
    if (!rows.length) return h + '<div class="list"><div class="empty"><b>All clear here.</b>Nobody is waiting in this group today.</div></div>';
    h += '<div class="list">' + rows.map(function (x) {
      if (g === 'follow') {
        var late = x.follow_up_on && x.follow_up_on < today();
        var nm = x.full_name || x.partner_name || 'Someone';
        return '<div class="it"><div class="r"><div class="n">' + (x.contact_id ? '<a data-w378open="' + E(x.contact_id) + '" data-w198skip>' + E(nm) + '</a>' : '<a href="#partners" data-w198skip>' + E(nm) + '</a>')
          + '<small>' + E(x.follow_up_note || x.subject || 'Follow up') + ' · <span class="' + (late ? 'late' : '') + '">' + (late ? 'was due ' : 'due ') + E(dayTxt(x.follow_up_on)) + '</span>' + (x.created_by ? ' · logged by ' + E(nameOf(x.created_by)) : '') + '</small></div>'
          + '<button type="button" class="btn soft" data-w378done="' + E(x.id) + '">Done</button></div></div>';
      }
      var key = g + ':' + x.id;
      return '<div class="it"><div class="r"><div class="n"><a data-w378open="' + E(x.id) + '" data-w198skip>' + E(x.full_name || 'No name') + '</a><small>' + E(lineOf(g, x)) + '</small></div>'
        + (S.open === key ? '' : '<button type="button" class="btn soft" data-w378log="' + E(key) + '">Log a touch</button>') + '</div>'
        + (S.open === key ? formHtml(key, x.full_name) : '') + '</div>';
    }).join('') + '</div>';
    return h;
  }
  function inboxHtml() {
    var ib = S.inbox;
    if (ib && ib.available === false) return '';   /* not open to this person yet (app_config crm_inbox_pilot) */
    var h = '<div class="card" id="w378inbox"><h3>Your inbox</h3>';
    if (!ib) return h + '<p class="m">Checking…</p></div>';
    if (!ib.connected) {
      h += '<p>Connect your Welfare Avenue Gmail and the people you write with show up here, with a line on what was said.</p>'
        + '<details class="w378more"><summary>What the Hub reads</summary><ul><li>Read-only. It never sends, labels or deletes.</li><li>Only threads with outside contacts. Teammates, the board, hiring and personal mail are left out.</li><li>It keeps the subject and a line or two, never the email.</li><li>You can keep anything out, or disconnect.</li></ul></details>'
        + (ib.error ? '<p class="err">' + E(ib.error) + '</p>' : '')
        + '<div class="acts"><button type="button" class="btn gold" data-w378connect="1">Connect your inbox</button></div>';
      return h + '</div>';
    }
    var st = ib.inbox || {};
    if (st.status === 'connected' && !Number(st.threads_seen) && !Number(ib.touchpoints)) return h + firstRunHtml() + '</div>';
    h += '<p>' + (st.status === 'paused' ? 'Paused. Nothing new is read until you resume.' : st.status === 'error' ? 'The Hub could not read your inbox last time. Connect it again to fix it.' : st.catching_up ? 'Connected. The Hub is still working back through your mail since ' + E(dayTxt(st.since)) + '.' : 'Connected' + (st.last_sync_at ? ', last read ' + E(dayTxt(st.last_sync_at)) : '') + '.')
      + ' <span class="m">' + Number(ib.touchpoints || 0) + ' touchpoints from your mail so far.</span></p>';
    if (S.inboxMsg) h += '<p class="m" aria-live="polite">' + E(S.inboxMsg) + '</p>';
    if (Number(ib.waiting) > 0) {
      h += '<p><b>' + Number(ib.waiting) + (Number(ib.waiting) === 1 ? ' person' : ' people') + '</b> you write with ' + (Number(ib.waiting) === 1 ? 'is' : 'are') + ' not in the CRM yet.</p>';
      if (S.peopleOpen) {
        h += (S.people ? S.people.map(function (p) {
          return '<div class="pp"><span data-w198skip>' + E(p.name || p.email) + '<small>' + (p.name ? E(p.email) + ' · ' : '') + Number(p.threads) + (Number(p.threads) === 1 ? ' thread' : ' threads') + '</small></span><button type="button" class="btn soft" data-w378add="' + E(p.id) + '">Add</button><button type="button" class="btn plain" data-w378skipp="' + E(p.id) + '">Not now</button></div>';
        }).join('') : '<p class="m">Loading…</p>');
      } else h += '<div class="acts" style="margin-bottom:12px"><button type="button" class="btn" data-w378people="1">Review them</button></div>';
    }
    h += '<div class="acts sub">' + (st.status === 'error' ? '<button type="button" class="btn gold" data-w378connect="1">Connect again</button>' : '<button type="button" class="btn soft" data-w378sync="1"' + (S.inboxBusy ? ' disabled' : '') + '>' + (S.inboxBusy ? 'Reading…' : 'Read new mail now') + '</button>')
      + '<button type="button" class="btn plain" data-w378pause="' + (st.status === 'paused' ? 'resume' : 'pause') + '">' + (st.status === 'paused' ? 'Resume' : 'Pause') + '</button>'
      + '<button type="button" class="btn plain" data-w378disc="1">' + (S.sure === 'disc' ? 'Press again to disconnect' : 'Disconnect…') + '</button></div>';
    if ((ib.skips || []).length) h += '<p class="m" style="margin-top:10px">Kept out: ' + ib.skips.map(function (s) { return E(s.kind === 'thread' ? 'a thread' : s.value); }).join(', ') + '</p>';
    return h + '</div>';
  }
  function firstRunHtml() {
    var h = '<p>Connected. Nothing has been read yet.</p>';
    if (S.trial) {
      var t = S.trial, pv = t.preview || [];
      h += '<p><b>' + Number(t.kept || 0) + ' of ' + Number(t.seen || 0) + '</b> threads would be kept. The other ' + Number(t.left_out || 0) + ' would be left out.</p>'
        + '<div class="tr">' + pv.map(function (x) { return '<div class="tl' + (x.keep ? ' k' : '') + '"><span data-w198skip>' + E(x.subject) + '</span><small>' + (x.keep ? 'Kept · ' : 'Left out · ') + E(x.why) + '</small></div>'; }).join('') + '</div>'
        + '<p class="m">Nothing was saved. Only you can see this list.</p>';
    }
    if (S.inboxMsg) h += '<p class="err" aria-live="polite">' + E(S.inboxMsg) + '</p>';
    h += '<div class="acts">' + (S.trial ? '<button type="button" class="btn" data-w378sync="1"' + (S.inboxBusy ? ' disabled' : '') + '>' + (S.inboxBusy ? 'Reading…' : 'Start reading') + '</button>'
      : '<button type="button" class="btn" data-w378trial="1"' + (S.trialBusy ? ' disabled' : '') + '>' + (S.trialBusy ? 'Looking…' : 'Show me first') + '</button><button type="button" class="btn plain" data-w378sync="1">Start reading</button>')
      + '<button type="button" class="btn plain" data-w378disc="1">' + (S.sure === 'disc' ? 'Press again to disconnect' : 'Disconnect…') + '</button></div>';
    return h;
  }
  function orgHtml() {
    var h = '<div class="card"><h3>A touch with an organisation</h3>';
    if (!S.org) return h + '<p>A call, a meeting or a visit with a partner.</p><div class="acts"><button type="button" class="btn soft" data-w378org="1">Log one</button></div></div>';
    h += '<div class="form" data-w378form="org"><label>Which organisation<input type="text" list="w378orgs" data-w378orgn autocomplete="off" placeholder="Start typing a name…" value="' + E(S.orgName) + '" data-w198skip></label>'
      + '<datalist id="w378orgs">' + (S.partners || []).map(function (p) { return '<option value="' + E(p.name) + '">'; }).join('') + '</datalist>'
      + '<div class="g"><label>What happened<select data-w378k>' + KINDS.map(function (k) { return '<option value="' + k[0] + '">' + E(k[1]) + '</option>'; }).join('') + '</select></label><label>Follow up on (optional)<input type="date" data-w378fu min="' + E(today()) + '"></label></div>'
      + '<label>What was said<textarea data-w378t maxlength="1200" placeholder="A line or two the next person will be glad to find…"></textarea></label>'
      + '<label>The follow-up, in a few words (optional)<input type="text" data-w378fn maxlength="160" autocomplete="off"></label>'
      + '<div class="g" style="justify-content:space-between"><span class="err" aria-live="polite">' + E(S.formErr) + '</span><span class="acts"><button type="button" class="btn plain" data-w378cancel="1">Cancel</button><button type="button" class="btn" data-w378save="org"' + (S.saving ? ' disabled' : '') + '>' + (S.saving ? 'Saving…' : 'Save the touch') + '</button></span></div></div>';
    return h + '</div>';
  }
  function html() {
    var h = ROOT.top + '<div class="w378" id="w378">';
    if (S.err) return h + '<p class="err">Today could not load (' + E(S.err) + ').</p></div>';
    if (!S.d) return h + '<p class="m">Loading…</p></div>';
    h += '<div class="seg" role="tablist" aria-label="Who needs someone today">' + GROUPS.map(function (g) {
      var n = (S.d[g[0]] || []).length;
      return '<button type="button" role="tab" aria-selected="' + (S.group === g[0]) + '" class="' + (S.group === g[0] ? 'on' : '') + '" data-w378g="' + g[0] + '">' + E(g[1]) + '<b>' + n + '</b></button>';
    }).join('') + '</div>';
    h += '<div class="cols"><div>' + listHtml() + '</div><div>' + inboxHtml() + orgHtml() + '</div></div>';
    return h + '</div>';
  }
  function repaint() {
    if (!ROOT.el || !ROOT.el.isConnected) return;
    if (!/^#crm\/today/.test(location.hash || '')) return;
    var keep = null, a = document.activeElement;
    if (a && a.closest && a.closest('#w378 .form')) keep = collect(a.closest('.form'));
    ROOT.el.innerHTML = html();
    if (keep) restore(keep);
  }
  function collect(f) { return { key: f.getAttribute('data-w378form'), k: val(f, '[data-w378k]'), t: val(f, '[data-w378t]'), fu: val(f, '[data-w378fu]'), fn: val(f, '[data-w378fn]'), org: val(f, '[data-w378orgn]') }; }
  function val(f, sel) { var el = f.querySelector(sel); return el ? el.value : ''; }
  function restore(k) {
    var f = document.querySelector('#w378 .form[data-w378form="' + k.key + '"]'); if (!f) return;
    [['[data-w378k]', k.k], ['[data-w378t]', k.t], ['[data-w378fu]', k.fu], ['[data-w378fn]', k.fn], ['[data-w378orgn]', k.org]].forEach(function (p) { var el = f.querySelector(p[0]); if (el && p[1]) el.value = p[1]; });
  }
  function paintCrm(root, top) {
    css(); ROOT.el = root; ROOT.top = top || '';
    root.innerHTML = html();
    var sec = document.getElementById('crm'), m = sec && sec.querySelector('.w118mast');
    if (m) { var h1 = m.querySelector('h1'), p = m.querySelector(':scope > p'); if (h1 && h1.textContent !== 'Today') h1.textContent = 'Today'; if (p) p.textContent = 'Who needs someone today, and what your inbox already knows'; }
    addTour();
  }
  function route(parts) {
    var back = parts[2] || '';
    if (/^inbox-/.test(back)) {
      S.inbox = null;
      say(back === 'inbox-connected' ? 'Your inbox is connected. Nothing is read until you say so.' : back === 'inbox-wrong-account' ? 'That was a different Google account. Connect the one you sign in to the Hub with.' : back === 'inbox-declined' ? 'Nothing was connected.' : 'The connection did not go through. Try again.');
      if (history && history.replaceState) history.replaceState(null, '', '#crm/today');
    }
    if (!S.d || !S.busy) load();
    if (!S.inbox) loadInbox();
  }

  /* ---------- saving a touch ---------- */
  function save(key) {
    var f = document.querySelector('#w378 .form[data-w378form="' + key + '"]'); if (!f || S.saving) return;
    var v = collect(f), text = String(v.t || '').trim(), K = KINDS.filter(function (k) { return k[0] === v.k; })[0] || KINDS[4];
    if (!text) { S.formErr = 'Write what was said first.'; repaint(); return; }
    var row = { kind: K[0], direction: K[2], channel: K[0] === 'note' ? null : K[0], body: text, occurred_at: new Date().toISOString(), source: 'hub', follow_up_on: v.fu || null, follow_up_note: String(v.fn || '').trim() || null };
    var grp = null, id = null;
    if (key === 'org') {
      var p = (S.partners || []).filter(function (x) { return String(x.name).toLowerCase() === String(v.org || '').trim().toLowerCase(); })[0];
      if (!p) { S.formErr = 'Pick the organisation from the list. A new one is added under Partners first.'; repaint(); return; }
      row.partner_id = p.id;
    } else { grp = key.split(':')[0]; id = key.split(':')[1]; row.contact_id = Number(id); }
    S.saving = true; S.formErr = ''; repaint();
    who().then(function (me) {
      row.created_by = me;
      return db.from('crm_interactions').insert(row).select('id');
    }).then(function (r) {
      S.saving = false;
      if (r && r.error) { S.formErr = 'Could not save: ' + msgOf(r.error); repaint(); return; }
      if (grp && S.d && S.d[grp]) S.d[grp] = S.d[grp].filter(function (x) { return String(x.id) !== String(id); });
      S.open = null; S.org = false; S.orgName = ''; if (row.partner_id) delete S.px[String(row.partner_id)];
      if (row.follow_up_on && S.d) load();
      say(row.follow_up_on ? 'Saved, with a follow-up on ' + dayTxt(row.follow_up_on) : 'Saved to the timeline');
      repaint();
    }, function (e) { S.saving = false; S.formErr = 'Could not save: ' + msgOf(e); repaint(); });
  }
  function done(id) {
    who().then(function (me) {
      return db.from('crm_interactions').update({ follow_up_done_at: new Date().toISOString(), follow_up_done_by: me }).eq('id', id);
    }).then(function (r) {
      if (r && r.error) { say('Could not mark it done: ' + msgOf(r.error)); return; }
      if (S.d && S.d.follow) S.d.follow = S.d.follow.filter(function (x) { return String(x.id) !== String(id); });
      say('Follow-up done'); repaint();
    });
  }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#w378 [data-w378g],#w378 [data-w378open],#w378 [data-w378log],#w378 [data-w378cancel],#w378 [data-w378save],#w378 [data-w378done],#w378 [data-w378connect],#w378 [data-w378sync],#w378 [data-w378pause],#w378 [data-w378disc],#w378 [data-w378people],#w378 [data-w378add],#w378 [data-w378skipp],#w378 [data-w378org],#w378 [data-w378trial],[data-w378brief],[data-w378briefp],[data-w378pc],[data-w378plog]') : null;
    if (!t) return;
    var a;
    if (S.sure && !t.hasAttribute('data-w378disc')) S.sure = '';
    if ((a = t.getAttribute('data-w378brief'))) { e.preventDefault(); brief(a, false); return; }
    if ((a = t.getAttribute('data-w378briefp'))) { e.preventDefault(); brief(a, true); return; }
    if ((a = t.getAttribute('data-w378pc'))) { e.preventDefault(); location.hash = '#crm'; if (window.w152 && window.w152.sheet) window.w152.sheet(Number(a)); return; }
    if ((a = t.getAttribute('data-w378plog'))) { e.preventDefault(); S.org = true; S.orgName = t.getAttribute('data-name') || ''; S.open = null; S.formErr = ''; loadPartners(); location.hash = '#crm/today'; return; }
    if (t.hasAttribute('data-w378trial')) {
      S.trialBusy = true; S.inboxMsg = ''; repaint();
      fn('sync', { dry: true, max: 25 }).then(function (d) { S.trialBusy = false; S.trial = d; repaint(); }, function (er) { S.trialBusy = false; S.inboxMsg = msgOf(er); repaint(); });
      return;
    }
    if ((a = t.getAttribute('data-w378g'))) { S.group = a; S.open = null; S.formErr = ''; repaint(); return; }
    if ((a = t.getAttribute('data-w378open'))) { e.preventDefault(); if (window.w152 && window.w152.sheet) window.w152.sheet(Number(a)); return; }
    if ((a = t.getAttribute('data-w378log'))) { S.open = a; S.org = false; S.formErr = ''; repaint(); var ta = document.querySelector('#w378 .form [data-w378t]'); if (ta && window.matchMedia && window.matchMedia('(pointer:fine)').matches) ta.focus(); return; }
    if (t.hasAttribute('data-w378cancel')) { S.open = null; S.org = false; S.orgName = ''; S.formErr = ''; repaint(); return; }
    if ((a = t.getAttribute('data-w378save'))) { save(a); return; }
    if ((a = t.getAttribute('data-w378done'))) { t.disabled = true; done(a); return; }
    if (t.hasAttribute('data-w378org')) { S.org = true; S.open = null; S.formErr = ''; loadPartners(); repaint(); return; }
    if (t.hasAttribute('data-w378connect')) {
      t.disabled = true;
      fn('start').then(function (d) { if (d.url) location.href = d.url; }, function (er) { S.inbox = Object.assign({}, S.inbox, { error: msgOf(er) }); repaint(); });
      return;
    }
    if (t.hasAttribute('data-w378sync')) {
      S.inboxBusy = true; S.inboxMsg = ''; repaint();
      fn('sync').then(function (d) {
        S.inboxBusy = false;
        S.inboxMsg = 'Read ' + Number(d.seen || 0) + ' threads: ' + Number(d.kept || 0) + ' added, ' + Number(d.left_out || 0) + ' left out' + (d.more ? '. More to go: read again, or leave it to the Hub.' : '.');
        S.inbox = null; loadInbox(); load();
      }, function (er) { S.inboxBusy = false; S.inboxMsg = msgOf(er); repaint(); });
      return;
    }
    if ((a = t.getAttribute('data-w378pause'))) { fn(a).then(function () { S.inbox = null; loadInbox(); }, function (er) { say(msgOf(er)); }); return; }
    if (t.hasAttribute('data-w378disc')) {
      if (S.sure !== 'disc') { S.sure = 'disc'; repaint(); return; }
      S.sure = '';
      fn('disconnect').then(function () { S.inbox = null; say('Disconnected. What was already added stays on the timelines.'); loadInbox(); }, function (er) { say(msgOf(er)); });
      return;
    }
    if (t.hasAttribute('data-w378people')) { S.peopleOpen = true; loadPeople(); repaint(); return; }
    if ((a = t.getAttribute('data-w378add')) || (a = t.getAttribute('data-w378skipp'))) {
      var add = t.hasAttribute('data-w378add'); t.disabled = true;
      Promise.resolve(db.rpc('crm_inbox_decide', { p_id: Number(a), p_add: add })).then(function (r) {
        if (r && r.error) { say('Could not do that: ' + msgOf(r.error)); repaint(); return; }
        S.people = (S.people || []).filter(function (p) { return String(p.id) !== String(a); });
        if (S.inbox) S.inbox.waiting = Math.max(0, Number(S.inbox.waiting || 0) - 1);
        say(add ? 'Added to the CRM. Their threads come in on the next read.' : 'Left out');
        repaint();
      });
      return;
    }
  });

  /* an error leaves as soon as the person starts fixing it */
  document.addEventListener('input', function (e) {
    var f = e.target && e.target.closest ? e.target.closest('#w378 .form') : null; if (!f || !S.formErr) return;
    S.formErr = ''; var el = f.querySelector('.err'); if (el) el.textContent = '';
  });

  /* ---------- sum up our touchpoints, on a contact's page ---------- */
  function briefHtml(id) {
    css();
    var b = S.brief[String(id)];
    var isOrg = /^p/.test(String(id));
    return '<div class="w378b" data-w378bx="' + E(id) + '"><button type="button" ' + (isOrg ? 'data-w378briefp="' + E(String(id).slice(1)) : 'data-w378brief="' + E(id)) + '"' + (b && b.busy ? ' disabled' : '') + '>' + (b && b.busy ? 'Reading the timeline…' : b && b.brief ? 'Sum up again' : 'Sum up our touchpoints') + '</button>'
      + (b && b.err ? '<div class="out"><p>' + E(b.err) + '</p></div>' : '')
      + (b && b.brief ? '<div class="out" data-w198skip><b>From the Hub, out of ' + Number(b.count || 0) + ' touchpoints on record</b><p>' + E(b.brief) + '</p>' + (b.next ? '<p><strong>Next:</strong> ' + E(b.next) + '</p>' : '') + '</div>' : '') + '</div>';
  }
  function briefPaint(id) { css(); var el = document.querySelector('[data-w378bx="' + id + '"]'); if (el) el.outerHTML = briefHtml(id); }
  function brief(id, org) {
    var k = (org ? 'p' : '') + String(id); if (S.brief[k] && S.brief[k].busy) return;
    S.brief[k] = { busy: true }; briefPaint(k);
    fn('brief', org ? { partner_id: Number(id) } : { contact_id: Number(id) }).then(function (d) { S.brief[k] = d; briefPaint(k); }, function (er) { S.brief[k] = { err: msgOf(er) }; briefPaint(k); });
  }

  /* ---------- an organisation's page (Partners): its people, its touchpoints, a summary when asked ---------- */
  function loadPartner(id) {
    var k = String(id); S.px[k] = { busy: true };
    Promise.all([db.from('crm_contact_orgs').select('contact_id,role_title,is_primary').eq('partner_id', id), db.rpc('crm_partner_touches', { p_partner: Number(id) })]).then(function (r) {
      var links = (r[0] && !r[0].error && r[0].data) || [], touches = (r[1] && !r[1].error && r[1].data) || [];
      var ids = links.map(function (l) { return l.contact_id; });
      return Promise.resolve(ids.length ? db.from('crm_contacts').select('id,full_name').in('id', ids) : { data: [] }).then(function (c) {
        var nm = {}; ((c && c.data) || []).forEach(function (x) { nm[String(x.id)] = x.full_name; });
        var was = S.px[k] || {};
        S.px[k] = { name: was.name || '', people: links.map(function (l) { return { id: l.contact_id, name: nm[String(l.contact_id)] || 'Someone', role: l.role_title || '', primary: !!l.is_primary }; }).sort(function (a, b) { return (b.primary - a.primary) || String(a.name).localeCompare(String(b.name)); }), touches: touches, names: nm };
        var el = document.querySelector('[data-w378px="' + k + '"]'); if (el) el.outerHTML = partnerHtml(id);
      });
    }, function (e) { S.px[k] = { people: [], touches: [], names: {}, err: msgOf(e) }; });
  }
  function partnerHtml(id, name) {
    css();
    var k = String(id), d = S.px[k];
    if (!d) { loadPartner(id); d = S.px[k]; }
    if (d && name) d.name = name;
    var h = '<div class="w378p" data-w378px="' + E(k) + '">';
    if (!d || d.busy) return h + '<h4>People there</h4><p class="m">Loading…</p></div>';
    var KT = { call: 'Call', meeting: 'Meeting', email: 'Email', sms: 'Text', note: 'Note', form: 'Form' };
    h += '<h4>People there</h4>' + (d.people.length ? d.people.map(function (x) { return '<div class="row"><b>' + E(x.role || (x.primary ? 'Main contact' : 'Contact')) + '</b><button type="button" data-w378pc="' + E(x.id) + '" data-w198skip>' + E(x.name) + '</button></div>'; }).join('') : '<p class="m">Nobody is linked yet. Open a contact in the CRM and use Link an organization.</p>');
    h += '<h4>Touchpoints</h4>' + (d.touches.length ? briefHtml('p' + k) : '');
    h += d.touches.length ? d.touches.slice(0, 12).map(function (t) {
      var whoT = t.contact_id && d.names[String(t.contact_id)] ? ' with ' + d.names[String(t.contact_id)] : '';
      return '<div class="tp" data-w198skip>' + E(KT[String(t.kind || '').toLowerCase()] || 'Touch') + E(whoT) + (t.subject ? ': ' + E(t.subject) : '') + '<small>' + E(dayTxt(t.occurred_at)) + (t.created_by ? ' · ' + E(nameOf(t.created_by)) : '') + (t.summary || t.body ? ' · ' + E(String(t.summary || t.body).slice(0, 220)) : '') + '</small></div>';
    }).join('') + (d.touches.length > 12 ? '<p class="m">And ' + (d.touches.length - 12) + ' earlier.</p>' : '') : '<p class="m">Nothing on record with them yet.</p>';
    h += '<div style="margin-top:10px"><button type="button" class="w140btn soft" data-w378plog="' + E(k) + '" data-name="' + E(d.name || '') + '">Log a touch</button></div>';
    return h + '</div>';
  }

  /* ---------- the page tour (wave122's engine; trainings row tour:crmtoday) ---------- */
  function addTour() {
    var W = window.w122; if (!W || !W.tours || W.tours.crmtoday) return;
    var OPT = { opt: 1 };
    var T = function (sel, t, p, o) { var x = { s: sel, t: t, p: p }; if (o) Object.keys(o).forEach(function (k) { x[k] = o[k]; }); return x; };
    W.tours.crmtoday = { tab: 'crm', icon: 'star', hash: '#crm/today', steps: [
      T('#w378 .seg', 'Who needs someone today', 'Five groups: gifts to thank, people who gave last fiscal year and not yet this one, volunteers we have not seen in six months, new people to welcome, and follow-ups that are due.'),
      T('#w378 .list', 'One line each', 'Open the person, or log a touch right here: what happened, and a follow-up day if there is one. Once it is saved they leave the list.', OPT),
      T('#w378inbox', 'Your inbox', 'Connect your Welfare Avenue Gmail (read-only). The Hub keeps the subject and a line on what was said for threads with outside contacts, never the email. Mail between teammates, the board, hiring and anything personal is left out, and you can keep any thread or person out.', OPT),
      { c: 1, t: 'On a contact’s page', p: 'Sum up our touchpoints gives a short summary of everything on their timeline, from the records only, when you ask for it.' }
    ] };
  }

  window.w378 = { paintCrm: paintCrm, route: route, briefHtml: briefHtml, partnerHtml: partnerHtml, state: function () { return S; }, groups: GROUPS };
  /* a fast first load can paint the CRM before this part of the page has run: draw Today now if the person is already there */
  if (/^#crm\/today/.test(location.hash || '') && window.w152 && window.w152.state && window.w152.state().contacts && typeof window.w152.paint === 'function') { route(String(location.hash).replace(/^#/, '').split('/')); window.w152.paint(); }
})();
