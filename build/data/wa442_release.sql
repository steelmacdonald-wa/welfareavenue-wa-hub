do $wa442$
declare blk text := $b$  /* wave442 (19/12/26, Steel: "yes" to the donation tracking tag): Google Ads conversion measurement for the Ad Grant.
     The Google tag loads on every view of the page, so an ad click that lands here keeps its click id, and the thank-you
     sends one conversion per completed gift: the amount in CAD and the Stripe session id as the transaction id (Google
     drops a second send with the same id). Nothing about the donor is sent. A preview, an unfinished gift and a bank debit
     still waiting send nothing. If Google cannot be reached, the page carries on as before. */
  var GADS = 'AW-11436485356', GADS_DONATION = GADS + '/dsRSCKPgmtAdEOzVq80q';
  function gtag() { window.dataLayer.push(arguments); }
  function gadsLoad() {
    try {
      if (window.__waGads) return; window.__waGads = true;
      window.dataLayer = window.dataLayer || [];
      gtag('js', new Date()); gtag('config', GADS);
      var el = document.createElement('script'); el.async = true; el.src = 'https://www.googletagmanager.com/gtag/js?id=' + GADS;
      document.head.appendChild(el);
    } catch (e) { /* measurement never gets in the way of a gift */ }
  }
  function gadsDonation(id, b) {
    try {
      if (q.get('preview') || !b || !b.complete || b.waiting) return;
      var v = Number(b.amount) || 0; if (!(v > 0)) return;
      var k = 'wa_gads_' + String(id).slice(-24);
      try { if (window.localStorage.getItem(k)) return; window.localStorage.setItem(k, '1'); } catch (e2) { /* private browsing: the transaction id still stops a double count */ }
      gadsLoad();
      gtag('event', 'conversion', { send_to: GADS_DONATION, value: v, currency: String(b.currency || 'CAD').toUpperCase(), transaction_id: String(id).slice(-64) });
    } catch (e) { /* as above */ }
  }
  gadsLoad();
$b$; g text; h text;
begin
  select content into g from public.site_files where path='give/index.html';
  select content into h from public.site_files where path='_headers';
  if md5(g) <> '62081e25caf8c985252672ff894d4057' or md5(h) <> '92b9239c26354e357787318e2070c257' then raise exception 'live files changed, nothing written'; end if;
  g := replace(g, $a$  var sid = q.get('session_id');$a$, blk || $a$  var sid = q.get('session_id');$a$);
  g := replace(g, $c$      post({ type: 'state', paying: false, done: true });
      footer(o);$c$, $c$      post({ type: 'state', paying: false, done: true });
      gadsDonation(id, b);
      footer(o);$c$);
  h := replace(h, $x$https://checkout.stripe.com; style-src$x$, $x$https://checkout.stripe.com https://www.googletagmanager.com https://*.doubleclick.net https://www.googleadservices.com; style-src$x$);
  h := replace(h, $x$https://*.link.com; connect-src$x$, $x$https://*.link.com https://www.google.com https://www.google.ca https://*.doubleclick.net https://www.googleadservices.com https://www.googletagmanager.com; connect-src$x$);
  h := replace(h, $x$https://*.link.com; frame-src$x$, $x$https://*.link.com https://www.google.com https://www.google.ca https://*.doubleclick.net https://www.googleadservices.com https://www.googletagmanager.com https://pagead2.googlesyndication.com https://*.google-analytics.com; frame-src$x$);
  h := replace(h, $x$https://*.link.com; frame-ancestors 'self' https://welfareavenue.com$x$, $x$https://*.link.com https://td.doubleclick.net https://www.googletagmanager.com; frame-ancestors 'self' https://welfareavenue.com$x$);
  if md5(g) <> '3b3e71374d5962197da3d15839b65558' or md5(h) <> '3d1c80df8b3e80fd43bc5f24c682a119' then raise exception 'result does not match the tested files, nothing written'; end if;
  update public.site_files set content = g, updated_at = now() where path='give/index.html';
  update public.site_files set content = h, updated_at = now() where path='_headers';
end $wa442$;