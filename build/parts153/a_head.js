/* =====================================================================
   WA v153 the apps: a 9-dot launcher, an app frame with its own rail, and the CRM as the first app (27/09/26)
   =====================================================================
   Steel (wave149): "the app launcher (9-dot, bottom left: Admin centre, HR centre, Finance with the
   finances pages only, then the CRM)". Steel (wave152): "remember the 9 dots for the Finances module, HR
   center module, and CRM module? ... the CRM will need space both at the top for menu and search options,
   as well as on the side for all the options like email marketing, fundraising, etc". And: "Okay go for it
   step 1 first".

   - A dock at the bottom of the menu (a 9-dot button, "Apps") opens the launcher: the Hub, the CRM, the
     HR centre, Finance and the Admin centre. Only the apps this person can open are offered (an app is
     there when one of its pages is), and directors (the board view) get none.
   - Inside an app the menu becomes the app's rail (its pages and sections, the current one marked) with
     "Back to the Hub" in the dock, and an app bar above the page names the app and where you are, with the
     app's quick actions (the CRM: add a contact). The pages themselves are the ones that already exist:
     nothing is rebuilt, the rail and the bar are a frame around them.
   - Steel (27/09/26, after the first cut): "all the pages that are shown on the apps now, they should just
     not be shown on the hub ... I also don't want you to combine things that are on the hub with things
     that are in the apps. They basically be separate." So an app's pages leave the Hub's menu (the CRM, the
     HR centre, Finances, the Admin sections and Activity are reached through the launcher only), an app
     holds nothing but its own pages, and any address of an app's page opens that app's frame; Back to the
     Hub returns to the page you left.
   - Search everything finds contacts too (staff with the CRM), first when you are in the CRM.
   - The CRM gains a Gifts tab (#crm/gifts): every gift with its donor, campaign, platform and receipt.
   - wave193 (02/10/26): the Fundraising app (Overview, Events, Calendar, Donor program, Event SOPs, and the Grants group:
     Pipeline, Found for you, Funders, Writer, Playbook, Fact base), the page #fund with its sections by address.
   ===================================================================== */
