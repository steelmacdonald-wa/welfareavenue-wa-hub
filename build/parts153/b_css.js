
  /* ---------- styles ---------- */
  var css = ''
    + '.w153i{width:18px;height:18px;flex:0 0 auto;}'
    /* the dock at the bottom of the menu */
    + 'nav.wa-nav{display:flex;flex-direction:column;align-items:stretch;}'
    + 'nav.wa-nav #waNavToggle{align-self:flex-start;}'
    + 'nav.wa-nav #tabBar{flex:0 0 auto;}'
    + 'nav.wa-nav{padding-bottom:0 !important;}'
    + '#w153dock{position:sticky;bottom:0;margin:auto -12px 0;padding:10px 12px 14px;background:var(--wa-card);border-top:1px solid rgba(16,63,57,.10);display:flex;align-items:center;gap:8px;flex:0 0 auto;z-index:3;}'
    + '#w153dock .w153grid{display:inline-flex;align-items:center;gap:9px;border:none;background:rgba(16,63,57,.07);color:' + GREEN + ';border-radius:12px;padding:8px 12px 8px 10px;font-family:' + BODY + ';font-size:13px;font-weight:700;cursor:pointer;}'
    + '#w153dock .w153grid:hover,#w153dock .w153grid[aria-expanded="true"]{background:' + GREEN + ';color:' + CREAM + ';}'
    + '#w153dock .w153grid .w153i{width:20px;height:20px;}'
    + '#w153dock .w153back{display:none;align-items:center;gap:6px;border:none;background:none;color:' + GREEN + ';font-family:' + BODY + ';font-size:12.5px;font-weight:600;cursor:pointer;padding:6px 8px;border-radius:10px;margin-left:auto;white-space:nowrap;}'
    + 'body.w153app #w153dock .w153grid span{display:none;}'
    + '#w153dock .w153back:hover{background:rgba(16,63,57,.07);}'
    + 'body.w153app #w153dock .w153back{display:inline-flex;}'
    + '#w153dock .w153grid:focus-visible,#w153dock .w153back:focus-visible,#w153pop .w153tile:focus-visible,#w153rail .w153it:focus-visible{outline:2px solid ' + GOLD + ';outline-offset:2px;}'
    /* the launcher */
    + '#w153pop{display:none;position:fixed;left:12px;bottom:66px;width:250px;background:var(--wa-card);border:1px solid rgba(16,63,57,.12);border-radius:18px;box-shadow:0 22px 60px -14px rgba(16,63,57,.35);padding:12px;z-index:240;font-family:' + BODY + ';}'
    + '#w153pop.open{display:block;}'
    + '#w153pop .w153ph{font-family:' + HEAD + ';font-weight:600;font-size:13px;letter-spacing:1.4px;text-transform:uppercase;color:' + MUTED + ';padding:2px 6px 10px;}'
    + '#w153pop .w153tiles{display:flex;flex-direction:column;gap:6px;}'
    + '#w153pop .w153tile{display:grid;grid-template-columns:32px minmax(0,1fr);grid-template-rows:auto auto;column-gap:12px;row-gap:1px;align-items:center;border:1px solid rgba(16,63,57,.08);background:' + CREAM + ';border-radius:14px;padding:8px 10px;cursor:pointer;text-align:left;font-family:' + BODY + ';color:' + INK + ';}'
    + '#w153pop .w153tile .w153ai{grid-row:1 / span 2;}'
    + '#w153pop .w153tile:hover{border-color:rgba(16,63,57,.3);background:rgba(16,63,57,.05);}'
    + '#w153pop .w153tile.on{border-color:' + GREEN + ';box-shadow:inset 0 0 0 1px ' + GREEN + ';}'
    + '#w153pop .w153tile b{font-size:13px;font-weight:700;line-height:1.2;}'
    + '#w153pop .w153tile small{font-size:11px;color:' + MUTED + ';line-height:1.3;}'
    /* 01/10/26: the website link under the apps (green on the gold tile; the arrow says it opens elsewhere) */
    + '#w153pop{max-height:calc(100vh - 120px);overflow-y:auto;}'
    /* wave274: with Toronto Volunteers the launcher had ten apps; on a screen up to 960 px tall each blurb kept to one line, so every app and the Website link fit without scrolling.
       wave274 (one app): nine apps again (771 px with every blurb whole, in a box of 100vh - 120): whole blurbs from 900 px tall, one line below */
    + '@media (max-height:899px){#w153pop .w153tile small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}}'
    + '#w153pop .w153ph.w262ph{padding-top:12px;}'
    + '#w153pop .w153sep{height:1px;background:rgba(16,63,57,.10);margin:4px 6px;}'
    + '#w153pop a.w153tile{text-decoration:none;}'
    + '#w153pop .w153ext .w153ai{color:' + GREEN + ';}'
    + '#w153pop .w153ext b{display:inline-flex;align-items:center;gap:5px;}'
    + '#w153pop .w153ext .w153xi{width:12px;height:12px;color:' + MUTED + ';}'
    + '.w153ai{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;color:' + CREAM + ';flex:0 0 auto;}'
    + '.w153ai .w153i{width:18px;height:18px;}'
    /* an app's pages leave the Hub's menu (the buttons stay in the DOM: they carry the access rule and the routing) */
    /* wave163: the Strategy pages and Partners too, and the group wave134 keeps the apps' pages in */
    + 'nav.wa-nav #tabBar .tab[data-tab="crm"],nav.wa-nav #tabBar .tab[data-tab="hrcentre"],nav.wa-nav #tabBar .tab[data-tab="finances"],nav.wa-nav #tabBar .tab-group[data-w42g="admin"],'
    + 'html:not(.w163dir) nav.wa-nav #tabBar .tab[data-tab="orggoals"],nav.wa-nav #tabBar .tab[data-tab="goals"],nav.wa-nav #tabBar .tab[data-tab="projects"],nav.wa-nav #tabBar .tab[data-tab="goalmap"],html:not(.w163dir) nav.wa-nav #tabBar .tab[data-tab="partners"],nav.wa-nav #tabBar .tab[data-tab="volunteering"],nav.wa-nav #tabBar .tab[data-tab="toronto"],nav.wa-nav #tabBar .tab[data-tab="fund"],body.w193has nav.wa-nav #tabBar .tab[data-tab="fundevents"],nav.wa-nav #tabBar .tab-group[data-w42g="apps"]{display:none !important;}'   /* wave274: Toronto Volunteers' page too */   /* wave193: the Fundraising app's pages leave the menu; whoever has no app (directors, finance staff) keeps the Events calendar where it was */   /* directors keep Partners in their menu (they open no apps) */
    /* the app frame: the rail replaces the menu */
    + '#w153rail{display:none;flex:1 1 auto;font-family:' + BODY + ';}'
    + 'body.w153app nav.wa-nav #tabBar{display:none !important;}'
    + 'body.w153app #w153rail{display:block;}'
    + '#w153rail .w153ah{display:flex;align-items:center;gap:10px;padding:2px 8px 14px;margin-bottom:6px;border-bottom:1px solid rgba(16,63,57,.10);}'
    + '#w153rail .w153ah b{display:block;font-family:' + HEAD + ';font-weight:600;font-size:22px;letter-spacing:.6px;text-transform:uppercase;color:' + GREEN + ';line-height:1;}'
    + '#w153rail .w153ah small{display:block;font-size:11.5px;color:' + MUTED + ';margin-top:3px;}'
    /* wave274 (one app): the city switch, Montreal | Toronto, under the app's name in the rail (and in the phone's menu, wave163's sheet).
       The pressed city takes its own colour (Montreal green, Toronto purple, --w153cc). Press feedback only: scale(0.97) in 160 ms;
       the colour changes with the page, without a transition (switching cities is a page change, not an animation) */
    + '#w153rail .w153ah.w153ahc{flex-wrap:wrap;row-gap:12px;}'
    + '#w153rail .w153ah.w153ahc > div:not(.w153city){flex:1 1 0;min-width:0;}'
    + '#w153rail .w153ah .w153city{flex:1 0 100%;}'
    + '.w153city{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;border-radius:12px;background:rgba(16,63,57,.07);box-sizing:border-box;font-family:' + BODY + ';}'
    + '.w153city button{min-height:34px;margin:0;padding:0 8px;border:0;border-radius:9px;background:none;color:' + GREEN + ';font-family:' + BODY + ';font-size:13px;font-weight:600;line-height:1.1;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
    + '-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;touch-action:manipulation;transition:transform 160ms cubic-bezier(0.23, 1, 0.32, 1);}'
    + '.w153city button[aria-pressed="true"]{background:var(--w153cc,' + GREEN + ');color:' + CREAM + ';font-weight:700;box-shadow:0 1px 2px rgba(16,63,57,.20);cursor:default;}'
    + '.w153city button:active{transform:scale(0.97);}'
    + '.w153city button:focus-visible{outline:2px solid ' + GREEN + ';outline-offset:2px;}'
    + '@media (hover:hover) and (pointer:fine){.w153city button[aria-pressed="false"]:hover{background:var(--wa-card);}}'
    + '@media (prefers-reduced-motion:reduce){.w153city button{transition:none;}.w153city button:active{transform:none;opacity:.85;}}'
    + '#w163sheet .w153city{margin:2px 16px 8px;}'
    + '@media (max-width:900px){.w153city button{min-height:44px;font-size:15px;}}'
    + '#w153rail .w153sh{font-family:' + HEAD + ';font-weight:600;font-size:12.5px;letter-spacing:1.6px;text-transform:uppercase;color:' + MUTED + ';padding:12px 12px 4px;}'
    + '#w153rail .w153it{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:7px 12px;border-radius:10px;border:none;background:none;font-family:' + BODY + ';font-weight:500;font-size:13.5px;color:var(--wa-text);line-height:1.3;cursor:pointer;text-decoration:none;box-sizing:border-box;}'
    + '#w153rail .w153it .w153i{width:17px;height:17px;color:' + MUTED + ';}'
    + '#w153rail .w153it:hover{background:rgba(16,63,57,.06);color:' + GREEN + ';}'
    + '#w153rail .w153it.on{background:rgba(16,63,57,.10);color:' + GREEN + ';font-weight:700;}'
    + '#w153rail .w153it.on .w153i{color:' + GREEN + ';}'
    /* wave164: a section's count (the HR centre's tabs had them) */
    + '#w153rail .w153it .w153n{margin-left:auto;font-size:11px;font-weight:700;color:' + GREEN + ';background:rgba(16,63,57,.08);border-radius:999px;padding:1px 8px;}'
    + '#w153rail .w153next{margin:14px 8px 6px;padding:10px 12px;border-radius:12px;background:rgba(220,165,39,.12);border:1px dashed rgba(220,165,39,.6);font-size:12px;color:' + INK + ';line-height:1.45;}'
    + '#w153rail .w153next b{display:block;font-family:' + HEAD + ';font-weight:600;font-size:12.5px;letter-spacing:1.4px;text-transform:uppercase;color:#6b4d05;margin-bottom:4px;}'
    + '#w153rail .w153next span{display:inline-flex;align-items:center;gap:5px;margin:2px 8px 2px 0;color:' + MUTED + ';}'
    + '#w153rail .w153next .w153i{width:14px;height:14px;}'
    /* the app bar above the page */
    + '#w153bar{display:none;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border-radius:14px;background:var(--wa-card);border:1px solid rgba(16,63,57,.08);font-family:' + BODY + ';}'
    + 'body.w153app #w153bar{display:flex;}'
    + '#w153bar .w153bc{display:flex;align-items:center;gap:10px;min-width:0;}'
    + '#w153bar .w153bc b{font-family:' + HEAD + ';font-weight:600;font-size:18px;letter-spacing:.6px;text-transform:uppercase;color:' + GREEN + ';}'
    /* wave163: the arrow and the grey go to where you are, never to the app's icon tile (it read \u203a, a faded icon) */
    + '#w153bar .w153bc > span:not(.w153ai){font-size:13.5px;color:' + MUTED + ';}'
    + '#w153bar .w153bc > span:not(.w153ai)::before{content:"\\203A";margin:0 8px 0 2px;color:rgba(16,63,57,.35);}'
    + '#w153bar .w153acts{margin-left:auto;display:flex;gap:8px;align-items:center;}'
    + '#w153bar .w153btn{display:inline-flex;align-items:center;gap:6px;border:none;border-radius:999px;padding:8px 14px;background:' + GREEN + ';color:' + CREAM + ';font-family:' + BODY + ';font-size:13px;font-weight:700;cursor:pointer;}'
    + '#w153bar .w153btn:hover{background:#0c332e;}'
    + '#w153bar .w153btn .w153i{width:15px;height:15px;}'
    + '#w153bar .w153menu{display:none;align-items:center;gap:6px;border:1px solid rgba(16,63,57,.18);border-radius:999px;padding:7px 12px;background:none;color:' + GREEN + ';font-family:' + BODY + ';font-size:12.5px;font-weight:700;cursor:pointer;}'
    + 'body.w153app.w153crm #crm > .w118mast .crumb{display:none;}'
    + '@media (min-width:901px){body.w153app.w153crm #crm .w152tabs{display:none;}}'
    /* wave176: the Volunteer Manager's rail repeats the page's chips (Text volunteers is in the app bar) */
    + '@media (min-width:901px){body.w153app.w153volunteer #volunteering .vl-sub{display:none;}}'
    /* wave176 refresh: in its own app the rail and the masthead say where you are, so the card's repeat title and intro go on wide screens */
    + '@media (min-width:901px){body.w153app.w153volunteer #volunteering > .card > h2[data-w118slim],body.w153app.w153volunteer #volunteering > .card > h2[data-w118slim] + p.w85p,body.w153app.w153volunteer #volunteering > .card > h2[data-w118slim] + p.w85p + p.read{display:none;}}'
    /* wave164: Steel: "It's a little repetitive here". Inside an app the app bar is the crumb, and on a computer the rail is the
       menu: the Finance page's tab strip and the HR centre's repeated the rail, so they go (phones keep them) */
    + 'body.w153app main .panel > .w118mast .crumb{display:none;}'
    + 'body.w153app.w153fund #fundevents > .w118mast .crumb{display:none;}'
    /* wave225: the Content Studio's pages leave the Hub menu for whoever opens the app (body.w225has); directors keep the calendar and the analytics */
    + 'nav.wa-nav #tabBar .tab[data-tab="studio"],body.w225has nav.wa-nav #tabBar .tab[data-tab="contentcal"],body.w225has nav.wa-nav #tabBar .tab[data-tab="socialstats"]{display:none !important;}'
    + 'body.w153app.w153studio #contentcal .w116crumb,body.w153app.w153studio #socialstats .w116crumb{display:none;}'   /* wave193: wave124's masthead keeps its own crumb element */
    + '@media (min-width:901px){body.w153app.w153finance #finances #w94nav,body.w153app.w153hr #hrcentre .w47tabs{display:none !important;}}'
    /* search everything: contacts */
    + '#searchResults .sr .sr-type.w153c{background:rgba(42,140,122,.14);color:' + TEAL + ';}'
    /* the gifts tab in the CRM */
    /* task 10b (UI review rows 5 and 21): the amount column right-aligned in tabular figures and wide enough for $1,000,000.00; every column
       may shrink (minmax(0,\u2026)) so a long email or campaign wraps in its cell, never past the card */
    + '#crm .w153gifts .w152lh,#crm .w153gifts .w152row{grid-template-columns:104px minmax(0,1.4fr) 128px minmax(0,1fr) minmax(0,1fr);}'
    + '#crm .w153gifts .w152row{cursor:default;}#crm .w153gifts .w152row>span{min-width:0;}'
    + '#crm .w153gifts .w152row .amt{font-weight:700;color:' + GREEN + ';text-align:right;font-variant-numeric:tabular-nums;}#crm .w153gifts .w152lh .amt{text-align:right;}'
    + '#crm .w153gifts .w152row .amt b{font-weight:700;white-space:nowrap;}#crm .w153gifts .dn,#crm .w153gifts .cp{overflow-wrap:anywhere;}'
    + '#crm .w153gifts .w152row a{color:' + GREEN + ';font-weight:600;text-decoration:none;}'
    + '#crm .w153gifts .w152row a:hover{text-decoration:underline;}'
    + '#crm .w153gifts .rc{font-size:12px;color:' + MUTED + ';}'
    + '#crm .w153gifts .rc a{font-weight:500;}'
    + '#crm .w153gtot{margin:6px 0 10px;font-size:13px;color:' + MUTED + ';}'
    + '#crm .w153gtot b{color:' + INK + ';}'
    /* phones */
    + '@media (max-width:900px){'
    + '#w153pop{left:12px;right:12px;width:auto;bottom:calc(82px + env(safe-area-inset-bottom));}'
    + '#w153bar{position:sticky;top:0;z-index:40;margin:0 0 10px;box-shadow:0 8px 24px -12px rgba(16,63,57,.25);}'
    + '#w153bar .w153menu{display:inline-flex;}'
    + '#w153bar .w153acts{margin-left:0;width:100%;justify-content:space-between;}'
    + '#crm .w153gifts .w152lh{display:none;}'
    /* task 10b: a gift as a card: who and how much, then the campaign and the date, then the receipt */
    + '#crm .w153gifts .w152row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"dn amt" "cp wh" "rx rx";gap:4px 12px;align-items:start;}'
    + '#crm .w153gifts .w152row>.dn{grid-area:dn;}#crm .w153gifts .w152row>.amt{grid-area:amt;}#crm .w153gifts .w152row>.cp{grid-area:cp;font-size:12.5px;}'
    + '#crm .w153gifts .w152row>.wh{grid-area:wh;text-align:right;font-size:12.5px;color:' + MUTED + ';white-space:nowrap;}#crm .w153gifts .w152row>.rx{grid-area:rx;}'
    + '}';
  if (!document.getElementById('wa153css')) { var st = document.createElement('style'); st.id = 'wa153css'; st.textContent = css; document.head.appendChild(st); }