(function () {
  if (window.__wa153) return; window.__wa153 = true;
  var GREEN = '#103F39', CREAM = '#FFFAF2', GOLD = '#DCA527', INK = '#1F201E', MUTED = '#585B57', TEAL = '#2A8C7A', FLAG = '#B3402F', ORANGE = '#c87a2f', SLATE = '#5C5A56', PURPLE = '#6F64AB', FINGOLD = '#B9851B';   /* wave164: Finance has its own colour, apart from Fundraising's orange */
  var HEAD = "'Barlow Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif";
  var BODY = "'Space Grotesk','Helvetica Neue',Arial,sans-serif";
  var KEY_LAST = 'wa153.last';

  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lower(s) { return String(s == null ? '' : s).toLowerCase().trim(); }
  function fold(s) { try { return lower(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return lower(s); } }
  function boardMode() { try { return typeof MODE !== 'undefined' && MODE === 'board'; } catch (e) { return false; } }
  function staffOk() { try { return typeof isStaff === 'function' && isStaff(); } catch (e) { return false; } }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- icons ---------- */
  var P = {
    grid: '<circle cx="5" cy="5" r="1.9"/><circle cx="12" cy="5" r="1.9"/><circle cx="19" cy="5" r="1.9"/><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/><circle cx="5" cy="19" r="1.9"/><circle cx="12" cy="19" r="1.9"/><circle cx="19" cy="19" r="1.9"/>',
    home: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 10.5V19.5h11v-9"/>',
    people: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.7-3.3 3.1-5.2 6-5.2s5.3 1.9 6 5.2"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.5 14.3c2.3.2 4 1.8 4.5 4.7"/>',
    merge: '<path d="M6 4v5a5 5 0 0 0 5 5h2a5 5 0 0 1 5 5v1"/><path d="m15 17 3 3 3-3"/><path d="M18 4v5"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    clip: '<rect x="6" y="4.5" width="12" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6"/>',
    coins: '<circle cx="9" cy="9" r="5"/><path d="M14.5 10.5a5 5 0 1 1-4 4"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    back: '<path d="m10 6-6 6 6 6"/><path d="M4 12h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chart: '<path d="M4 19h16"/><path d="M7 16V9M12 16V5M17 16v-6"/>',
    mail: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
    list: '<path d="M8 7h12M8 12h12M8 17h12"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>',
    bolt: '<path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/>',
    form: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
    org: '<rect x="9" y="3.5" width="6" height="4" rx="1"/><rect x="3" y="15.5" width="6" height="4" rx="1"/><rect x="15" y="15.5" width="6" height="4" rx="1"/><path d="M12 7.5v4M6 15.5v-4h12v4"/>',
    cap: '<path d="m3 9 9-4 9 4-9 4z"/><path d="M6.5 10.6V15c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.4"/>',
    key: '<circle cx="8" cy="15" r="3.5"/><path d="m10.5 12.5 8-8M16 7l2.5 2.5M14 9l2 2"/>',
    star: '<path d="M12 3.5 13.8 9.2 19.5 11 13.8 12.8 12 18.5 10.2 12.8 4.5 11 10.2 9.2z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    /* wave163: the Strategy app and Partners in the CRM */
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.3"/>',
    flag: '<path d="M6 21V3.5"/><path d="M6 4.5h11l-2.3 4.2L17 13H6"/>',
    layers: '<path d="m12 3.5 8.5 4.3L12 12 3.5 7.8z"/><path d="m3.5 12 8.5 4.2 8.5-4.2"/><path d="m3.5 16.2 8.5 4.3 8.5-4.3"/>',
    tree: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v10M12 11.5H5V17M12 11.5h7V17"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1"/>',
    /* wave164: Finance's Tasks */
    check: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8.5 12.3 2.4 2.4 4.6-4.9"/>',
    /* wave176: the Volunteer Manager */
    cal: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    pot: '<path d="M4 10.5h16l-1.5 8a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5z"/><path d="M8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"/>',
    box: '<path d="m12 3.5 8 4v9l-8 4-8-4v-9z"/><path d="m4 7.5 8 4 8-4M12 11.5v9"/>',
    /* 01/10/26: the Website link (a globe, and the arrow that says it opens elsewhere) */
    /* wave193: the Fundraising app's rail */
    pen: '<path d="m4 20 1.2-4.6L15.8 4.8a2.3 2.3 0 0 1 3.3 3.3L8.6 18.8z"/><path d="m14 6.6 3.3 3.3"/>',
    book: '<path d="M5 4.5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H5z"/><path d="M19 4.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    /* wave225: the Content Studio */
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6.3 6.3 2.4 2.4M15.3 15.3l2.4 2.4M6.3 17.7l2.4-2.4M15.3 8.7l2.4-2.4"/>',
    chat: '<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/>',
    queue: '<path d="M5 6h14M5 12h14M5 18h9"/><circle cx="18.5" cy="18" r="2"/>',
    print: '<path d="M7 9V4.5h10V9"/><rect x="4" y="9" width="16" height="7.5" rx="2"/><path d="M7 14h10v5.5H7z"/>',
    plug: '<path d="M9 3.5v5M15 3.5v5"/><path d="M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0z"/><path d="M12 17v3.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5s1.2-6 3.6-8.5z"/>',
    /* wave256: the Volunteer Manager's Phone page */
    phone: '<path d="M7.2 3.8 9.6 4.4l1.2 3.9-1.9 1.4a11 11 0 0 0 5.4 5.4l1.4-1.9 3.9 1.2.6 2.4c.2.8-.3 1.6-1.1 1.8C11 20.2 3.8 13 5.4 4.9c.2-.8 1-1.3 1.8-1.1z"/>',
    ext: '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M17.5 13.5v4.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V8A1.5 1.5 0 0 1 6 6.5h4.5"/>'
  };
  function I(n, cls) { return '<svg class="w153i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="' + (n === 'grid' ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.star) + '</svg>'; }

  /* ---------- the apps: which pages each one frames ----------
     an item is {h: hash, l: label, ic: icon, page: the page (tab) it needs, sec: a section switch on that page} */
  var ADMIN_FALLBACK = [['people', 'People and access'], ['access', 'Access profiles'], ['security', 'Security and audit trail'], ['ai', 'AI models'], ['adoption', 'Adoption'], ['accounts', 'Workspace accounts'], ['loading', 'Loading screen and news'], ['change', 'Change the Hub']];
  function adminSections() {
    var A = window.__wa118 && window.__wa118.ADMIN;
    var list = Array.isArray(A) && A.length ? A : ADMIN_FALLBACK;
    return list.map(function (a) { return { h: '#adminpanel/' + a[0], l: a[1], ic: { people: 'people', access: 'key', security: 'shield', ai: 'star', adoption: 'chart', accounts: 'mail', loading: 'bell', change: 'form' }[a[0]] || 'star', page: 'adminpanel' }; });
  }
  var APPS = {
    hub: { id: 'hub', label: 'Hub', color: GREEN, ic: 'home', blurb: 'Teams, tools, the organization and everything else', pages: [] },
    /* wave163: Steel: "Could you add the following pages to an App called strategy" (Organizational goals, Department goals,
       Projects, Goal alignment); a project's own page (#project/...) opens inside it too, with Projects marked */
    strategy: { id: 'strategy', label: 'Strategy', color: PURPLE, ic: 'target', blurb: 'The goals, the projects that serve them, the library', pages: ['orggoals', 'goals', 'projects', 'goalmap', 'project'], home: '#orggoals',
      groups: function () {
        /* wave205 (Steel, 04/10/26): "organizational goals, and departments own projects": Department goals leave the rail (the
           retired tier opens from Goals > Retired goals; #goals goes there); Goal alignment is goals to projects; the Strategy
           Library is a section of the Goals page (#orggoals/library) */
        return [{ label: 'Strategy', items: [
          { h: '#orggoals', l: 'Goals', ic: 'target', page: 'orggoals' },
          { h: '#projects', l: 'Projects', ic: 'layers', page: 'projects' },
          { h: '#goalmap', l: 'Goal alignment', ic: 'tree', page: 'goalmap' },
          { h: '#orggoals/library', l: 'Strategy Library', ic: 'book', page: 'orggoals' }
        ] }];
      }
    },
    /* wave163: Steel: "move partners to the CRM for now" (Partners, collaborators and sponsors: #partners) */
    crm: { id: 'crm', label: 'CRM', color: TEAL, ic: 'people', blurb: 'Contacts, partners, gifts, email', pages: ['crm', 'partners'], home: '#crm',
      groups: function () {
        return [{ label: 'Contacts', items: [
          { h: '#crm', l: 'Contacts', ic: 'people', page: 'crm' },
          { h: '#partners', l: 'Partners', ic: 'link', page: 'partners' },
          { h: '#crm/dupes', l: 'Possible duplicates', ic: 'merge', page: 'crm' },
          { h: '#crm/sources', l: 'Sources', ic: 'db', page: 'crm' }
        ].concat(importsOk() ? [{ h: '#crm/settings/imports', l: 'Imports', ic: 'box', page: 'crm' }] : []).concat([   /* wave284: the Import page, admins only (import_admin) */
          { h: '#crm/lists', l: 'Lists', ic: 'list', page: 'crm' },
          { h: '#crm/forms', l: 'Forms', ic: 'form', page: 'crm' }
        ]) }, { label: 'Giving', items: [
          { h: '#crm/gifts', l: 'Gifts', ic: 'heart', page: 'crm' }
        ] }, { label: 'Email', items: [
          { h: '#crm/email', l: 'Email', ic: 'mail', page: 'crm' },
          { h: '#crm/studio', l: 'Studio', ic: 'star', page: 'crm' },   /* wave202: the email studio */
          { h: '#crm/campaigns', l: 'Sends', ic: 'send', page: 'crm' },   /* wave283: a Send is one email to many people (crm_campaigns); Campaigns are fundraising events */
          { h: '#crm/automations', l: 'Automations', ic: 'bolt', page: 'crm' }
        ] }, { label: 'Reports', items: [
          { h: '#crm/reports', l: 'Reports', ic: 'chart', page: 'crm' }
        ] }];
      },
      actions: [{ k: 'add', l: 'Add a contact', ic: 'plus', page: 'crm' }]   /* wave163: on the contacts page only (Partners has its own Add a partner) */
    },
    hr: { id: 'hr', label: 'HR centre', color: FLAG, ic: 'clip', blurb: 'People records, onboarding, hours, policies', pages: ['hrcentre'], home: '#hrcentre',
      groups: function () {
        /* the page's own tabs once it has drawn (they depend on the person: the People view needs the HR access list); the known list before */
        var IC = { people: 'people', onboarding: 'clip', training: 'cap', recruitment: 'star', hours: 'chart', policies: 'form', discipline: 'shield', analytics: 'chart' };   /* wave181: Analytics (HR and admins) */
        var known = [['people', 'People'], ['onboarding', 'Onboarding'], ['training', 'Training'], ['recruitment', 'Recruitment'], ['hours', 'Commitment'], ['policies', 'Policies'], ['discipline', 'Discipline']];
        var drawn = Array.prototype.map.call(document.querySelectorAll('#hrcentre .w47tab[data-w47v]'), function (b) {
          var k = b.getAttribute('data-w47v'), t = (b.childNodes[0] && b.childNodes[0].nodeType === 3 ? b.childNodes[0].textContent : b.textContent) || k;
          var n = String(b.textContent || '').match(/(\d+)\s*$/);   /* wave164: the tab's count moves into the rail (the tabs are hidden on a computer) */
          return [k, String(t).replace(/\d+$/, '').trim() || k, n ? n[1] : null];
        });
        /* the page drawn with no tabs is its notice (the HR centre is for admins and leaders): the rail says just the page */
        var pn = document.getElementById('hrcentre'), notice = !drawn.length && !!pn && pn.classList.contains('active') && /for admins and leaders/i.test(pn.textContent || '');
        if (notice) return [{ label: 'HR centre', items: [{ h: '#hrcentre', l: 'HR centre', ic: 'clip', page: 'hrcentre' }] }];
        var list = drawn.length >= 3 ? drawn : known;
        return [{ label: 'HR centre', items: list.map(function (x) { return { h: '#hrcentre/' + x[0], l: x[1], ic: IC[x[0]] || 'star', page: 'hrcentre', sec: x[0], n: x[2] || null }; }) }];
      }
    },
    /* wave164: Steel: "still shows fundraising and finance being togther. these should be seperate": Finance is an app of its own,
       apart from Fundraising (its own gold), with its own Tasks (department finance) */
    finance: { id: 'finance', label: 'Finance', color: FINGOLD, ic: 'coins', blurb: 'The ledger, the budget and the finance work', pages: ['finances'], home: '#finances',
      groups: function () {
        /* wave302 (Steel, 09/11/26, the approved redesign): Today, Match, Bank, Budget, Files; every older section stays
           under More. Match and Files are the team's (finance_docs is staff only); their counts come from wave302. */
        var c = null, st = false;
        try { c = window.w302 && window.w302.counts ? window.w302.counts() : null; } catch (e) { c = null; }
        try { st = typeof isStaff === 'function' && isStaff(); } catch (e) { st = false; }
        var main = [{ h: '#finances', l: 'Today', ic: 'home', page: 'finances', sec: 'today' }];
        if (st) main.push({ h: '#finances', l: 'Match', ic: 'link', page: 'finances', sec: 'match', n: c && c.match ? c.match : null });
        main.push({ h: '#finances', l: 'Bank', ic: 'db', page: 'finances', sec: 'bank' });
        main.push({ h: '#finances', l: 'Budget', ic: 'list', page: 'finances', sec: 'budget' });
        if (st) main.push({ h: '#finances', l: 'Files', ic: 'box', page: 'finances', sec: 'files', n: c && c.files ? c.files : null });
        return [{ label: 'Finance', solo: true, items: main }, { label: 'More', items: [
          { h: '#finances', l: 'Tasks', ic: 'check', page: 'finances', sec: 'tasks' },
          { h: '#finances', l: 'Trends', ic: 'chart', page: 'finances', sec: 'trends' },
          { h: '#finances', l: 'Money map', ic: 'coins', page: 'finances', sec: 'money' },
          { h: '#finances', l: 'Year overview', ic: 'layers', page: 'finances', sec: 'overview' },
          { h: '#finances', l: 'Transactions', ic: 'search', page: 'finances', sec: 'txns' }
        ] }];
      }
    },
    /* wave176: Steel (30/09/26): "I'd like the MTL Volunteering to be it's own app now, it's big enough that it should be it's own app."
       The Volunteering page (#volunteering and its views: the calendar and each serving, the SOP, volunteers, inventory, recipes) */
    /* wave274 (one app): Steel (06/11/26): "there should only be one CRM ... we could definitely combine both Montreal and Toronto
       in one app but keep procedures made differently." The Volunteer Manager is one tile with a city switch (cities): Montreal is
       this entry (page volunteering), Toronto is APPS.toronto (page toronto, of: 'volunteer'). Each city keeps its own rail, pages,
       words, stages, actions and body class (w153volunteer, w153toronto); blurb is the tile's, line the rail's (the city's own). */
    volunteer: { id: 'volunteer', label: 'Volunteer Manager', color: '#3E7C3A', ic: 'heart', blurb: 'Servings and events in Montreal and Toronto', line: 'MTL servings, rosters, texts and volunteers', city: 'Montreal', team: 'opsmtl', cities: ['volunteer', 'toronto'], pages: ['volunteering'], home: '#volunteering',
      groups: function () {
        /* wave259 (Steel, 15/10/26: "the UI is just getting really messy ... some sort of refresh"): five places. Servings and
           Calendar; People (Volunteers, New applicants and Sign-offs as tabs of one page); Messages (the ops line: every
           conversation, Text a group, calls; wave256's Phone); Setup (the SOP, Recipes, Inventory, the usual spot counts, Role
           owners, the text schedule). Every old address still opens. */
        /* WA v342 (Steel, 14/11/26): Events (the calendar first), Volunteers, Messages; under More, each its own page */
        var st342 = false; try { st342 = typeof isStaff === 'function' && isStaff(); } catch (e) { st342 = false; }
        return [{ label: 'Events', solo: true, items: [
          { h: '#volunteering', l: 'Events', ic: 'cal', page: 'volunteering', also: ['#volunteering/calendar', '#volunteering/e'] },
          { h: '#volunteering/people', l: 'Volunteers', ic: 'people', page: 'volunteering', also: ['#volunteering/applicants', '#volunteering/signoffs'], n: (function () { try { return (window.w259 && window.w259.peopleBadge && window.w259.peopleBadge()) || null; } catch (e) { return null; } })() },
          { h: '#volunteering/phone', l: 'Messages', ic: 'chat', page: 'volunteering', also: ['#volunteering/messages'], n: (function () { try { return (window.w256 && window.w256.waiting && window.w256.waiting()) || null; } catch (e) { return null; } })() }
        ] }, { label: 'More', items: (st342 ? [{ h: '#volunteering/fundraisers', l: 'Fundraisers', ic: 'gift', page: 'volunteering' }] : []).concat([
          { h: '#volunteering/recipes', l: 'Recipes', ic: 'book', page: 'volunteering' },
          { h: '#volunteering/inventory', l: 'Inventory', ic: 'box', page: 'volunteering', n: window.WA_STORAGE && WA_STORAGE.alertCount || null },
          { h: '#volunteering/sop', l: 'The SOP', ic: 'list', page: 'volunteering' },
          { h: '#volunteering/setup', l: 'Settings', ic: 'layers', page: 'volunteering' }
        ]) }];
      },
      actions: [{ k: 'newevent', l: 'New event', ic: 'plus', page: 'volunteering' }]
    },
    /* wave274: Steel (05/11/26): "a volunteer manager for Toronto ... this new app in the hub". Toronto Volunteers: the Toronto team's
       events (a community kitchen, one or two organizations the meals go to, a crew), on the Volunteer Manager's tables (page #toronto) */
    /* wave274 (one app): Toronto is now a city of the Volunteer Manager (of), named by it, in Toronto's purple: the colour says the city */
    toronto: { id: 'toronto', label: 'Volunteer Manager', color: PURPLE, ic: 'heart', blurb: 'Toronto events, crews and volunteers', line: 'Toronto events, crews and volunteers', city: 'Toronto', team: 'opsto', of: 'volunteer', pages: ['toronto'], home: '#toronto',
      groups: function () {
        return [{ label: 'Events', items: [
          { h: '#toronto', l: 'Events', ic: 'list', page: 'toronto' }
        ] }, { label: 'People', solo: true, items: [
          { h: '#toronto/people', l: 'Volunteers', ic: 'people', page: 'toronto' }
        ] }];
      },
      actions: [{ k: 'newevent', l: 'New event', ic: 'plus', page: 'toronto' }]
    },
    storage: { id: 'storage', label: 'Storage unit', color: GREEN, ic: 'box', blurb: 'QR labels, shared stock and low-stock alerts', need: 'volunteering', pages: [], home: '#volunteering/inventory', groups: function () { return []; } },
    /* wave193: Steel (01/10/26): "a new app called Fundraising that holds: Fundraising Events, Donor relations (Donor Program), Events
       Calendar, Fundraising Event Sops (as it's own page), Grants". One page (#fund) with sections by address, plus wave124's Events page */
    fund: { id: 'fund', label: 'Fundraising', color: ORANGE, ic: 'heart', blurb: 'Events, donors, grants and the money they bring', pages: ['fund', 'fundevents'], need: 'fund', home: '#fund',
      groups: function () {
        var waiting = 0; try { var W = window.w193 && window.w193.state ? window.w193.state() : null; waiting = W ? W.finds.filter(function (x) { return x.status === 'new'; }).length : 0; } catch (e) { waiting = 0; }
        return [{ label: 'Fundraising', items: [
          { h: '#fund', l: 'Overview', ic: 'home', page: 'fund' },
          { h: '#fundevents', l: 'Events', ic: 'cal', page: 'fundevents' },
          { h: '#fund/calendar', l: 'Calendar', ic: 'cal', page: 'fund' },
          { h: '#fund/donors', l: 'Donor program', ic: 'people', page: 'fund' },
          { h: '#fund/sops', l: 'Event SOPs', ic: 'clip', page: 'fund' }
        ] }, { label: 'Grants', items: [
          { h: '#fund/grants', l: 'Pipeline', ic: 'list', page: 'fund' },
          { h: '#fund/grants/found', l: 'Found for you', ic: 'search', page: 'fund', n: waiting || null },
          { h: '#fund/grants/funders', l: 'Funders', ic: 'db', page: 'fund' },
          { h: '#fund/grants/write', l: 'Writer', ic: 'pen', page: 'fund' },
          { h: '#fund/grants/playbook', l: 'Playbook', ic: 'book', page: 'fund' },
          { h: '#fund/grants/facts', l: 'Fact base', ic: 'star', page: 'fund' }
        ] }];
      }
    },
    /* wave225: Steel (09/10/26): "build it entirely on the content calendar. Make it the most sophisticated content calendar possible.
       Consider making it an app in the hub." The Content Studio: the calendar and the analytics move in, with the queue, approvals,
       the comments inbox, the library, tracked links and the link-in-bio page, a report, and the platform connections. One page
       (#studio and its sections by address), plus wave121's #contentcal and wave120's #socialstats, framed by the app. */
    /* wave298: Program Builder, the Program Development team's app (#programs) */
    programs: { id: 'programs', label: 'Program Builder', color: '#2E7D74', ic: 'chart', blurb: 'Who we serve, what they tell us, and our programs', pages: ['programs'], need: 'programs', home: '#programs',
      groups: function () { return [{ label: 'Program Builder', items: [
        { h: '#programs', l: 'Dashboard', ic: 'chart', page: 'programs' },
        { h: '#programs/forms', l: 'Forms', ic: 'list', page: 'programs' },
        { h: '#programs/kpis', l: 'Programs and KPIs', ic: 'target', page: 'programs' },
        { h: '#programs/improve', l: 'Improvements', ic: 'check', page: 'programs' },
        { h: '#programs/library', l: 'Library', ic: 'form', page: 'programs' }
      ] }]; } },
    studio: { id: 'studio', label: 'Content Studio', color: '#B4467A', ic: 'spark', blurb: 'Plan, approve, publish, answer and measure', pages: ['studio', 'contentcal', 'socialstats'], need: 'studio', home: '#studio',
      groups: function () {
        var n = { appr: null, inbox: null, msg: null, tags: null }; try { var W = window.w225 && window.w225.counts ? window.w225.counts() : null; if (W) { n.appr = W.approvals || null; n.inbox = W.inbox || null; n.msg = W.messages || null; n.tags = W.hashtags || null; } } catch (e) { /* fine */ }
        /* wave306: five areas; an item lights for the addresses in its also list (isOn), the area's pages are tabs (#w306tabs) */
        var al = function (k) { try { return window.w306 ? window.w306.railAlso(k) : []; } catch (e) { return []; } };
        var sum = function (a, b) { return (a || 0) + (b || 0) || null; };
        return [{ label: 'Content Studio', items: [
          { h: '#studio', l: 'Today', ic: 'home', page: 'studio' },
          { h: '#contentcal', l: 'Plan', ic: 'cal', page: 'contentcal', n: n.appr, also: al('plan') },
          { h: '#studio/inbox', l: 'Inbox', ic: 'chat', page: 'studio', n: sum(n.inbox, n.msg), also: al('inbox') },
          { h: '#studio/web', l: 'Results', ic: 'chart', page: 'studio', also: al('results') },
          { h: '#studio/library', l: 'Toolkit', ic: 'book', page: 'studio', also: al('toolkit') }
        ] }];
      },
      actions: [{ k: 'newpost', l: 'New post', ic: 'plus' }]
    },
    admin: { id: 'admin', label: 'Admin centre', color: SLATE, ic: 'shield', blurb: 'Access, security, the AI models, the Hub itself', pages: ['adminpanel', 'activity'], home: '#adminpanel/people',
      groups: function () {
        return [{ label: 'Admin', items: adminSections() }, { label: 'Audit', items: [{ h: '#activity', l: 'Activity', ic: 'list', page: 'activity' }] }];
      }
    }
  };
  var ORDER = ['hub', 'strategy', 'volunteer', 'programs', 'crm', 'fund', 'studio', 'hr', 'finance', 'admin', 'storage'];   /* the Storage unit shortcut comes last, so it takes no other app's place on Home; Operations Montreal has it under Your apps (TEAM_APPS) */   /* wave225: the Content Studio after Fundraising */   /* wave193: the Fundraising app, before HR and Finance */   /* wave274 (one app): Toronto is a city of the Volunteer Manager, no longer a tile of its own */
  /* wave274 (one app): every app that frames pages, in the launcher's order with each app's cities in its place
     (hub, strategy, volunteer, toronto, crm, ...): who owns a page, and the body class each one sets */
  var FRAMES = []; ORDER.forEach(function (id) { (APPS[id].cities || [id]).forEach(function (c) { if (APPS[c] && FRAMES.indexOf(c) < 0) FRAMES.push(c); }); });
  /* 01/10/26: Steel: "I'd like to add an app in the dashboard that links to our website home page" and "but it opens up in a
     seperate tab". A link, not an app: it frames no pages, so it sits under the apps (the launcher and the phone menu's
     tiles) for everyone who has them, and opens welfareavenue.com in a new tab while the Hub stays where it was */
  var LINKS = [{ id: 'website', label: 'Website', color: GOLD, ic: 'globe', blurb: 'welfareavenue.com, in a new tab', url: 'https://welfareavenue.com/' }];

  /* ---------- who can open what: the menu already knows (a hidden tab is a page this person cannot open) ---------- */
  function tab(id) { var b = document.getElementById('tabBar'); return b ? b.querySelector('.tab[data-tab="' + id + '"]') : null; }
  function allowed(id) { var t = tab(id); return !!t && t.style.display !== 'none' && !!document.getElementById(id); }
  /* wave262 (Steel, 20/10/26: "allow them to look through the apps that are available to them"): the apps that belong to a
     person's team come first as Your apps; the other apps they can open follow under More apps. Nothing is taken away.
     Admins and the Executive profile have every app as theirs.
     wave279b (Steel, 05/11/26: "Yes, next release"): Toronto staff could already open the CRM, but their Your apps was empty;
     the CRM is now theirs.
     wave283 (CRM slice 1, Phase 3): Marketing also has the CRM, and Toronto also has the Volunteer Manager. */
  var TEAM_APPS = { marketing: ['studio', 'crm'], fundraising: ['fund', 'crm'], opsmtl: ['volunteer', 'storage'], hr: ['hr'], progdev: ['strategy'], opsto: ['volunteer', 'crm'], board: [] };   /* wave274 (one app): the Toronto team's apps are the Volunteer Manager (it opens Toronto for them) and wave279b's CRM, as the CRM rebuild (wave283) also gives them */
  /* wave284: the CRM rail's Imports item, for import_admin (admins) only, as the CRM page knows it (wa_my_caps through window.w152.can) */
  function importsOk() { try { return !!(window.w152 && window.w152.can && window.w152.can('import_admin')); } catch (e) { return false; } }
  function myProfile() {
    try { var r = (typeof WA40_MINE !== 'undefined' && WA40_MINE) || null; if (r && r.role === 'admin') return 'admin'; if (r && r.profile) return String(r.profile); } catch (e) { /* fine */ }
    try { return (typeof WA_ME !== 'undefined' && WA_ME && WA_ME.department) || ''; } catch (e) { return ''; }
  }
  function yours() {
    var can = ORDER.filter(function (id) { return id !== 'hub' && appOk(id); });
    var p = myProfile(), mine = TEAM_APPS[p];
    if (!mine || p === 'admin' || p === 'executive' || p === 'exec') return { yours: can, more: [], all: true };
    var y = can.filter(function (id) { return mine.indexOf(id) >= 0; });
    return { yours: y, more: can.filter(function (id) { return y.indexOf(id) < 0; }), all: false };
  }
  function appOk(id) {
    if (boardMode() || !staffOk()) return false;
    var a = APPS[id]; if (!a) return false;
    if (id === 'hub') return true;
    if (a.cities) return a.cities.some(ownOk);   /* wave274 (one app): the Volunteer Manager is there when either city is */
    return ownOk(id);
  }
  /* an app's (or a city's) own pages, the launcher's rule before wave274 (one app) */
  function ownOk(id) {
    if (boardMode() || !staffOk()) return false;
    var a = APPS[id]; if (!a) return false;
    if (id === 'hub') return true;
    if (a.need) return allowed(a.need);   /* wave193: the Fundraising app needs its own page; the Events calendar alone (finance staff, wave124) opens no app */
    return a.pages.some(allowed);
  }
  /* ---------- wave274 (one app): the cities of an app ----------
     A city is offered when the person may open its page (the menu's rule: wa40Allowed and wave127's profiles decide). With two
     the rail and the phone's menu show the switch; with one there is no switch and the tile opens it. */
  var KEY_CITY = 'wa274.city';   /* the last city this person used (a convenience of this browser only) */
  function tileOf(id) { var a = APPS[id]; return a && a.of && APPS[a.of] ? a.of : id; }
  function citiesOf(id) { var t = APPS[tileOf(id)]; return t ? (t.cities || [t.id]) : []; }
  function cities(id) { return citiesOf(id).filter(ownOk); }
  /* where the tile opens: the last city used, else the profile's own city (opsto: Toronto), else the first (Montreal) */
  function cityFor(id) {
    var cs = cities(id); if (cs.length < 2) return cs[0] || id;
    var last = read(KEY_CITY); if (last && cs.indexOf(last) >= 0) return last;
    var p = myProfile(), mine = cs.filter(function (c) { return APPS[c].team && APPS[c].team === p; })[0];
    return mine || cs[0];
  }
  function items(app) {
    var a = APPS[app]; if (!a || !a.groups) return [];
    var gs = a.groups().map(function (g) { return { label: g.label, solo: !!g.solo, items: g.items.filter(function (it) { return allowed(it.page); }) }; }).filter(function (g) { return g.items.length; });
    /* wave164: an app with one group named after itself (Finance, the HR centre) shows no group heading: it only repeated the app's name */
    if (gs.length === 1 && fold(gs[0].label).replace(/s$/, '') === fold(a.label).replace(/s$/, '')) gs[0].solo = true;
    return gs;
  }
  function firstHash(app) { var gs = items(app); return gs.length ? gs[0].items[0].h : (APPS[app] && APPS[app].home) || '#mypage'; }

  /* ---------- where we are ---------- */
  function hashNow() { try { return decodeURIComponent(location.hash || ''); } catch (e) { return location.hash || ''; } }
  function pageOf(h) { return String(h || '').replace(/^#/, '').split('/')[0]; }
  /* the app that owns a page (every app page opens its app's frame; the Hub keeps the rest) */
  function ownerOf(pg) { for (var i = 0; i < FRAMES.length; i++) { var a = APPS[FRAMES[i]]; if (a.pages.indexOf(pg) >= 0) return a.id; } return null; }   /* wave274 (one app): the cities too (Toronto owns #toronto) */
  function current() {
    var pg = pageOf(hashNow());
    if (boardMode() || !staffOk()) return null;
    var id = ownerOf(pg);
    return id && ownOk(id) ? id : null;   /* wave274 (one app): the city's own pages, not its tile's (Toronto alone never frames #volunteering) */
  }
