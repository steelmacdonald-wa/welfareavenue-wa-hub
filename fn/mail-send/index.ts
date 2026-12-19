// v9 (16/12/26, wave391): campaign_check and campaign_queue accept a Send with picked lists or tags and no single list (crm_campaigns.audience_lists, audience_tags).
// v8 (10/11/26): a template's design.cc copies team addresses on our domain on its real sends (sendRow).
// Welfare Avenue: mail-send (v5, 30/09/26 Toronto, wave185; v4 wave182; v3 wave157; v2 wave155; v1.1 wave154: links styled before the button is built, footer line once)
// v7 (wave282, 06/11/26, not deployed): Steel's email rule of 5 Nov 2026 lives in crm_email_permission (newsletters and fundraising go to anyone
//   not unsubscribed). set_settings no longer takes mail_fundraising_exemption (the setting is deleted). send and receipt answer
//   {ok:false, reason:'do not contact'} (with status suppressed and basis do not contact, which the CRM page reads) when the rule says do not contact,
//   and never call Resend. receipt is allowed for anyone who passes wa_can('gifts_edit') (team leads, admins, named finance people), not only admins.
//   campaign_check adds first_contacts: how many of the audience crm_email_first_contact counts as a first contact (asked as the signed-in person).
//   The footer's reason follows the permission basis: an email sent under the WA rule says RULE_REASON (placeholder words for Steel to approve)
//   instead of "you said yes to our news, or gave or volunteered with us in the last two years", which would be untrue for them.
// v6 (wave273): who an email comes from and who replies reach. app_config mail_senders routes a template to volunteer@,
//   operations@ or job@ (send also takes route); reply_to, on our domain, is the person handling that volunteer or organization.
//   Without a reply_to, replies go to the address it came from. Campaigns that name their own sender keep it.
// v5 (wave185): receipts by email. receipt {receipt_id, to?} sends the donor one email that thanks them and carries their
//   official receipt as a PDF (the receipts bucket; receipt-pdf draws it first when it is missing), in English or French
//   (the donor's language on the receipt), through the permission rule as a transactional message. In test mode the
//   email goes to a test recipient instead (is_test, the receipt not marked emailed); live, to the donor, and the
//   receipt is marked emailed (crm_receipt_emailed). Callers: an admin (Email it in Receipts) or the automation
//   (stripe-events after an online gift, x-wa-secret). Attachments ride on the send (Resend attachments, base64).
// v4 (wave182): volunteers' itineraries by email. wa182_itinerary_tick queues one crm_email_sends row per itinerary
//   send (template volunteer_itinerary, kind transactional, meta.source 'itinerary' with the roster row and its token);
//   the pump sends those first (crm_claim_queued(p_limit, 'itinerary')), rendered here from the volunteer's own page
//   data (volunteer_confirm_get): the season's photo, their role, when and where they start, their day in short, the
//   team's note, the WhatsApp group, their team, and a button to their full itinerary (hub.welfareavenue.com/c/<token>?it=1).
//   The storage codes are never in the email (they stay on the page). New actions for the Hub's Send itineraries window:
//   itinerary_preview {roster_id, note?, is_update?} (the email as it will look) and itinerary_test {roster_id, note?,
//   is_update?} (sent to the caller's own team address or a test recipient, marked as a test). The mail_mode rule is
//   unchanged: in test mode only the test recipients get an itinerary.
// v3 (wave157): the automations' emails. crm_automation_advance queues one row per run and step (automation_id,
//   automation_run_id, step_id, the content in meta.content); the pump sends them first, within the daily cap only
//   (crm_claim_queued(p_limit, 'automation')), then the campaigns within both caps ('campaign'). In test mode only a
//   test address, or a test run's own team address, gets an automation's email; anything else is cancelled with the
//   reason, and campaigns wait as before. Also fixed: a {{placeholder}} typed inside a message (headline, body, button)
//   is now filled like the subject (wave155 inserted those words without filling them).
// v12 (wave406): blocks in written messages; campaign_schedule, campaign_unschedule, campaign_due (cron); copies to teammates (cc_team); people added by hand.
// v11 (wave401): a [photo: link | words] line in a written message becomes a photo (one, or two or three side by side).
// v10 (wave400): campaign_test sends to several teammates at once (people or whole teams), never outside the team.
// v2: campaigns (campaign_check, campaign_queue, campaign_pump, campaign_cancel, campaign_test), the volunteer kind,
//   a sender per campaign (any @domain address), a daily cap for Resend's free plan (mail_daily_cap, mail_campaign_daily_cap),
//   preview with subject, preheader and kind overrides, a test to the caller's own staff address.
// The CRM's email engine, on Resend. Sends one message to one contact from welfareavenue.com in the brand
// layout, after the CASL rule (crm_email_permission) says yes, and logs it in crm_email_sends and on the
// contact's timeline (crm_interactions, source resend). Also the setup the Email tab drives: the sending
// domain in Resend (the DNS records Steel adds at Namecheap), the webhook (its signing secret goes straight
// into the vault through wa_vault_set), the templates, the settings, a preview, a test send.
// Purpose: step 2 of the 27/09/26 plan (the email foundation). Trigger: the CRM's Email tab and a contact's
//   page (staff JWT), later the automations (x-wa-secret through call_edge).
// Auth: a staff JWT (@welfareavenue.com or Steel's gmail) with the CRM page (wa_page_ok('crm')), or
//   x-wa-secret (WA_TRIGGER_SECRET). Admin-only actions check get_my_role = admin (or the named admins).
// Modes: app_config mail_mode 'test' (default) lets mail go only to mail_test_recipients (Steel's addresses);
//   'live' lets it go to any contact the rule allows. Steel switches it in the Email tab: that is his OK.
// Actions (POST {action, ...}):
//   settings            -> the mail_* settings, whether the Resend key resolves, the domain and its records, the webhook
//   domain_setup        -> create welfareavenue.com in Resend (or read it) and return the DNS records     (admin)
//   domain_verify       -> ask Resend to verify, return the state                                        (admin)
//   webhook_setup       -> create the Resend webhook to mail-events, secret into the vault               (admin)
//   set_settings {..}   -> change from name/email, reply-to, mode, test recipients, postal address              (admin)
//   save_template {..}  -> edit a template's subject, preheader, bodies, active                          (admin)
//   refresh_consent     -> crm_refresh_implied_consent(), returns the counts                             (admin)
//   preview {template_key, contact_id?, vars?} -> subject, html, text as they would go out
//   test {template_key, to, vars?}   -> a real send to one of the test recipients only
//   send {contact_id, template_key, vars?} -> the real thing: rule, mode, render, Resend, log
//   campaign_check {campaign_id}   -> who the list holds, who the rule allows, who is held back and why, the cap, first contacts (v7)
//   campaign_queue {campaign_id}   -> live mode only: one queued send per allowed address, the held ones logged; starts the pump
//   campaign_pump                  -> takes queued sends (crm_claim_queued) within the daily cap, re-checks the rule, sends
//   campaign_cancel {campaign_id}  -> the sends still waiting are cancelled
//   campaign_test {campaign_id, to?} -> the campaign as it will look, to up to 25 people on the team (v10), test recipients or the caller
//   receipt {receipt_id, to?}      -> the thank-you with the official receipt PDF attached (wa_can gifts_edit, or the automation)
//   receipt_sample {to?, lang?}    -> the same email with a SAMPLE receipt attached, to a test recipient (admins)
//   itinerary_preview {roster_id, note?, is_update?, lang?} -> a volunteer's itinerary email as it will look (leaders, HR, admins)
//   itinerary_test {roster_id, to?, note?, is_update?, lang?} -> the same, sent to a test recipient or the caller's own team address
// Anyone with the CRM page may send a campaign (Steel, 27/09/26); the mode (test/live) still gates every real send.
// Tables: crm_email_templates, crm_email_sends, crm_interactions, crm_contacts, app_config, change_log.
// Secrets: RESEND_API_KEY (function secret, or the vault), WA_MAIL_SECRET (vault; signs unsubscribe links),
//   WA_TRIGGER_SECRET (vault). Nothing here logs a key.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const svc = createClient(SUPABASE_URL, SERVICE_KEY);
const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-wa-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const RESEND = 'https://api.resend.com';
const ADMINS = ['steel.macdonald@welfareavenue.com', 'steelmacdonald@gmail.com', 'suhaib.abdillahi@welfareavenue.com'];
const HUB_URL = 'https://hub.welfareavenue.com';
const SITE_URL = 'https://welfareavenue.com';
const CREAM = '#FFFAF2', GREEN = '#103F39', INK = '#1F201E', PURPLE = '#6F64AB', GOLD = '#DCA527';
const HEAD = "'Barlow Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif";
const BODY = "'Space Grotesk','Helvetica Neue',Arial,sans-serif";
const LOGO_CREAM = 'https://zwnmulmnvopclzcvytce.supabase.co/storage/v1/object/public/content-images/brand/logo-primary-cream-600.png';
const LOCKUP_CREAM = 'https://zwnmulmnvopclzcvytce.supabase.co/storage/v1/object/public/content-images/brand/logo-lockup-cream-600.png';
const LOGO_FR = LOGO_CREAM.replace('logo-primary-cream-600.png', 'logo-fr-primary-cream.png');
const LOCKUP_FR = LOGO_CREAM.replace('logo-primary-cream-600.png', 'logo-fr-lockup-cream.png');
const OVERLINE_FR: Record<string, string> = { transactional: 'De la part de notre équipe', newsletter: 'Nos nouvelles', fundraising: 'De la part de notre équipe', volunteer: 'Le bénévolat chez nous', test: 'Un test du Hub' };
const REASON_FR: Record<string, string> = { transactional: 'vous êtes en lien avec Welfare Avenue : une inscription, un service ou un don.', newsletter: 'vous avez accepté de recevoir nos nouvelles, ou vous avez donné ou fait du bénévolat avec nous au cours des deux dernières années.', fundraising: 'vous avez accepté de recevoir nos nouvelles, ou vous avez donné ou fait du bénévolat avec nous au cours des deux dernières années.', volunteer: 'vous avez postulé comme bénévole, ou fait du bénévolat, chez Welfare Avenue.', test: 'c’est un test que le Hub a envoyé à une adresse de l’équipe.' };
const KINDS = ['transactional', 'newsletter', 'fundraising', 'volunteer', 'test'];
const BULK = ['newsletter', 'fundraising', 'volunteer'];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function getSecret(name: string): Promise<string | null> {
  const { data, error } = await svc.rpc('get_secret', { secret_name: name });
  return error || !data ? null : String(data);
}
async function resendKey(): Promise<string | null> {
  return Deno.env.get('RESEND_API_KEY') || await getSecret('RESEND_API_KEY');
}
/* db (v7): the caller's own client (their JWT), for the functions that answer per signed-in person (wa_can, crm_email_first_contact) */
type Caller = { who: string; email: string; admin: boolean; db?: any };
async function caller(req: Request): Promise<Caller | null> {
  try { const g = req.headers.get('x-wa-secret'); if (g && g === (await getSecret('WA_TRIGGER_SECRET'))) return { who: 'automation', email: 'automation', admin: true }; } catch (_) { /* no */ }
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const asUser = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data } = await asUser.auth.getUser();
  const email = (data?.user?.email || '').toLowerCase();
  if (!(email.endsWith('@welfareavenue.com') || email === 'steelmacdonald@gmail.com')) return null;
  const ok = await asUser.rpc('wa_page_ok', { p_tab: 'crm' });
  if (ok.data === false) return null;
  const role = await asUser.rpc('get_my_role');
  const admin = String(role.data || '') === 'admin' || ADMINS.includes(email);
  return { who: 'staff', email, admin, db: asUser };
}
/* v7 (wave282): receipts follow wa_can('gifts_edit'), asked as the signed-in person */
async function canEditGifts(who: Caller): Promise<boolean> {
  if (!who.db) return false;
  const r = await who.db.rpc('wa_can', { p_cap: 'gifts_edit' });
  return !r.error && r.data === true;
}
/* v7 (wave282): how many of a Send's audience would get their first email from Welfare Avenue. crm_email_first_contact answers only staff, so it is
   asked as the signed-in person; people with express or implied consent never count, so only the other allowed people are asked, 25 at a time.
   null when it cannot be counted (the automation, or the function missing); the page then shows nothing. */
async function firstContacts(who: Caller, rows: { contact_id: number; allowed: boolean; basis: string }[]): Promise<number | null> {
  if (!who.db) return null;
  const ids = [...new Set(rows.filter(r => r.allowed && !/^(express consent|implied consent until)/.test(String(r.basis || ''))).map(r => Number(r.contact_id)))];
  let n = 0;
  for (let i = 0; i < ids.length; i += 25) {
    const res = await Promise.all(ids.slice(i, i + 25).map(id => who.db.rpc('crm_email_first_contact', { p_contact: id })));
    for (const r of res) { if (r.error) return null; if (r.data === true) n++; }
  }
  return n;
}
async function rs(key: string, method: string, path: string, body?: unknown, extra?: Record<string, string>): Promise<{ ok: boolean; status: number; body: any }> {
  const res = await fetch(RESEND + path, {
    method, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...(extra || {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let b: any = null; try { b = await res.json(); } catch (_) { b = null; }
  return { ok: res.ok, status: res.status, body: b };
}
async function settings(): Promise<Record<string, string>> {
  const { data } = await svc.from('app_config').select('key,value').like('key', 'mail_%');
  const out: Record<string, string> = {};
  (data || []).forEach((r: { key: string; value: string }) => { out[r.key] = r.value || ''; });
  return out;
}
async function setConfig(key: string, value: string): Promise<void> {
  await svc.from('app_config').upsert({ key, value, updated_at: new Date().toISOString() });
}
function listOf(s: string): string[] { return String(s || '').split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(Boolean); }
function esc(s: unknown): string { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string)); }
function isEmail(s: string): boolean { return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(s); }

/* ---------- rendering ---------- */
const RAW_KEYS = ['body_html', 'extra_html'];
function fill(tpl: string, vars: Record<string, string>, html: boolean): string {
  return String(tpl || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*(?:\|([^}]*))?\}\}/g, (_m, key: string, fb?: string) => {
    const v = vars[key];
    const has = v != null && String(v).trim() !== '';
    if (has) return html && !RAW_KEYS.includes(key) ? esc(v) : String(v);
    return fb != null ? fb : '';
  });
}
function styleInner(html: string): string {
  const P = `margin:0 0 16px;font-family:${BODY};font-size:16px;line-height:26px;color:${INK};`;
  const rule = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px;"><tr><td style="width:40px;height:3px;background-color:${GOLD};font-size:0;line-height:0;">&nbsp;</td></tr></table>`;
  return html
    .replace(/<a href="/g, `<a style="color:${PURPLE};text-decoration:underline;" href="`)
    .replace(/<a class="btn" href="([^"]*)">([\s\S]*?)<\/a>/g, (_m, href, label) =>
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:26px auto;"><tr><td style="background-color:${GOLD};border-radius:6px;">` +
      `<a href="${href}" style="display:inline-block;padding:14px 28px;font-family:${HEAD};font-weight:600;font-size:18px;letter-spacing:1px;text-transform:uppercase;color:${GREEN};text-decoration:none;">${label}</a></td></tr></table>`)
    .replace(/<h1>/g, `<h1 style="margin:0 0 18px;font-family:${HEAD};font-weight:500;font-size:40px;line-height:44px;text-transform:uppercase;letter-spacing:.5px;color:${GREEN};">`)
    .replace(/<h2>/g, `<h2 style="margin:24px 0 8px;font-family:${HEAD};font-weight:500;font-size:26px;line-height:30px;text-transform:uppercase;letter-spacing:.5px;color:${GREEN};">`)
    .replace(/<\/h2>/g, '</h2>' + rule)
    .replace(/<h3>/g, `<h3 style="margin:22px 0 8px;font-family:${BODY};font-weight:700;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:${GREEN};">`)
    .replace(/<p>/g, `<p style="${P}">`)
    .replace(/<(ul|ol)>/g, `<$1 style="margin:0 0 16px 22px;padding:0;">`)
    .replace(/<li>/g, `<li style="margin:0 0 8px;font-family:${BODY};font-size:16px;line-height:26px;color:${INK};">`)
    .replace(/<strong>/g, `<strong style="color:${GREEN};font-weight:700;">`)
    .replace(/<mark>/g, `<span style="background-color:${GOLD};color:${GREEN};padding:0 4px;">`).replace(/<\/mark>/g, '</span>')
    .replace(/<hr\s*\/?>/g, rule);
}
const REASON: Record<string, string> = {
  transactional: 'of your relationship with Welfare Avenue: a sign-up, a serving or a gift.',
  newsletter: 'you said yes to our news, or gave or volunteered with us in the last two years.',
  fundraising: 'you said yes to our news, or gave or volunteered with us in the last two years.',
  volunteer: 'you applied to volunteer, or volunteered, with Welfare Avenue.',
  test: 'it is a test the Hub sent to a team address.'
};
/* v7 (wave282): the footer's reason follows the permission basis. Someone emailed under the WA rule of 5 Nov 2026 (basis "not unsubscribed (WA rule
   of 5 Nov 2026)") may never have said yes or given or volunteered, so the newsletter line above would be untrue for them; they get RULE_REASON instead.
   PLACEHOLDER WORDS (wave282 review, 06/11/26): for Steel to approve before release. French when the person's language is French (crm_contacts.language),
   the way receipts and itineraries pick French; the rest of the footer stays as it is. Every other basis keeps the line above. */
const RULE_REASON: Record<string, string> = {
  en: "You're getting this because you've been in touch with Welfare Avenue. You can unsubscribe at any time.",
  fr: 'Vous recevez ce courriel parce que vous avez été en contact avec Welfare Avenue. Vous pouvez vous désabonner en tout temps.'
};
function reasonLine(kind: string, basis?: string | null, lang?: string | null): string {
  if (/^not unsubscribed \(WA rule/.test(String(basis || ''))) return RULE_REASON[String(lang || '').trim().toLowerCase().startsWith('fr') ? 'fr' : 'en'];
  return 'You are receiving this email because ' + (REASON[kind] || REASON.transactional);
}
const OVERLINE: Record<string, string> = { transactional: 'From the Welfare Avenue team', newsletter: 'News from Welfare Avenue', fundraising: 'From Welfare Avenue', volunteer: 'Volunteering at Welfare Avenue', test: 'A Hub test' };
function layout(o: { inner: string; preheader: string; kind: string; unsub: string; cfg: Record<string, string>; title: string; reason?: string; lang?: string | null }): string {
  const fr = String(o.lang || '').toLowerCase().startsWith('fr');   /* wave447: a French template gets the French logo, frame and footer */
  const bulk = BULK.includes(o.kind);
  const addr = o.cfg.mail_postal_address || 'Welfare Avenue, 8200 av Bloomfield, Montreal QC H3N 2H9';
  const charity = o.cfg.mail_charity_number || '713048502RR0001';
  const small = `font-family:${BODY};font-size:13px;line-height:20px;color:${CREAM};`;
  return `<!DOCTYPE html><html lang="${fr ? 'fr' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>${esc(o.title)}</title>` +
    `<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet">` +
    `<style>body{margin:0;padding:0;background:${CREAM};}table{border-collapse:collapse;}img{border:0;line-height:100%;}@media only screen and (max-width:620px){.wa-wrap{width:100% !important;}.wa-pad{padding-left:20px !important;padding-right:20px !important;}h1{font-size:32px !important;line-height:36px !important;}}</style></head>` +
    `<body style="margin:0;padding:0;background-color:${CREAM};">` +
    (o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${CREAM};font-size:1px;line-height:1px;">${esc(o.preheader)}</div>` : '') +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${CREAM};"><tr><td align="center" style="padding:24px 12px;">` +
    `<table role="presentation" class="wa-wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">` +
    `<tr><td class="wa-pad" style="background-color:${GREEN};border-radius:8px 8px 0 0;padding:28px 36px 24px 36px;">` +
    `<img src="${fr ? LOGO_FR : LOGO_CREAM}" width="170" alt="${fr ? 'Avenue du Bien-Être' : 'Welfare Avenue'}" style="display:block;border:0;width:170px;height:auto;">` +
    `<div style="padding:20px 0 0;font-family:${BODY};font-weight:700;font-size:11px;line-height:14px;letter-spacing:2px;color:${GOLD};text-transform:uppercase;">${esc((fr ? OVERLINE_FR : OVERLINE)[o.kind] || (fr ? OVERLINE_FR : OVERLINE).transactional)}</div></td></tr>` +
    `<tr><td class="wa-pad" style="background-color:${CREAM};padding:32px 36px 20px 36px;border-left:1px solid rgba(16,63,57,.12);border-right:1px solid rgba(16,63,57,.12);">${o.inner}</td></tr>` +
    `<tr><td class="wa-pad" style="background-color:${GREEN};border-radius:0 0 8px 8px;padding:26px 36px 28px 36px;">` +
    `<img src="${fr ? LOCKUP_FR : LOCKUP_CREAM}" width="140" alt="${fr ? 'Avenue du Bien-Être' : 'Welfare Avenue, building pathways in our community'}" style="display:block;border:0;width:140px;height:auto;">` +
    `<div style="padding:16px 0 0;${small}opacity:.85;">${fr ? 'Welfare Avenue est un organisme de bienfaisance enregistré, no ' : 'Welfare Avenue is a registered charity, no. '}${esc(charity)}. ${esc(addr)}.<br>${esc(o.reason || reasonLine(o.kind))}</div>` +
    `<div style="padding-top:12px;${small}"><a href="${SITE_URL}" style="color:${CREAM};text-decoration:underline;">welfareavenue.com</a>` +
    (o.unsub ? ` &nbsp;·&nbsp; <a href="${o.unsub}" style="color:${CREAM};text-decoration:underline;">${fr ? (bulk ? 'Se désabonner' : 'Préférences de courriel') : (bulk ? 'Unsubscribe' : 'Email preferences')}</a>` : '') +
    `</div></td></tr></table></td></tr></table></body></html>`;
}
function textLayout(text: string, kind: string, unsub: string, cfg: Record<string, string>, reason?: string): string {
  const addr = cfg.mail_postal_address || 'Welfare Avenue, 8200 av Bloomfield, Montreal QC H3N 2H9';
  const charity = cfg.mail_charity_number || '713048502RR0001';
  return text.trim() + '\n\n--\nWelfare Avenue, building pathways in our community\n' + SITE_URL + '\nRegistered charity no. ' + charity + '. ' + addr + '.\n' + (reason || reasonLine(kind)) +
    (unsub ? '\n' + (BULK.includes(kind) ? 'Unsubscribe: ' : 'Email preferences: ') + unsub : '') + '\n';
}
function htmlToText(html: string): string {
  return html.replace(/<a class="btn" href="([^"]*)">([\s\S]*?)<\/a>/g, '$2: $1').replace(/<li>/g, '- ').replace(/<\/(p|h1|h2|h3|li|ul|ol)>/g, '\n').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();
}
async function hmacHex(secret: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function unsubUrl(contactId: number | null, sendId: number | null): Promise<string> {
  if (!contactId) return '';
  const secret = await getSecret('WA_MAIL_SECRET'); if (!secret) return '';
  const t = (await hmacHex(secret, String(contactId))).slice(0, 32);
  return SUPABASE_URL + '/functions/v1/mail-unsubscribe?c=' + contactId + '&t=' + t + (sendId ? '&s=' + sendId : '');
}
function firstName(c: any): string {
  const f = String(c?.first_name || '').trim(); if (f) return f;
  const full = String(c?.full_name || '').trim(); if (!full || /^\(no name\)$/i.test(full)) return '';
  return full.split(/\s+/)[0];
}
function contactVars(c: any, cfg: Record<string, string>): Record<string, string> {
  return { first_name: firstName(c), full_name: c ? String(c.full_name || '') : '', email: c ? String(c.primary_email || (c.emails || [])[0] || '') : '', hub_url: HUB_URL, site_url: SITE_URL, from_name: cfg.mail_from_name || 'Welfare Avenue' };
}
function cleanVars(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (v && typeof v === 'object') for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (/^[a-zA-Z0-9_]{1,40}$/.test(k) && val != null) out[k] = String(val).slice(0, 8000);
  return out;
}
/* v11 (wave401, 17/12/26, Steel: "allow photos to be added to emails we create anywhere in the CRM"): a line of the message that reads
   [photo: https://... | what it shows] becomes the photo, full width; two or three such lines together (no blank line between) sit side
   by side. Only https links. The words after | are the photo's alt text. Written by the Hub's Add a photo button in a Send's or an
   automation's message; the plain-text copy simply leaves the photo out. */
const PHOTO_RE = /\[photo:\s*(https:\/\/[^\s|\]<>"]+)\s*(?:\|\s*([^\]<>]*))?\]/gi;
function photoLines(html: string): string {
  return String(html || '').replace(/<p>((?:\s*\[photo:[^\]]*\]\s*(?:<br>)?)+)<\/p>/gi, (_m, inner: string) => {
    const items: { src: string; alt: string }[] = [];
    String(inner).replace(PHOTO_RE, (_x, src: string, alt?: string) => { items.push({ src: src.replace(/&amp;/g, '&'), alt: String(alt || '').trim() }); return ''; });
    if (!items.length) return _m;
    const one = items.slice(0, 3);
    const w = one.length === 1 ? 528 : Math.floor((528 - (one.length - 1) * 10) / one.length);
    const cells = one.map((it, i) => `<td valign="top" width="${w}" style="padding:0 ${i < one.length - 1 ? 10 : 0}px 0 0;line-height:0;">` +
      `<img src="${esc(it.src)}" width="${w}" alt="${esc(it.alt)}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;border-radius:8px;"></td>`).join('');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 20px;"><tr>${cells}</tr></table>`;
  });
}
/* v12 (wave406, 17/12/26, Steel chose "build it from blocks"): in a written message, a paragraph that is
   ## words                 a heading           > words      a quote          ---   a divider
   [button: label | https://...]  a gold button     lines that all start with "- "  a list
   becomes that block; the layout's own styles (styleInner) dress it. Anything else stays a paragraph. */
function blockLines(html: string): string {
  return String(html || '').replace(/<p>([\s\S]*?)<\/p>/g, (m, inner: string) => {
    const t = String(inner).trim();
    let x: RegExpMatchArray | null;
    if ((x = t.match(/^##\s+(.+)$/))) return '<h2>' + x[1] + '</h2>';
    if (/^-{3,}$/.test(t)) return '<hr>';
    if ((x = t.match(/^\[button:\s*([^|\]]+?)\s*\|\s*(https:\/\/[^\s\]<>"]+)\s*\]$/i))) return '<a class="btn" href="' + x[2].replace(/"/g, '') + '">' + x[1] + '</a>';
    if ((x = t.match(/^&gt;\s?([\s\S]+)$/))) return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;"><tr><td style="border-left:3px solid ${GOLD};padding:4px 0 4px 16px;font-family:${HEAD};font-weight:500;font-size:22px;line-height:28px;color:${GREEN};">` + x[1].replace(/<br>&gt;\s?/g, '<br>') + '</td></tr></table>';
    const lines = t.split(/<br\s*\/?>/);
    if (lines.length && lines.every(l => /^\s*[-\u2022]\s+\S/.test(l))) return '<ul>' + lines.map(l => '<li>' + l.replace(/^\s*[-\u2022]\s+/, '') + '</li>').join('') + '</ul>';
    return m;
  });
}
async function render(tpl: any, c: any, extra: Record<string, string>, cfg: Record<string, string>, unsub: string, basis?: string | null) {
  const base = { ...contactVars(c, cfg), ...extra };
  const frT = String(tpl.lang || '').toLowerCase().startsWith('fr');   /* wave447 */
  const reason = frT ? (/^not unsubscribed \(WA rule/.test(String(basis || '')) ? RULE_REASON.fr : 'Vous recevez ce courriel parce que ' + (REASON_FR[tpl.kind] || REASON_FR.transactional)) : reasonLine(tpl.kind, basis, c ? c.language : null);   /* v7 (wave282): the footer's reason follows the basis */
  /* v3: a placeholder typed inside the message itself ({{first_name|there}} in a campaign's or an automation's words) */
  const vars: Record<string, string> = { ...base };
  for (const k of ['headline', 'body_text', 'cta_label', 'cta_url']) if (vars[k]) vars[k] = fill(vars[k], base, false);
  if (vars.body_html) vars.body_html = blockLines(photoLines(fill(vars.body_html, base, true)));   /* v11: photo lines; v12: heading, button, quote, list and divider lines */
  const subject = fill(tpl.subject, vars, false).replace(/\s+/g, ' ').trim();
  const preheader = fill(tpl.preheader || '', vars, false).trim();
  const inner = styleInner(fill(tpl.html_body, vars, true));
  const html = layout({ inner, preheader, kind: tpl.kind, unsub, cfg, title: subject, reason, lang: tpl.lang });
  const text = textLayout(tpl.text_body ? fill(tpl.text_body, vars, false) : htmlToText(fill(tpl.html_body, { ...vars, body_html: htmlToText(vars.body_html || '') }, false)), tpl.kind, unsub, cfg, reason);
  return { subject, preheader, html, text };
}
async function template(key: string) {
  const { data } = await svc.from('crm_email_templates').select('*').eq('key', key).maybeSingle();
  return data;
}
async function contactById(id: number) {
  const { data } = await svc.from('crm_contacts').select('id,full_name,first_name,last_name,emails,primary_email,email_status,email_consent,merged_into,language').eq('id', id).maybeSingle();
  return data;
}
async function contactByEmail(email: string) {
  const e = email.toLowerCase();
  const { data } = await svc.from('crm_contacts').select('id,full_name,first_name,last_name,emails,primary_email,email_status,email_consent,merged_into,language').is('merged_into', null).or('primary_email.ilike.' + e + ',emails.cs.{"' + e + '"}').limit(1);
  return (data || [])[0] || null;
}

/* ---------- the send itself ---------- */
type Sent = { send_id?: number; resend_id?: string; status?: string; to?: string; subject?: string; error?: string };
type Sender = { name?: string | null; email?: string | null; reply?: string | null };
type Attachment = { filename: string; content: string };
type Content = { tpl: any; vars: Record<string, string>; kind: string; subject?: string | null; preheader?: string | null; sender?: Sender | null; campaignId?: number | null; automationId?: number | null; attachments?: Attachment[] | null; route?: string | null; reply?: string | null; basis?: string | null };   /* basis (v7): the permission basis, for the footer's reason */
function senderLine(cfg: Record<string, string>, s?: Sender | null) {
  const name = String((s && s.name) || cfg.mail_from_name || 'Welfare Avenue').replace(/[<>"\r\n]/g, '').trim() || 'Welfare Avenue';
  const email = String((s && s.email) || cfg.mail_from_email || 'info@welfareavenue.com').trim().toLowerCase();
  const person = !!(s && s.email) && email !== String(cfg.mail_from_email || '').toLowerCase();
  const reply = String((s && s.reply) || (person ? email : (cfg.mail_reply_to || '')) || '').trim();
  return { from: name + ' <' + email + '>', reply: reply || undefined, email };
}
/* wave273: the sender for a template; null means the Hub's default address */
function routed(cfg: Record<string, string>, key: string, route?: string | null, reply?: unknown): Sender | null {
  let m: { routes?: Record<string, string>; templates?: Record<string, string> } = {};
  try { m = JSON.parse(cfg.mail_senders || '{}'); } catch (_) { /* the default address */ }
  const r = String(route || (m.templates || {})[key] || '');
  const email = String((m.routes || {})[r] || '').toLowerCase();
  if (!email || !onDomain(email, cfg)) return null;
  const to = String(reply || '').trim().toLowerCase();
  return { email, reply: to && onDomain(to, cfg) ? to : null };
}
function onDomain(e: string, cfg: Record<string, string>) { return isEmail(e) && e.toLowerCase().endsWith('@' + (cfg.mail_domain || 'welfareavenue.com')); }
/* sends one row already in crm_email_sends (queued, or claimed by the pump) */
async function sendRow(o: { sendId: number; c: any; to: string; content: Content; cfg: Record<string, string>; isTest: boolean; who: Caller }): Promise<Sent> {
  const key = await resendKey();
  if (!key) { await svc.from('crm_email_sends').update({ status: 'failed', error: 'The Resend key is not set (RESEND_API_KEY).' }).eq('id', o.sendId); return { send_id: o.sendId, status: 'failed', error: 'The Resend key is not set (RESEND_API_KEY).' }; }
  const kind = o.content.kind;
  const tpl = { ...o.content.tpl, kind, subject: o.content.subject || o.content.tpl.subject, preheader: o.content.preheader != null && o.content.preheader !== '' ? o.content.preheader : o.content.tpl.preheader };
  const sender = senderLine(o.cfg, o.content.sender && o.content.sender.email ? o.content.sender : (routed(o.cfg, String(o.content.tpl.key || ''), o.content.route, o.content.reply) || o.content.sender));
  if (!onDomain(sender.email, o.cfg)) { await svc.from('crm_email_sends').update({ status: 'failed', error: 'the sending address must be on ' + (o.cfg.mail_domain || 'welfareavenue.com') }).eq('id', o.sendId); return { send_id: o.sendId, status: 'failed', error: 'the sending address must be on ' + (o.cfg.mail_domain || 'welfareavenue.com') }; }
  const unsub = await unsubUrl(o.c ? o.c.id : null, o.sendId);
  const r = await render(tpl, o.c, o.content.vars, o.cfg, unsub, o.content.basis);
  const bulk = BULK.includes(kind);
  const headers: Record<string, string> = {};
  if (bulk && unsub) { headers['List-Unsubscribe'] = '<' + unsub + '>'; headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'; }
  const tags = [{ name: 'template', value: String(tpl.key).replace(/[^a-zA-Z0-9_-]/g, '_') }, { name: 'kind', value: kind }, { name: 'send_id', value: String(o.sendId) }];
  if (o.content.campaignId) tags.push({ name: 'campaign_id', value: String(o.content.campaignId) });
  if (o.content.automationId) tags.push({ name: 'automation_id', value: String(o.content.automationId) });
  /* v8 (10/11/26, Steel): a template can copy team addresses on every real send of it: design.cc, addresses on our domain only (the Holiday Gift
     Basket Drive's confirmation copies fundraising@ and Amanda). Never on a test, and never the recipient themself. */
  const ccRaw = (o.content.tpl && o.content.tpl.design && typeof o.content.tpl.design === 'object') ? o.content.tpl.design.cc : null;
  const cc = o.isTest ? [] : [...new Set(listOf(Array.isArray(ccRaw) ? ccRaw.join(',') : String(ccRaw || '')))].filter(e => onDomain(e, o.cfg) && e !== String(o.to).toLowerCase());
  const payload: Record<string, unknown> = { from: sender.from, to: [o.to], ...(cc.length ? { cc } : {}), subject: r.subject, html: r.html, text: r.text, reply_to: sender.reply, ...(Object.keys(headers).length ? { headers } : {}), tags,
    ...(o.content.attachments && o.content.attachments.length ? { attachments: o.content.attachments } : {}) };
  const res = await rs(key, 'POST', '/emails', payload, { 'Idempotency-Key': 'wa-send-' + o.sendId });
  await svc.from('crm_email_sends').update({ subject: r.subject, status: res.ok ? 'sent' : 'failed', resend_id: res.ok ? res.body.id : null, sent_at: res.ok ? new Date().toISOString() : null, claimed_at: null,
    error: res.ok ? null : (res.status + ' ' + String((res.body && (res.body.message || res.body.error)) || '')).slice(0, 400) }).eq('id', o.sendId);
  if (res.ok && o.c && !o.isTest) {
    await svc.from('crm_interactions').insert({
      contact_id: o.c.id, kind: 'email', direction: 'out', channel: 'email', subject: r.subject, body: r.text.split('\n--\n')[0].slice(0, 2000), occurred_at: new Date().toISOString(),
      source: 'resend', source_ref: 'send:' + o.sendId, meta: { send_id: o.sendId, template: tpl.key, template_name: tpl.name, kind, status: 'sent', resend_id: res.body.id, campaign_id: o.content.campaignId || null, automation_id: o.content.automationId || null }, created_by: o.who.email
    });
    await svc.from('crm_contacts').update({ last_activity_at: new Date().toISOString() }).eq('id', o.c.id);
  }
  return res.ok ? { send_id: o.sendId, resend_id: res.body.id, status: 'sent', to: o.to, subject: r.subject } : { send_id: o.sendId, status: 'failed', error: 'Resend answered ' + res.status + ': ' + String((res.body && (res.body.message || res.body.error)) || 'no detail') };
}
async function deliver(o: { c: any; to: string; tpl: any; vars: Record<string, string>; cfg: Record<string, string>; kind: string; isTest: boolean; basis: string; who: Caller; content?: Partial<Content>; campaignId?: number | null }): Promise<Sent> {
  const ins = await svc.from('crm_email_sends').insert({
    contact_id: o.c ? o.c.id : null, to_email: o.to, template_key: o.tpl.key, kind: o.kind, status: 'queued', is_test: o.isTest, permission_basis: o.basis, campaign_id: o.isTest ? null : (o.campaignId || null),
    meta: { template: o.tpl.name, vars: o.vars, caller: o.who.email, campaign_id: o.campaignId || null, ...(o.content && o.content.attachments && o.content.attachments.length ? { attachments: o.content.attachments.map(a => a.filename) } : {}) }, created_by: o.who.email
  }).select('id').single();
  if (ins.error) return { error: 'send log: ' + ins.error.message };
  return await sendRow({ sendId: ins.data.id as number, c: o.c, to: o.to, content: { tpl: o.tpl, vars: o.vars, kind: o.kind, ...(o.content || {}), campaignId: o.campaignId || null, basis: o.basis }, cfg: o.cfg, isTest: o.isTest, who: o.who });
}


/* ---------- v4 (wave182): volunteers' itineraries ---------- */
const ST_PUBLIC = SUPABASE_URL + '/storage/v1/object/public/content-images/';
const IT_TX: Record<string, Record<string, string>> = {
  en: { hi: 'Hi', intro: 'Here is your itinerary for {d}. Thank you for being part of it!', introUp: 'Your itinerary for {d} has changed. Here is the latest.', ov: 'Your itinerary', role: 'Your role', date: 'Date', start: 'You start', where: 'Where', serving: 'The serving',
    day: 'Your day', team: 'Your team', open: 'Open my full itinerary', wa: 'Join the WhatsApp group', note: 'A note from the team', you: 'you', after: 'After',
    storage: 'Meet at the storage unit', storageB: 'The address and the access codes are on your itinerary page.', pickups: 'Start your pickups', pickupsB1: '1 cook to pick up. Text them about 10 minutes before you arrive; the route is on your itinerary page.', pickupsB: '{n} cooks to pick up. Text each one about 10 minutes before you arrive; the route is on your itinerary page.',
    serve: 'The serving', serveB: 'At {p}.', after1: 'Dishwashing at {p}, then the equipment goes back to the storage unit.', afterPick: 'Help the team pack up and follow the team leader’s direction.',
    meet: 'Meet the team', meetB: 'At {p}. Find the team leader and follow their direction.', survey: 'Your two-minute survey comes by text after the serving.',
    cA: 'Arrive and count the clothing', cW: 'Welcome people and listen', cC: 'Build the community', cE: 'Close the day: your survey is the debrief',
    q: 'Questions? Text or call Welfare Avenue at 438-808-7754.', subj: 'Your itinerary for {d}', subjUp: 'Updated: your itinerary for {d}', pre: 'Where to be, when, and who is on your team.',
    winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn', home: 'Home-cooked', kitchen: 'Community kitchen', storageAt: 'at the storage unit', pickupAt: 'at your first pickup', servingAt: 'at the serving' },
  fr: { hi: 'Bonjour', intro: 'Voici votre itinéraire pour le {d}. Merci d’en faire partie!', introUp: 'Votre itinéraire pour le {d} a changé. Voici la dernière version.', ov: 'Votre itinéraire', role: 'Votre rôle', date: 'Date', start: 'Votre début', where: 'Lieu', serving: 'Le service',
    day: 'Votre journée', team: 'Votre équipe', open: 'Ouvrir mon itinéraire complet', wa: 'Rejoindre le groupe WhatsApp', note: 'Un mot de l’équipe', you: 'vous', after: 'Après',
    storage: 'Rendez-vous à l’entrepôt', storageB: 'L’adresse et les codes d’accès sont sur votre page d’itinéraire.', pickups: 'Début des collectes', pickupsB1: '1 plat à aller chercher. Textez la personne environ 10 minutes avant d’arriver; le trajet est sur votre page d’itinéraire.', pickupsB: '{n} plats à aller chercher. Textez chaque personne environ 10 minutes avant d’arriver; le trajet est sur votre page d’itinéraire.',
    serve: 'Le service', serveB: 'Au {p}.', after1: 'Vaisselle au {p}, puis l’équipement retourne à l’entrepôt.', afterPick: 'Aidez l’équipe à ranger et suivez les consignes du ou de la responsable.',
    meet: 'Rejoignez l’équipe', meetB: 'Au {p}. Trouvez le ou la responsable d’équipe et suivez ses consignes.', survey: 'Votre sondage de deux minutes arrive par texto après le service.',
    cA: 'Arrivée et décompte des vêtements', cW: 'Accueillir et écouter', cC: 'Bâtir la communauté', cE: 'Clore la journée : votre sondage est le bilan',
    q: 'Des questions? Textez ou appelez Welfare Avenue au 438-808-7754.', subj: 'Votre itinéraire pour le {d}', subjUp: 'Mis à jour : votre itinéraire pour le {d}', pre: 'Où et quand, et qui est dans votre équipe.',
    winter: 'Hiver', spring: 'Printemps', summer: 'Été', autumn: 'Automne', home: 'Cuisiné à la maison', kitchen: 'Cuisine communautaire', storageAt: 'à l’entrepôt', pickupAt: 'à votre première collecte', servingAt: 'au service' }
};
function itHm(s: string, fr: boolean): string {
  const m = String(s || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return String(s || '');
  const h = Number(m[1]), mm = m[2];
  return fr ? h + ' h' + (mm === '00' ? '' : ' ' + mm) : (h % 12 || 12) + ':' + mm + (h < 12 ? ' am' : ' pm');
}
function itDay(iso: string, fr: boolean): string {
  try { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString(fr ? 'fr-CA' : 'en-CA', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }); } catch (_) { return String(iso); }
}
function itPhone(p: string): string { const x = String(p || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return x.length === 10 ? x.slice(0, 3) + '-' + x.slice(3, 6) + '-' + x.slice(6) : String(p || ''); }
async function itData(rosterId: number): Promise<any> {
  const r = await svc.from('event_roster').select('id,confirm_token').eq('id', rosterId).maybeSingle();
  if (!r.data || !r.data.confirm_token) return null;
  const d = await svc.rpc('volunteer_confirm_get', { p_token: r.data.confirm_token, p_preview: true });
  if (d.error || !d.data) return null;
  return { ...(d.data as any), token: r.data.confirm_token };
}
function itineraryEmail(d: any, o: { note?: string | null; isUpdate?: boolean; lang?: string | null; cfg: Record<string, string>; unsub: string }) {
  const fr = (o.lang || d.lang) === 'fr';
  const T = IT_TX[fr ? 'fr' : 'en'];
  const it = d.itinerary || {};
  const look = it.look || d.look || {};
  const tm = it.times || {};
  const role = String(d.role || '').toLowerCase();
  const kind = tm.driver_kind;
  const dayTxt = itDay(d.event_date, fr);
  const place = it.place || '1500 Rue Berri, Montréal, QC H2L 2C4';
  const spot = it.meet_spot ? place.split(',')[0] + ' (' + it.meet_spot + ')' : place;
  let rname = String((fr ? d.role_fr : d.role_en) || d.role || '');
  if (role === 'driver' && kind) rname = fr ? (kind === 'main' ? 'Chauffeur principal' : kind === 'pickup' ? 'Chauffeur des collectes' : 'Chauffeur') : (kind === 'main' ? 'Main driver' : kind === 'pickup' ? 'Pickup driver' : 'Driver');
  const link = (Deno.env.get('SMS_LINK_BASE') || 'https://hub.welfareavenue.com/c/') + d.token + '?it=1';
  const steps: Array<[string, string, string]> = [];
  if (it.kind === 'lead_driver') {
    if (role === 'driver' && (kind === 'pickup' || kind === 'both')) { const n = (it.pickups || []).length; steps.push([tm.start, T.pickups, n === 1 ? T.pickupsB1 : T.pickupsB.replace('{n}', String(n))]); }
    if (!(role === 'driver' && kind === 'pickup')) steps.push([kind === 'both' ? '' : tm.start, T.storage, T.storageB]);
    steps.push([it.serve, T.serve, T.serveB.replace('{p}', spot)]);
    steps.push(['', T.after, role === 'driver' && kind === 'pickup' ? T.afterPick : T.after1.replace('{p}', String(it.dish_place || 'Old Brewery Mission').split(',')[0])]);
  } else if (it.kind === 'community') {
    steps.push([tm.start, T.cA, '']); steps.push([it.serve, T.cW, '']); steps.push(['', T.cC, '']); steps.push(['', T.cE, '']);
  } else {
    steps.push([tm.start, T.meet, T.meetB.replace('{p}', spot)]);
    steps.push(['', T.after, T.survey]);
  }
  const at = tm.at === 'storage' ? T.storageAt : tm.at === 'pickup' ? T.pickupAt : T.servingAt;
  const hero = look.hero && look.hero.path ? ST_PUBLIC + String(look.hero.path).replace(/^\/+/, '') : '';
  const band = look.band && look.band.path ? ST_PUBLIC + String(look.band.path).replace(/^\/+/, '') : hero;
  const season = look.season ? T[look.season] || '' : '';
  const cream = 'color:' + CREAM + ';';
  const lab = `font-family:${BODY};font-weight:700;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:${GOLD};`;
  const cell = (k: string, v: string, sub?: string) => `<td valign="top" style="padding:12px 14px;background-color:${GREEN};border:1px solid #1F4D46;"><div style="${lab}">${esc(k)}</div><div style="font-family:${BODY};font-size:15px;line-height:21px;font-weight:700;${cream}padding-top:4px;">${esc(v)}</div>${sub ? `<div style="font-family:${BODY};font-size:12.5px;line-height:18px;color:#CFD9D6;">${esc(sub)}</div>` : ''}</td>`;
  const stepRows = steps.map(([time, title, body]) => `<tr><td valign="top" width="86" style="padding:12px 0;border-top:1px solid #3A3B37;font-family:${HEAD};font-weight:600;font-size:20px;line-height:24px;color:${GOLD};">${time ? esc(itHm(time, fr)) : '&nbsp;'}</td><td valign="top" style="padding:12px 0;border-top:1px solid #3A3B37;"><div style="font-family:${BODY};font-weight:700;font-size:16px;line-height:22px;${cream}">${esc(title)}</div>${body ? `<div style="font-family:${BODY};font-size:14.5px;line-height:21px;color:#D9D6CF;padding-top:2px;">${esc(body)}</div>` : ''}</td></tr>`).join('');
  const team = (it.team || []).filter((p: any) => !p.me).map((p: any) => {
    let rl = String((fr ? p.role_fr : p.role_en) || p.role || ''); if (p.role === 'driver' && p.kind) rl = fr ? (p.kind === 'main' ? 'chauffeur principal' : p.kind === 'pickup' ? 'chauffeur des collectes' : 'chauffeur') : (p.kind === 'main' ? 'main driver' : p.kind === 'pickup' ? 'pickup driver' : 'driver');
    const ph = itPhone(p.phone);
    return `<tr><td style="padding:7px 0;border-top:1px solid #3A3B37;font-family:${BODY};font-size:15px;line-height:21px;${cream}"><b>${esc(p.name || '')}</b> <span style="color:#B8B5AE;">· ${esc(rl)}</span>${ph ? ` · <a href="tel:+1${esc(ph.replace(/\D/g, ''))}" style="color:${GOLD};text-decoration:none;">${esc(ph)}</a>` : ''}</td></tr>`;
  }).join('');
  const note = String(o.note || '').trim();
  const wa = /^https:\/\/(chat\.whatsapp\.com|wa\.me|whatsapp\.com)\//i.test(String(it.whatsapp_url || '')) ? String(it.whatsapp_url) : '';
  const btn = (href: string, label: string, bg: string, fg: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0;"><tr><td style="background-color:${bg};border-radius:999px;"><a href="${esc(href)}" style="display:inline-block;padding:14px 26px;font-family:${HEAD};font-weight:600;font-size:18px;letter-spacing:1px;text-transform:uppercase;color:${fg};text-decoration:none;">${esc(label)}</a></td></tr></table>`;
  const addr = o.cfg.mail_postal_address || 'Welfare Avenue, 8200 av Bloomfield, Montreal QC H3N 2H9';
  const charity = o.cfg.mail_charity_number || '713048502RR0001';
  const subject = (o.isUpdate ? T.subjUp : T.subj).replace('{d}', dayTxt);
  const fmt = d.format === 'community_kitchen' ? T.kitchen : d.format === 'home_cooked' ? T.home : '';
  const html = `<!DOCTYPE html><html lang="${fr ? 'fr' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><title>${esc(subject)}</title>` +
    `<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet">` +
    `<style>body{margin:0;padding:0;background:#151614;}table{border-collapse:collapse;}img{border:0;line-height:100%;}@media only screen and (max-width:620px){.wa-wrap{width:100% !important;}.wa-pad{padding-left:18px !important;padding-right:18px !important;}.wa-h1{font-size:40px !important;line-height:40px !important;}.wa-col{display:block !important;width:100% !important;box-sizing:border-box;}}</style></head>` +
    `<body style="margin:0;padding:0;background-color:#151614;"><div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#151614;">${esc(T.pre)}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#151614;"><tr><td align="center" style="padding:20px 10px;">` +
    `<table role="presentation" class="wa-wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:${INK};border-radius:18px;overflow:hidden;">` +
    `<tr><td class="wa-pad" style="background-color:${GREEN};padding:22px 32px 18px 32px;"><img src="${LOGO_CREAM}" width="150" alt="Welfare Avenue" style="display:block;width:150px;height:auto;"></td></tr>` +
    (hero ? `<tr><td style="background-color:${GREEN};line-height:0;"><img src="${esc(hero)}" width="600" alt="${esc((look.hero && look.hero.alt) || '')}" style="display:block;width:100%;max-width:600px;height:auto;"></td></tr>` : '') +
    `<tr><td class="wa-pad" style="padding:26px 32px 6px 32px;"><div style="${lab}">${esc(T.ov)}${season ? ' · ' + esc(season) : ''}${o.isUpdate ? ' · ' + (fr ? 'MIS À JOUR' : 'UPDATED') : ''}</div>` +
    `<h1 class="wa-h1" style="margin:6px 0 0;font-family:${HEAD};font-weight:700;font-size:48px;line-height:46px;text-transform:uppercase;${cream}">${esc(rname)}</h1>` +
    `<p style="margin:12px 0 0;font-family:${BODY};font-size:16px;line-height:24px;color:#E8E4DC;">${esc(T.hi)}${d.first ? ' ' + esc(d.first) : ''}, ${esc(((t: string) => t.charAt(0).toLowerCase() + t.slice(1))((o.isUpdate ? T.introUp : T.intro).replace('{d}', dayTxt)))}</p></td></tr>` +
    `<tr><td class="wa-pad" style="padding:16px 32px 4px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>` +
    `<td class="wa-col" width="33%" style="padding:0;">${'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + cell(T.date, dayTxt, T.serving + ' ' + itHm(it.serve, fr)) + '</tr></table>'}</td>` +
    `<td class="wa-col" width="34%" style="padding:0;">${'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + cell(T.where, place.split(',')[0], fmt || (it.meet_spot ? String(it.meet_spot).split('(')[0].trim() : '')) + '</tr></table>'}</td>` +
    `<td class="wa-col" width="33%" style="padding:0;">${'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + cell(T.start, itHm(tm.start || it.serve, fr), at) + '</tr></table>'}</td>` +
    `</tr></table></td></tr>` +
    (note ? `<tr><td class="wa-pad" style="padding:14px 32px 0 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background-color:${GOLD};border-radius:12px;padding:12px 16px;"><div style="font-family:${BODY};font-weight:700;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${GREEN};">${esc(T.note)}</div><div style="font-family:${BODY};font-size:15px;line-height:22px;color:${INK};padding-top:3px;">${esc(note)}</div></td></tr></table></td></tr>` : '') +
    `<tr><td class="wa-pad" style="padding:20px 32px 0 32px;"><div style="${lab}">${esc(T.day)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px;">${stepRows}</table></td></tr>` +
    `<tr><td class="wa-pad" style="padding:18px 32px 4px 32px;">${btn(link, T.open, GOLD, GREEN)}${wa ? btn(wa, T.wa, '#25D366', '#0B2E1A') : ''}</td></tr>` +
    (team ? `<tr><td class="wa-pad" style="padding:16px 32px 0 32px;"><div style="${lab}">${esc(T.team)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px;">${team}</table></td></tr>` : '') +
    `<tr><td class="wa-pad" style="padding:18px 32px 24px 32px;font-family:${BODY};font-size:14px;line-height:21px;color:#B8B5AE;">${esc(T.q)}</td></tr>` +
    (band ? `<tr><td style="line-height:0;"><img src="${esc(band)}" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;opacity:.92;"></td></tr>` : '') +
    `<tr><td class="wa-pad" style="background-color:${GREEN};padding:22px 32px 24px 32px;"><img src="${LOCKUP_CREAM}" width="130" alt="Welfare Avenue, building pathways in our community" style="display:block;width:130px;height:auto;">` +
    `<div style="padding:14px 0 0;font-family:${BODY};font-size:12.5px;line-height:19px;color:${CREAM};opacity:.85;">Welfare Avenue is a registered charity, no. ${esc(charity)}. ${esc(addr)}.<br>You are receiving this email because ${esc(REASON.transactional)}</div>` +
    `<div style="padding-top:10px;font-family:${BODY};font-size:12.5px;color:${CREAM};"><a href="${SITE_URL}" style="color:${CREAM};text-decoration:underline;">welfareavenue.com</a>${o.unsub ? ` &nbsp;·&nbsp; <a href="${o.unsub}" style="color:${CREAM};text-decoration:underline;">Email preferences</a>` : ''}</div></td></tr>` +
    `</table></td></tr></table></body></html>`;
  const text = [(T.hi + (d.first ? ' ' + d.first : '') + ', ' + (o.isUpdate ? T.introUp : T.intro).replace('{d}', dayTxt)), '', rname.toUpperCase(),
    T.date + ': ' + dayTxt + ' (' + T.serving + ' ' + itHm(it.serve, fr) + ')', T.where + ': ' + place, T.start + ': ' + itHm(tm.start || it.serve, fr) + ' ' + at,
    note ? '\n' + T.note + ': ' + note : '', '', T.day + ':', ...steps.map(([tt, ti, b]) => '- ' + (tt ? itHm(tt, fr) + ' ' : '') + ti + (b ? ': ' + b : '')), '',
    T.open + ': ' + link, wa ? T.wa + ': ' + wa : '', '', T.q].filter(x => x !== null).join('\n');
  return { subject, html, text: textLayout(text.replace(/\n{3,}/g, '\n\n'), 'transactional', o.unsub, o.cfg), preheader: T.pre };
}
async function sendItineraryRow(row: any, cfg: Record<string, string>, who: Caller): Promise<Sent> {
  const key = await resendKey();
  const fail = async (msg: string) => { await svc.from('crm_email_sends').update({ status: 'failed', claimed_at: null, error: msg.slice(0, 400) }).eq('id', row.id); return { send_id: row.id, status: 'failed', error: msg }; };
  if (!key) return await fail('The Resend key is not set (RESEND_API_KEY).');
  const m = row.meta || {};
  const d = await itData(Number(m.roster_id));
  if (!d || !d.itinerary) return await fail('this person has no itinerary (their role has none, or the serving is past or cancelled)');
  const c = row.contact_id ? await contactById(row.contact_id) : null;
  const unsub = await unsubUrl(c ? c.id : null, row.id);
  const e = itineraryEmail(d, { note: m.note, isUpdate: !!m.is_update, lang: m.lang, cfg, unsub });
  /* wave273: replies reach whoever handles this role */
  const ro = await svc.from('event_roster').select('role').eq('id', Number(m.roster_id)).maybeSingle();
  const ow = ro.data ? await svc.rpc('wa258_role_owner', { p_role: ro.data.role }) : null;
  const sender = senderLine(cfg, routed(cfg, 'volunteer_itinerary', null, ow && ow.data));
  const res = await rs(key, 'POST', '/emails', { from: sender.from, to: [row.to_email], subject: e.subject, html: e.html, text: e.text, reply_to: sender.reply,
    tags: [{ name: 'template', value: 'volunteer_itinerary' }, { name: 'kind', value: 'transactional' }, { name: 'send_id', value: String(row.id) }] }, { 'Idempotency-Key': 'wa-send-' + row.id });
  await svc.from('crm_email_sends').update({ subject: e.subject, status: res.ok ? 'sent' : 'failed', resend_id: res.ok ? res.body.id : null, sent_at: res.ok ? new Date().toISOString() : null, claimed_at: null,
    error: res.ok ? null : (res.status + ' ' + String((res.body && (res.body.message || res.body.error)) || '')).slice(0, 400) }).eq('id', row.id);
  if (m.itinerary_send_id) await svc.from('volunteer_itinerary_sends').update({ status: res.ok ? 'sent' : 'failed', reason: res.ok ? null : 'email: ' + String((res.body && (res.body.message || res.body.error)) || res.status).slice(0, 200), done_at: new Date().toISOString() }).eq('id', m.itinerary_send_id);
  if (res.ok && c && !row.is_test) {
    await svc.from('crm_interactions').insert({ contact_id: c.id, kind: 'email', direction: 'out', channel: 'email', subject: e.subject, body: e.text.split('\n--\n')[0].slice(0, 2000), occurred_at: new Date().toISOString(),
      source: 'resend', source_ref: 'send:' + row.id, meta: { send_id: row.id, template: 'volunteer_itinerary', kind: 'transactional', status: 'sent', resend_id: res.body.id, roster_id: m.roster_id }, created_by: who.email });
  }
  return res.ok ? { send_id: row.id, resend_id: res.body.id, status: 'sent', to: row.to_email, subject: e.subject } : { send_id: row.id, status: 'failed', error: 'Resend answered ' + res.status };
}
async function pumpItineraries(cfg: Record<string, string>, who: Caller, max: number) {
  const out = { sent: 0, failed: 0, cancelled: 0, taken: 0 };
  const live = (cfg.mail_mode || 'test') === 'live';
  const tests = listOf(cfg.mail_test_recipients);
  const claim = await svc.rpc('crm_claim_queued', { p_limit: max, p_source: 'itinerary' });
  if (claim.error) return { ...out, error: 'claim: ' + claim.error.message };
  for (const row of (claim.data || []) as any[]) {
    out.taken++;
    const to = String(row.to_email || '').toLowerCase();
    if (!live && !tests.includes(to) && !(row.is_test && onDomain(to, cfg))) {
      await svc.from('crm_email_sends').update({ status: 'cancelled', claimed_at: null, error: 'the Hub is in test mode: only test addresses get email' }).eq('id', row.id);
      if (row.meta && row.meta.itinerary_send_id) await svc.from('volunteer_itinerary_sends').update({ status: 'skipped', reason: 'test mode: only the test addresses get email', done_at: new Date().toISOString() }).eq('id', row.meta.itinerary_send_id);
      out.cancelled++; continue;
    }
    const r = await sendItineraryRow(row, cfg, who);
    if (r.status === 'sent') out.sent++; else out.failed++;
    await sleep(550);
  }
  return out;
}

/* ---------- campaigns ---------- */
async function campaignById(id: number) {
  const { data } = await svc.from('crm_campaigns').select('*').eq('id', id).maybeSingle();
  return data as any;
}
function campaignContent(k: any, tpl: any): Content {
  const vars = cleanVars(k.vars || {});
  if (k.subject) vars.subject = String(k.subject);
  if (k.preheader) vars.preheader = String(k.preheader);
  return { tpl, vars, kind: KINDS.includes(k.kind) && k.kind !== 'test' ? k.kind : 'newsletter', subject: k.subject || null, preheader: k.preheader || null,
    sender: { name: k.from_name || null, email: k.from_email || null, reply: k.reply_to || null }, campaignId: k.id };
}
async function audience(k: any) {
  const a = await svc.rpc('crm_campaign_audience', { p_campaign_id: k.id });
  if (a.error) throw new Error('the list: ' + a.error.message);
  const rows = (a.data || []) as { contact_id: number; email: string | null; allowed: boolean; basis: string }[];
  const seen = new Set<string>(); const ok: typeof rows = []; const held: typeof rows = []; let dupes = 0;
  for (const r of rows) {
    if (!r.allowed) { held.push(r); continue; }
    const e = String(r.email || '').toLowerCase();
    if (!e || seen.has(e)) { dupes++; continue; }
    seen.add(e); ok.push(r);
  }
  const why: Record<string, number> = {};
  held.forEach(r => { const b = /^implied consent ran out/.test(r.basis) ? 'implied consent ran out' : r.basis; why[b] = (why[b] || 0) + 1; });
  return { rows, ok, held, dupes, why };
}
async function usage(cfg: Record<string, string>) {
  const since = new Date(Date.now() - 86400000).toISOString();
  const all = await svc.from('crm_email_sends').select('id', { count: 'exact', head: true }).eq('is_test', false).gte('sent_at', since);
  const camp = await svc.from('crm_email_sends').select('id', { count: 'exact', head: true }).eq('is_test', false).not('campaign_id', 'is', null).gte('sent_at', since);
  const daily = Number(cfg.mail_daily_cap || 0), campaign = Number(cfg.mail_campaign_daily_cap || 0);
  const usedAll = all.count || 0, usedCamp = camp.count || 0;
  const room = Math.max(0, Math.min(daily > 0 ? daily - usedAll : 1e9, campaign > 0 ? campaign - usedCamp : 1e9));
  return { daily, campaign, used_all: usedAll, used_campaigns: usedCamp, room: room >= 1e9 ? null : room };
}
/* v3: an automation's queued email, as crm_automation_advance wrote it (meta.content) */
async function pumpAutomations(cfg: Record<string, string>, who: Caller, max: number) {
  const live = (cfg.mail_mode || 'test') === 'live';
  const tests = listOf(cfg.mail_test_recipients);
  const u = await usage(cfg);
  const roomAll = u.daily > 0 ? Math.max(0, u.daily - u.used_all) : max;
  const take = Math.min(max, roomAll);
  const out = { sent: 0, held: 0, failed: 0, cancelled: 0, taken: 0 };
  if (take <= 0) return out;
  const claim = await svc.rpc('crm_claim_queued', { p_limit: take, p_source: 'automation' });
  if (claim.error) return { ...out, error: 'claim: ' + claim.error.message };
  const tpls: Record<string, any> = {};
  for (const row of (claim.data || []) as any[]) {
    out.taken++;
    const m = (row.meta && row.meta.content) || {};
    const to = String(row.to_email || '').toLowerCase();
    if (!live && !(tests.includes(to) || (row.is_test && onDomain(to, cfg)))) {
      await svc.from('crm_email_sends').update({ status: 'cancelled', claimed_at: null, error: 'the Hub is in test mode: only test addresses get email' }).eq('id', row.id); out.cancelled++; continue;
    }
    const key = String(m.template_key || row.template_key || 'newsletter');
    const tpl = tpls[key] = tpls[key] || await template(key);
    if (!tpl || !tpl.active) { await svc.from('crm_email_sends').update({ status: 'failed', claimed_at: null, error: 'the saved email "' + key + '" is missing or switched off' }).eq('id', row.id); out.failed++; continue; }
    const c = row.contact_id ? await contactById(row.contact_id) : null;
    const kind = KINDS.includes(String(row.kind)) ? String(row.kind) : 'transactional';
    let basis: string | null = null;
    if (!row.is_test) {
      const perm = c ? await svc.rpc('crm_email_permission', { p_contact_id: c.id, p_kind: kind }) : { data: [] };
      const p = ((perm as any).data || [])[0];
      if (!c || !p || !p.allowed) { await svc.from('crm_email_sends').update({ status: 'suppressed', claimed_at: null, permission_basis: p ? p.basis : 'the contact is gone' }).eq('id', row.id); out.held++; continue; }
      basis = p.basis;
    }
    const s = m.sender && m.sender.email ? { name: m.sender.name || null, email: String(m.sender.email), reply: m.sender.reply || null } : null;
    const r = await sendRow({ sendId: row.id, c, to, content: { tpl, vars: cleanVars(m.vars || {}), kind, subject: m.subject || null, preheader: m.preheader || null, sender: s, automationId: row.automation_id || null, basis },
      cfg, isTest: !!row.is_test, who: { ...who, email: 'automation:' + (row.automation_id || '?') } });
    if (r.status === 'sent') out.sent++; else out.failed++;
    await sleep(550);
  }
  return out;
}
async function pump(cfg: Record<string, string>, who: Caller, max: number) {
  /* a direct send (send, test) that never finished leaves a queued row nobody claims: close it so the cron can rest */
  await svc.from('crm_email_sends').update({ status: 'failed', error: 'a direct send did not finish' }).eq('status', 'queued').is('campaign_id', null).is('automation_run_id', null).or('meta->>source.is.null,meta->>source.neq.itinerary').lt('created_at', new Date(Date.now() - 15 * 60000).toISOString());
  const itin = await pumpItineraries(cfg, who, max);
  if (itin.taken >= max) return { itineraries: itin, sent: itin.sent, note: 'this round went to itineraries' };
  const auto = await pumpAutomations(cfg, who, max - itin.taken);
  if ((cfg.mail_mode || 'test') !== 'live') return { itineraries: itin, automations: auto, sent: auto.sent + itin.sent, note: 'test mode: campaigns wait' };
  const u = await usage(cfg);
  const take = Math.min(Math.max(0, max - auto.taken - itin.taken), u.room == null ? max : u.room);
  if (take <= 0) return { automations: auto, sent: auto.sent, note: auto.taken >= max ? 'this round went to automations' : 'the daily cap is reached; the queue goes on tomorrow', usage: u };
  const claim = await svc.rpc('crm_claim_queued', { p_limit: take, p_source: 'campaign' });
  if (claim.error) return { automations: auto, sent: auto.sent, error: 'claim: ' + claim.error.message };
  const rows = (claim.data || []) as any[];
  const cache: Record<string, any> = {}; const tpls: Record<string, any> = {}; const touched = new Set<number>();
  let sent = 0, held = 0, failed = 0, cancelled = 0;
  for (const row of rows) {
    const kid = row.campaign_id as number | null;
    const k = kid ? (cache[kid] = cache[kid] || await campaignById(kid)) : null;
    if (kid) touched.add(kid);
    if (!k || k.status === 'cancelled') { await svc.from('crm_email_sends').update({ status: 'cancelled', claimed_at: null }).eq('id', row.id); cancelled++; continue; }
    const tpl = tpls[k.template_key] = tpls[k.template_key] || await template(k.template_key || 'newsletter');
    const c = row.contact_id ? await contactById(row.contact_id) : null;
    const perm = c ? await svc.rpc('crm_email_permission', { p_contact_id: c.id, p_kind: k.kind }) : { data: [] };
    const p = ((perm as any).data || [])[0];
    if (!tpl || !c || !p || !p.allowed) { await svc.from('crm_email_sends').update({ status: 'suppressed', claimed_at: null, permission_basis: p ? p.basis : 'the contact or the template is gone' }).eq('id', row.id); held++; continue; }
    const out = await sendRow({ sendId: row.id, c, to: String(row.to_email || p.email), content: { ...campaignContent(k, tpl), basis: p.basis }, cfg, isTest: false, who: { ...who, email: k.updated_by || k.created_by || who.email } });
    if (out.status === 'sent') sent++; else failed++;
    await sleep(550);
  }
  for (const kid of touched) {
    const left = await svc.from('crm_email_sends').select('id', { count: 'exact', head: true }).eq('campaign_id', kid).in('status', ['queued', 'sending']);
    const k = cache[kid];
    if (k && k.status !== 'cancelled' && !(left.count || 0)) await svc.from('crm_campaigns').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', kid).in('status', ['queued', 'sending']);
  }
  return { itineraries: itin, automations: auto, sent: sent + auto.sent + itin.sent, held, failed, cancelled, usage: await usage(cfg) };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const who = await caller(req);
  if (!who) return json({ error: 'unauthorized' }, 401);
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || 'settings');
  const cfg = await settings();
  const admin = who.admin;
  try {
    if (action === 'settings') {
      const key = await resendKey();
      let domain: unknown = null;
      if (key && cfg.mail_domain_id) { const d = await rs(key, 'GET', '/domains/' + cfg.mail_domain_id); domain = d.ok ? { id: d.body.id, name: d.body.name, status: d.body.status, region: d.body.region, records: d.body.records || [] } : { error: 'Resend answered ' + d.status }; }
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const sends = await svc.from('crm_email_sends').select('status,is_test', { count: 'exact', head: false }).gte('created_at', since).limit(2000);
      const rows = sends.data || [];
      return json({
        settings: Object.fromEntries(Object.entries(cfg).filter(([k]) => k !== 'mail_domain_id' && k !== 'mail_webhook_id')),
        key_present: !!key, domain, domain_id: cfg.mail_domain_id || null, webhook_id: cfg.mail_webhook_id || null,
        mail_secret_present: !!(await getSecret('WA_MAIL_SECRET')), webhook_secret_present: !!(await getSecret('RESEND_WEBHOOK_SECRET')),
        last30: { sent: rows.filter((r: any) => !r.is_test && ['sent', 'delivered', 'delayed'].includes(r.status)).length, tests: rows.filter((r: any) => r.is_test).length, bounced: rows.filter((r: any) => r.status === 'bounced').length, suppressed: rows.filter((r: any) => r.status === 'suppressed').length, failed: rows.filter((r: any) => r.status === 'failed').length },
        admin, me: who.email
      });
    }
    if (action === 'domain_setup' || action === 'domain_verify') {
      if (!admin) return json({ error: 'admins only' }, 403);
      const key = await resendKey(); if (!key) return json({ error: 'The Resend key is not set (RESEND_API_KEY).' }, 400);
      let id = cfg.mail_domain_id || '';
      if (!id) {
        const list = await rs(key, 'GET', '/domains');
        const have = list.ok && Array.isArray(list.body?.data) ? list.body.data.find((d: any) => d.name === (cfg.mail_domain || 'welfareavenue.com')) : null;
        if (have) id = have.id;
        else {
          const made = await rs(key, 'POST', '/domains', { name: cfg.mail_domain || 'welfareavenue.com', region: 'us-east-1' });
          if (!made.ok) return json({ error: 'Resend would not create the domain: ' + made.status + ' ' + String(made.body?.message || '') }, 502);
          id = made.body.id;
        }
        await setConfig('mail_domain_id', id);
        await svc.from('change_log').insert({ entity_type: 'mail', entity_id: 'domain', field: 'resend_domain', old_value: null, new_value: (cfg.mail_domain || 'welfareavenue.com') + ' ' + id, changed_by: who.email });
      }
      if (action === 'domain_verify') await rs(key, 'POST', '/domains/' + id + '/verify');
      const d = await rs(key, 'GET', '/domains/' + id);
      if (!d.ok) return json({ error: 'Resend answered ' + d.status }, 502);
      return json({ domain: { id: d.body.id, name: d.body.name, status: d.body.status, region: d.body.region, records: d.body.records || [] } });
    }
    if (action === 'webhook_setup') {
      if (!admin) return json({ error: 'admins only' }, 403);
      const key = await resendKey(); if (!key) return json({ error: 'The Resend key is not set (RESEND_API_KEY).' }, 400);
      if (cfg.mail_webhook_id) return json({ webhook: { id: cfg.mail_webhook_id, present: true }, note: 'already set up' });
      const endpoint = SUPABASE_URL + '/functions/v1/mail-events';
      const events = ['email.sent', 'email.delivered', 'email.delivery_delayed', 'email.bounced', 'email.complained', 'email.opened', 'email.clicked', 'email.failed'];
      const made = await rs(key, 'POST', '/webhooks', { endpoint, events });
      if (!made.ok) return json({ error: 'Resend would not create the webhook: ' + made.status + ' ' + String(made.body?.message || '') }, 502);
      const secret = String(made.body.signing_secret || '');
      if (secret) { const put = await svc.rpc('wa_vault_set', { p_name: 'RESEND_WEBHOOK_SECRET', p_value: secret, p_note: 'wave154: Resend webhook signing secret (mail-events)' }); if (put.error) return json({ error: 'vault: ' + put.error.message }, 500); }
      await setConfig('mail_webhook_id', String(made.body.id));
      await svc.from('change_log').insert({ entity_type: 'mail', entity_id: 'webhook', field: 'resend_webhook', old_value: null, new_value: String(made.body.id) + ' -> mail-events', changed_by: who.email });
      return json({ webhook: { id: made.body.id, present: true, events }, secret_stored: !!secret });
    }
    if (action === 'set_settings') {
      if (!admin) return json({ error: 'admins only' }, 403);
      /* v7 (wave282): mail_fundraising_exemption is gone (Steel's rule of 5 Nov 2026 is in crm_email_permission); it is ignored if sent */
      const allowed = ['mail_from_name', 'mail_from_email', 'mail_reply_to', 'mail_mode', 'mail_test_recipients', 'mail_postal_address'];
      const changes: string[] = [];
      for (const k of allowed) {
        if (body[k] === undefined) continue;
        let v = String(body[k] || '').trim();
        if (k === 'mail_mode' && !['test', 'live'].includes(v)) return json({ error: 'mode must be test or live' }, 400);
        if (k === 'mail_from_email' && !(isEmail(v) && v.toLowerCase().endsWith('@' + (cfg.mail_domain || 'welfareavenue.com')))) return json({ error: 'the from address must be on ' + (cfg.mail_domain || 'welfareavenue.com') }, 400);
        if (k === 'mail_reply_to' && v && !isEmail(v)) return json({ error: 'reply-to is not an email address' }, 400);
        if (k === 'mail_test_recipients') { const l = listOf(v).filter(isEmail); if (!l.length) return json({ error: 'at least one test recipient' }, 400); v = l.join(', '); }
        if (k === 'mail_from_name' && !v) return json({ error: 'a from name is needed' }, 400);
        if (v !== (cfg[k] || '')) { await setConfig(k, v); changes.push(k + ': ' + (cfg[k] || '(none)') + ' -> ' + v); }
      }
      if (changes.length) await svc.from('change_log').insert({ entity_type: 'mail', entity_id: 'settings', field: 'mail_settings', old_value: null, new_value: changes.join(' | ').slice(0, 900), changed_by: who.email });
      return json({ ok: true, changed: changes.length, settings: await settings() });
    }
    if (action === 'save_template') {
      if (!admin) return json({ error: 'admins only' }, 403);
      const key = String(body.key || '').trim();
      const tpl = await template(key); if (!tpl) return json({ error: 'no such template' }, 404);
      const patch: Record<string, unknown> = { updated_by: who.email, updated_at: new Date().toISOString() };
      for (const k of ['name', 'subject', 'preheader', 'html_body', 'text_body']) if (body[k] !== undefined) patch[k] = String(body[k] || '');
      if (body.active !== undefined) patch.active = !!body.active;
      if (!String(patch.subject ?? tpl.subject).trim() || !String(patch.html_body ?? tpl.html_body).trim()) return json({ error: 'a subject and a body are needed' }, 400);
      const up = await svc.from('crm_email_templates').update(patch).eq('key', key);
      if (up.error) return json({ error: up.error.message }, 500);
      await svc.from('change_log').insert({ entity_type: 'mail', entity_id: key, field: 'template', old_value: String(tpl.subject).slice(0, 200), new_value: String(patch.subject ?? tpl.subject).slice(0, 200), changed_by: who.email });
      return json({ ok: true, template: await template(key) });
    }
    if (action === 'refresh_consent') {
      if (!admin) return json({ error: 'admins only' }, 403);
      const r = await svc.rpc('crm_refresh_implied_consent');
      if (r.error) return json({ error: r.error.message }, 500);
      await svc.from('change_log').insert({ entity_type: 'mail', entity_id: 'consent', field: 'implied_consent_refresh', old_value: null, new_value: JSON.stringify(r.data).slice(0, 400), changed_by: who.email });
      return json({ counts: r.data });
    }
    if (action === 'preview') {
      const base = await template(String(body.template_key || '')); if (!base) return json({ error: 'no such template' }, 404);
      const kind = body.kind && KINDS.includes(String(body.kind)) ? String(body.kind) : base.kind;
      const vars = cleanVars(body.vars);
      if (body.subject) vars.subject = String(body.subject);
      if (body.preheader) vars.preheader = String(body.preheader);
      const tpl = { ...base, kind, subject: body.subject ? String(body.subject) : base.subject, preheader: body.preheader ? String(body.preheader) : base.preheader };
      const c = body.contact_id ? await contactById(Number(body.contact_id)) : null;
      const pv = c ? (((await svc.rpc('crm_email_permission', { p_contact_id: c.id, p_kind: kind })) as any).data || [])[0] : null;   /* v7: the footer's reason as they would get it */
      const r = await render(tpl, c, vars, cfg, c ? await unsubUrl(c.id, null) : SUPABASE_URL + '/functions/v1/mail-unsubscribe?preview=1', pv ? pv.basis : null);
      const snd = senderLine(cfg, body.from_email || body.from_name ? { name: body.from_name, email: body.from_email, reply: body.reply_to } : null);
      return json({ subject: r.subject, preheader: r.preheader, html: r.html, text: r.text, kind, from: snd.from, reply_to: snd.reply || null });
    }
    if (action === 'test') {
      const tpl = await template(String(body.template_key || 'test')); if (!tpl) return json({ error: 'no such template' }, 404);
      const to = String(body.to || who.email || '').trim().toLowerCase();
      if (!isEmail(to)) return json({ error: 'a recipient is needed' }, 400);
      if (!listOf(cfg.mail_test_recipients).includes(to) && !(to === who.email && onDomain(to, cfg))) return json({ error: 'Test messages go only to the test recipients (' + (cfg.mail_test_recipients || 'none set') + ') or to your own team address.' }, 403);
      const c = await contactByEmail(to);
      const out = await deliver({ c, to, tpl, vars: cleanVars(body.vars), cfg, kind: 'test', isTest: true, basis: 'test recipient', who });
      return json(out, out.error && !out.send_id ? 400 : 200);
    }
    if (action === 'send') {
      const tpl = await template(String(body.template_key || '')); if (!tpl) return json({ error: 'no such template' }, 404);
      if (!tpl.active) return json({ error: 'that template is switched off' }, 400);
      const c = await contactById(Number(body.contact_id)); if (!c) return json({ error: 'no such contact' }, 404);
      const kind = KINDS.includes(tpl.kind) ? tpl.kind : 'newsletter';
      const perm = await svc.rpc('crm_email_permission', { p_contact_id: c.id, p_kind: kind });
      const p = (perm.data || [])[0] || { allowed: false, basis: 'the permission rule did not answer' };
      if (!p.allowed) {
        await svc.from('crm_email_sends').insert({ contact_id: c.id, to_email: p.email || c.primary_email || (c.emails || [])[0] || '(no email)', template_key: tpl.key, kind, status: 'suppressed', permission_basis: p.basis, meta: { template: tpl.name, caller: who.email }, created_by: who.email });
        /* v7 (wave282): a do-not-contact person; Resend is never called */
        if (p.basis === 'do not contact') return json({ ok: false, reason: 'do not contact', status: 'suppressed', basis: p.basis }, 200);
        return json({ status: 'suppressed', basis: p.basis, to: p.email }, 200);
      }
      const to = String(p.email).toLowerCase();
      if ((cfg.mail_mode || 'test') !== 'live' && !listOf(cfg.mail_test_recipients).includes(to)) {
        return json({ error: 'The Hub is in test mode: email goes only to the test recipients until an admin switches it to live in the Email tab.', status: 'blocked' }, 403);
      }
      const out = await deliver({ c, to, tpl, vars: cleanVars(body.vars), cfg, kind, isTest: false, basis: p.basis, who, content: { route: body.route ? String(body.route) : null, reply: body.reply_to ? String(body.reply_to) : null } });
      return json({ ...out, basis: p.basis }, out.error && !out.send_id ? 400 : 200);
    }
    /* v12: scheduled Sends whose time has come (the cron, x-wa-secret) */
    if (action === 'campaign_due') {
      if (who.who !== 'automation') return json({ error: 'forbidden' }, 403);
      const { data: due } = await svc.from('crm_campaigns').select('id').eq('status', 'scheduled').lte('scheduled_at', new Date().toISOString()).order('scheduled_at').limit(5);
      const done: unknown[] = [];
      for (const d of (due || []) as { id: number }[]) {
        const r = await fetch(SUPABASE_URL + '/functions/v1/mail-send', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-wa-secret': req.headers.get('x-wa-secret') || '', Authorization: 'Bearer ' + ANON_KEY }, body: JSON.stringify({ action: 'campaign_queue', campaign_id: d.id }) });
        const b = await r.json().catch(() => ({}));
        if (!r.ok) await svc.from('crm_campaigns').update({ status: 'draft', updated_at: new Date().toISOString() }).eq('id', d.id).eq('status', 'scheduled');
        done.push({ id: d.id, ok: r.ok, error: b.error || null });
      }
      return json({ ok: true, done });
    }
    if (action === 'campaign_unschedule') {
      const id = Number(body.campaign_id);
      const { data: k0 } = await svc.from('crm_campaigns').select('id,status').eq('id', id).maybeSingle();
      if (!k0 || k0.status !== 'scheduled') return json({ error: 'This Send is not scheduled.' }, 400);
      await svc.from('crm_campaigns').update({ status: 'draft', scheduled_at: null, updated_by: who.email, updated_at: new Date().toISOString() }).eq('id', id);
      await svc.from('change_log').insert({ entity_type: 'crm_campaign', entity_id: String(id), field: 'status', old_value: 'scheduled', new_value: 'draft (unscheduled)', changed_by: who.email });
      return json({ ok: true });
    }
    if (action === 'campaign_check' || action === 'campaign_queue' || action === 'campaign_test' || action === 'campaign_cancel' || action === 'campaign_schedule') {
      const k = await campaignById(Number(body.campaign_id)); if (!k) return json({ error: 'no such campaign' }, 404);
      if (action === 'campaign_cancel') {
        if (!['queued', 'sending', 'draft', 'scheduled'].includes(k.status)) return json({ error: 'this campaign is ' + k.status }, 400);
        const up = await svc.from('crm_email_sends').update({ status: 'cancelled', claimed_at: null }).eq('campaign_id', k.id).eq('status', 'queued').select('id');
        await svc.from('crm_campaigns').update({ status: 'cancelled', cancelled_at: new Date().toISOString(), updated_by: who.email, updated_at: new Date().toISOString() }).eq('id', k.id);
        await svc.from('change_log').insert({ entity_type: 'crm_campaign', entity_id: String(k.id), field: 'status', old_value: k.status, new_value: 'cancelled (' + ((up.data || []).length) + ' waiting sends cancelled)', changed_by: who.email });
        return json({ ok: true, cancelled: (up.data || []).length });
      }
      const tpl = await template(k.template_key || 'newsletter'); if (!tpl) return json({ error: 'the campaign has no template' }, 400);
      if (k.from_email && !onDomain(String(k.from_email), cfg)) return json({ error: 'the sending address must be on ' + (cfg.mail_domain || 'welfareavenue.com') }, 400);
      if (action === 'campaign_test') {
        /* v10 (wave400, 17/12/26, Soraya: "I only see the option to send to myself as a test"): a test may go to several people
           at once (to: an address, a list of them, or comma-separated), each one the caller, a test recipient or someone on the
           Welfare Avenue team (an active team_members row). Never an outside contact: that would be a real send. At most 25. */
        const raw = Array.isArray(body.to) ? (body.to as unknown[]).map(String).join(',') : String(body.to || who.email || '');
        const want = [...new Set(listOf(raw))];
        if (!want.length || want.some(e => !isEmail(e))) return json({ error: 'a recipient is needed' }, 400);
        if (want.length > 25) return json({ error: 'A test goes to 25 people at most. Pick fewer, or send the real thing.' }, 400);
        const tm = await svc.from('team_members').select('email').eq('active', true);
        const team = new Set(((tm.data || []) as { email: string | null }[]).map(r => String(r.email || '').trim().toLowerCase()).filter(Boolean));
        const tests = listOf(cfg.mail_test_recipients);
        const bad = want.filter(e => !(tests.includes(e) || e === who.email || team.has(e)));
        if (bad.length) return json({ error: 'Tests go only to people on the Welfare Avenue team. Not on the team: ' + bad.join(', ') }, 403);
        const sent: string[] = [], failed: { to: string; error: string }[] = []; let last: Record<string, unknown> = {};
        for (const to of want) {
          const c = await contactByEmail(to);
          const out = await deliver({ c, to, tpl, vars: campaignContent(k, tpl).vars, cfg, kind: campaignContent(k, tpl).kind, isTest: true, basis: 'test of campaign ' + k.id, who, content: campaignContent(k, tpl), campaignId: k.id });
          last = out as Record<string, unknown>;
          if (out.error && !out.send_id) failed.push({ to, error: String(out.error) }); else sent.push(to);
        }
        if (want.length === 1) return json(last, failed.length ? 400 : 200);
        return json({ ok: sent.length > 0, sent: sent.length, to: sent.join(', '), failed, error: !sent.length && failed.length ? failed[0].error : undefined }, sent.length ? 200 : 400);
      }
      /* v9 (wave391, 16/12/26): a Send goes to its lists and its tags (crm_campaign_audience); any one of them is enough. v12: or people added by hand */
      if (!k.list_id && !(k.audience_lists || []).length && !(k.audience_tags || []).length && !(k.include_contacts || []).length) return json({ error: 'pick a list, a tag or people first' }, 400);
      if (!String(k.subject || '').trim()) return json({ error: 'a subject is needed' }, 400);
      const a = await audience(k);
      const u = await usage(cfg);
      const live = (cfg.mail_mode || 'test') === 'live';
      const perDay = Math.max(1, Number(cfg.mail_campaign_daily_cap || cfg.mail_daily_cap || 0) || a.ok.length || 1);
      const summary = { audience: a.rows.length, eligible: a.ok.length, held: a.held.length, duplicates: a.dupes, why: a.why, mode: live ? 'live' : 'test', usage: u,
        per_day: Number(cfg.mail_campaign_daily_cap || cfg.mail_daily_cap || 0) || null, days: Math.max(1, Math.ceil(a.ok.length / perDay)) };
      if (action === 'campaign_check') return json({ ...summary, first_contacts: await firstContacts(who, a.rows) });   /* v7 (wave282) */
      /* v12: schedule for later (live mode only; the cron's campaign_due queues it when the time comes) */
      if (action === 'campaign_schedule') {
        if (k.status !== 'draft') return json({ error: 'this Send is ' + k.status }, 400);
        if (!live) return json({ ...summary, error: 'The Hub is in test mode: nothing can be scheduled until an admin switches the mode to live.' }, 403);
        if (!a.ok.length) return json({ ...summary, error: 'nobody on this Send can receive it' }, 400);
        const at = new Date(String(body.at || ''));
        if (isNaN(at.getTime()) || at.getTime() < Date.now() + 60000) return json({ error: 'Pick a time at least a minute from now.' }, 400);
        if (at.getTime() > Date.now() + 90 * 86400000) return json({ error: 'A Send can be scheduled up to 90 days ahead.' }, 400);
        await svc.from('crm_campaigns').update({ status: 'scheduled', scheduled_at: at.toISOString(), audience: a.rows.length, eligible: a.ok.length, held: a.held.length, updated_by: who.email, updated_at: new Date().toISOString() }).eq('id', k.id);
        await svc.from('change_log').insert({ entity_type: 'crm_campaign', entity_id: String(k.id), field: 'status', old_value: 'draft', new_value: 'scheduled for ' + at.toISOString() + ' (' + a.ok.length + ' people now)', changed_by: who.email });
        return json({ ...summary, ok: true, scheduled_at: at.toISOString() });
      }
      /* campaign_queue (now, or a scheduled one when its time comes: caller automation) */
      if (k.status === 'scheduled' && who.who !== 'automation') return json({ error: 'This Send is scheduled. Unschedule it first to send it now.' }, 400);
      if (k.status !== 'draft' && k.status !== 'scheduled') return json({ error: 'this campaign is ' + k.status }, 400);
      if (!live) return json({ ...summary, error: 'The Hub is in test mode: a campaign goes out once an admin switches the mode to live in the Email tab. Send yourself a test meanwhile.', status: 'blocked' }, 403);
      if (!a.ok.length) return json({ ...summary, error: 'nobody on this list can receive it' }, 400);
      const base = { template_key: k.template_key || 'newsletter', kind: campaignContent(k, tpl).kind, is_test: false, campaign_id: k.id, created_by: who.email, meta: { campaign: k.name, caller: who.email } };
      const queued = a.ok.map(r => ({ ...base, contact_id: r.contact_id, to_email: String(r.email).toLowerCase(), status: 'queued', permission_basis: r.basis }));
      const heldRows = a.held.map(r => ({ ...base, contact_id: r.contact_id, to_email: r.email || '(no email)', status: 'suppressed', permission_basis: r.basis }));
      for (let i = 0; i < queued.length; i += 500) { const ins = await svc.from('crm_email_sends').insert(queued.slice(i, i + 500)); if (ins.error) return json({ error: 'queue: ' + ins.error.message }, 500); }
      for (let i = 0; i < heldRows.length; i += 500) await svc.from('crm_email_sends').insert(heldRows.slice(i, i + 500));
      await svc.from('crm_campaigns').update({ status: 'sending', queued_at: new Date().toISOString(), audience: a.rows.length, eligible: a.ok.length, held: a.held.length, updated_by: who.email, updated_at: new Date().toISOString() }).eq('id', k.id);
      await svc.from('change_log').insert({ entity_type: 'crm_campaign', entity_id: String(k.id), field: 'status', old_value: k.status, new_value: 'sending: ' + a.ok.length + ' queued, ' + a.held.length + ' held back', changed_by: who.who === 'automation' ? 'schedule (' + (k.updated_by || k.created_by || '') + ')' : who.email });
      /* v12: a copy to the teammates picked on the Send (team addresses only), marked as a test */
      const copies: string[] = [];
      if ((k.cc_team || []).length) {
        const tm = await svc.from('team_members').select('email').eq('active', true);
        const team = new Set(((tm.data || []) as { email: string | null }[]).map(r => String(r.email || '').toLowerCase()));
        for (const to of [...new Set(((k.cc_team || []) as string[]).map(e => String(e).toLowerCase()))].slice(0, 10)) {
          if (!team.has(to)) continue;
          const out = await deliver({ c: await contactByEmail(to), to, tpl, vars: campaignContent(k, tpl).vars, cfg, kind: campaignContent(k, tpl).kind, isTest: true, basis: 'team copy of campaign ' + k.id, who, content: campaignContent(k, tpl), campaignId: k.id });
          if (!out.error || out.send_id) copies.push(to);
        }
      }
      const first = await pump(cfg, who, 5);
      return json({ ...summary, queued: queued.length, first, copies });
    }
    if (action === 'receipt') {
      /* v5 (wave185): the thank-you with the official receipt attached. v7 (wave282): anyone who passes wa_can('gifts_edit') (Email it), or the automation. */
      if (!admin && !(await canEditGifts(who))) return json({ error: 'Only team leads, admins and finance can email receipts.' }, 403);
      const rid = Number(body.receipt_id);
      const d = await svc.rpc('crm_receipt_email_doc', { p_id: rid });
      if (d.error || !d.data) return json({ error: d.error ? d.error.message : 'no such receipt' }, 404);
      const rc = d.data as any;
      if (rc.status !== 'issued') return json({ error: 'Receipt ' + rc.serial + ' is cancelled: nothing is emailed.' }, 400);
      if (!rc.contact_id) return json({ error: 'The receipt has no donor on file.' }, 400);
      const c = await contactById(Number(rc.contact_id)); if (!c) return json({ error: 'no such contact' }, 404);
      /* the rule: a receipt is transactional (anyone whose address works). v7 (wave282): asked first, so a do-not-contact donor costs no PDF and no Resend call;
         the receipt stays issued and stored. */
      const perm = await svc.rpc('crm_email_permission', { p_contact_id: c.id, p_kind: 'transactional' });
      const p = (perm.data || [])[0] || { allowed: false, basis: 'the permission rule did not answer', email: null };
      if (p.basis === 'do not contact') {
        await svc.from('crm_email_sends').insert({ contact_id: c.id, to_email: p.email || c.primary_email || (c.emails || [])[0] || '(no email)', template_key: rc.lang === 'fr' ? 'receipt_fr' : 'receipt', kind: 'transactional', status: 'suppressed', permission_basis: p.basis, meta: { caller: who.email, receipt_id: rid }, created_by: who.email });
        return json({ ok: false, reason: 'do not contact', status: 'suppressed', basis: p.basis, serial: rc.serial }, 200);
      }
      /* the PDF: drawn by receipt-pdf once; drawn now when it is missing */
      let path = String(rc.pdf_path || '');
      if (!path) {
        const sec = await getSecret('WA_TRIGGER_SECRET');
        if (!sec) return json({ error: 'The receipt PDF is not drawn yet and the trigger secret is unavailable.' }, 500);
        const r = await fetch(SUPABASE_URL + '/functions/v1/receipt-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-wa-secret': sec, Authorization: 'Bearer ' + ANON_KEY, apikey: ANON_KEY }, body: JSON.stringify({ action: 'render', receipt_id: rid }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.path) return json({ error: 'The receipt PDF could not be drawn: ' + String(j.error || r.status) }, 502);
        path = String(j.path);
      }
      const file = await svc.storage.from('receipts').download(path);
      if (file.error || !file.data) return json({ error: 'The receipt PDF could not be read: ' + (file.error ? file.error.message : 'no file') }, 502);
      const bytes = new Uint8Array(await file.data.arrayBuffer());
      let b64 = ''; for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
      const attachments: Attachment[] = [{ filename: 'Welfare-Avenue-receipt-' + String(rc.serial).replace(/[^A-Za-z0-9_-]/g, '_') + '.pdf', content: btoa(b64) }];
      /* the words, in the donor's language */
      const fr = rc.lang === 'fr';
      const tpl = await template(fr ? 'receipt_fr' : 'receipt'); if (!tpl || !tpl.active) return json({ error: 'the receipt email template is missing or switched off' }, 400);
      const first = String(rc.first_name || firstName(c) || '').trim();
      const money = (n: number) => { const v = Math.round((Number(n) || 0) * 100) / 100; const p = v.toFixed(2).split('.'); return '$' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + p[1]; };
      const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      const iso = String(rc.gift_date_iso || '');
      const dateFr = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? (Number(iso.slice(8, 10)) === 1 ? '1er' : String(Number(iso.slice(8, 10)))) + ' ' + MONTHS_FR[Number(iso.slice(5, 7)) - 1] + ' ' + iso.slice(0, 4) : String(rc.gift_date || '');
      const annual = Number(rc.gift_count || 1) > 1;
      const vars: Record<string, string> = {
        thanks_to: fr ? (first ? 'Merci, ' + first : 'Merci') : (first ? 'Thank you, ' + first : 'Thank you'),
        greeting: fr ? (first ? 'Bonjour ' + first + ',' : 'Bonjour,') : (first ? 'Hi ' + first + ',' : 'Hi there,'),
        amount: money(Number(rc.amount)),
        gift_date_line: annual ? (fr ? ' (' + rc.gift_count + ' dons en ' + rc.tax_year + ')' : ' (' + rc.gift_count + ' gifts in ' + rc.tax_year + ')') : (fr ? ' du ' + dateFr : ' on ' + String(rc.gift_date || '')),
        serial: String(rc.serial || ''),
        monthly_note: rc.recurring ? (fr ? ' Chaque paiement mensuel reçoit son propre reçu.' : ' Each monthly payment gets its own receipt.') : '',
        extra_html: '', extra_text: ''
      };
      if (rc.tribute_kind && rc.tribute_name) {
        const line = fr ? (rc.tribute_kind === 'memory' ? 'Ce don a été fait à la mémoire de ' : 'Ce don a été fait en l’honneur de ') + rc.tribute_name + '.'
                        : (rc.tribute_kind === 'memory' ? 'Your gift was made in memory of ' : 'Your gift was made in honour of ') + rc.tribute_name + '.';
        vars.extra_html = '<p>' + esc(line) + '</p>'; vars.extra_text = line + '\n\n';
      }
      /* the rule's answer (asked above): a bounced or complained address gets nothing */
      if (!p.allowed) {
        await svc.from('crm_email_sends').insert({ contact_id: c.id, to_email: p.email || c.primary_email || (c.emails || [])[0] || '(no email)', template_key: tpl.key, kind: 'transactional', status: 'suppressed', permission_basis: p.basis, meta: { template: tpl.name, caller: who.email, receipt_id: rid }, created_by: who.email });
        return json({ status: 'suppressed', basis: p.basis, to: p.email, serial: rc.serial }, 200);
      }
      const live = (cfg.mail_mode || 'test') === 'live';
      const tests = listOf(cfg.mail_test_recipients);
      const donorTo = String(p.email).toLowerCase();
      /* test mode: the same email, to a test recipient (the one asked for, or the first), never to the donor; the receipt is not marked */
      let to = donorTo, isTest = false, basis = p.basis;
      if (!live && !tests.includes(donorTo)) {
        const want = String(body.to || '').trim().toLowerCase();
        to = want && tests.includes(want) ? want : (tests[0] || '');
        if (!to) return json({ error: 'The Hub is in test mode and no test recipient is set.' }, 403);
        isTest = true; basis = 'test mode: a copy to a test recipient instead of ' + donorTo;
      }
      const out = await deliver({ c, to, tpl, vars, cfg, kind: 'transactional', isTest, basis, who, content: { tpl, vars, kind: 'transactional', attachments } });
      if (out.status === 'sent' && !isTest) await svc.rpc('crm_receipt_emailed', { p_id: rid, p_send_id: out.send_id });
      if (out.status === 'sent') await svc.from('change_log').insert({ entity_type: 'crm_receipt', entity_id: String(rc.serial), field: isTest ? 'email_test_copy' : 'emailed', old_value: null, new_value: (isTest ? 'test copy to ' : 'sent to ') + to + ' (send ' + out.send_id + ')', changed_by: who.email });
      return json({ ...out, serial: rc.serial, test_copy: isTest, donor_email: isTest ? donorTo : undefined, basis, marked: out.status === 'sent' && !isTest }, out.error && !out.send_id ? 400 : 200);
    }
    if (action === 'receipt_sample') {
      /* v5 (wave185): the receipt email as the donor will get it, with a SAMPLE receipt PDF attached, to a test recipient (admins) */
      if (!admin) return json({ error: 'admins only' }, 403);
      const to = String(body.to || who.email || '').trim().toLowerCase();
      if (!isEmail(to)) return json({ error: 'a recipient is needed' }, 400);
      if (!listOf(cfg.mail_test_recipients).includes(to) && !(to === who.email && onDomain(to, cfg))) return json({ error: 'Samples go only to the test recipients (' + (cfg.mail_test_recipients || 'none set') + ') or to your own team address.' }, 403);
      const fr = body.lang === 'fr';
      const sec = await getSecret('WA_TRIGGER_SECRET'); if (!sec) return json({ error: 'the trigger secret is unavailable' }, 500);
      const r = await fetch(SUPABASE_URL + '/functions/v1/receipt-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-wa-secret': sec, Authorization: 'Bearer ' + ANON_KEY, apikey: ANON_KEY }, body: JSON.stringify({ action: 'check', return: true, lang: fr ? 'fr' : 'en' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.pdf_b64) return json({ error: 'The sample PDF could not be drawn: ' + String(j.error || r.status) }, 502);
      const tpl = await template(fr ? 'receipt_fr' : 'receipt'); if (!tpl) return json({ error: 'the receipt email template is missing' }, 400);
      const c = await contactByEmail(to);
      const first = c ? firstName(c) : '';
      const vars: Record<string, string> = {
        thanks_to: fr ? (first ? 'Merci, ' + first : 'Merci') : (first ? 'Thank you, ' + first : 'Thank you'),
        greeting: fr ? (first ? 'Bonjour ' + first + ',' : 'Bonjour,') : (first ? 'Hi ' + first + ',' : 'Hi there,'),
        amount: '$50.00', gift_date_line: fr ? ' du 9 août 2026' : ' on 9 August 2026', serial: 'CHECK-0001 (sample)', monthly_note: '',
        extra_html: '<p>' + esc(fr ? 'Ceci est un exemple : le reçu joint est marqué EXEMPLE et n’est pas un reçu officiel.' : 'This is a sample: the attached receipt is marked SAMPLE and is not an official receipt.') + '</p>',
        extra_text: (fr ? 'Ceci est un exemple : le reçu joint est marqué EXEMPLE et n’est pas un reçu officiel.' : 'This is a sample: the attached receipt is marked SAMPLE and is not an official receipt.') + '\n\n'
      };
      const out = await deliver({ c, to, tpl, vars, cfg, kind: 'transactional', isTest: true, basis: 'sample receipt email to a test recipient', who, content: { tpl, vars, kind: 'transactional', attachments: [{ filename: 'Welfare-Avenue-receipt-SAMPLE.pdf', content: String(j.pdf_b64) }] } });
      return json({ ...out, sample: true }, out.error && !out.send_id ? 400 : 200);
    }
    if (action === 'itinerary_preview' || action === 'itinerary_test') {
      /* v4 (wave182): the itinerary email for one roster row, as it will look; a test goes to the caller's own team address or a test recipient */
      const rid = Number(body.roster_id);
      if (!rid) return json({ error: 'roster_id is needed' }, 400);
      if (who.who !== 'automation') {
        const ok = await svc.rpc('wa182_staff_can_send', { p_email: who.email });
        if (ok.error || ok.data !== true) return json({ error: 'Only leaders, HR and admins send itineraries' }, 403);
      }
      const d = await itData(rid);
      if (!d) return json({ error: 'no such person on a roster' }, 404);
      if (!d.itinerary) return json({ error: 'This role has no itinerary (cooks get none), or the serving is past or cancelled.' }, 400);
      if (action === 'itinerary_preview') {
        const e = itineraryEmail(d, { note: body.note ? String(body.note).slice(0, 300) : null, isUpdate: !!body.is_update, lang: body.lang ? String(body.lang) : null, cfg, unsub: SUPABASE_URL + '/functions/v1/mail-unsubscribe?preview=1' });
        return json({ subject: e.subject, html: e.html, text: e.text, from: senderLine(cfg, null).from });
      }
      const to = String(body.to || who.email || '').trim().toLowerCase();
      if (!isEmail(to)) return json({ error: 'a recipient is needed' }, 400);
      if (!listOf(cfg.mail_test_recipients).includes(to) && !(to === who.email && onDomain(to, cfg))) return json({ error: 'Tests go only to the test recipients or to your own team address.' }, 403);
      const ins = await svc.from('crm_email_sends').insert({ contact_id: null, to_email: to, template_key: 'volunteer_itinerary', kind: 'test', status: 'sending', is_test: true, permission_basis: 'test of an itinerary',
        meta: { source: 'itinerary_test', roster_id: rid, note: body.note || null, is_update: !!body.is_update, lang: body.lang || null, caller: who.email }, created_by: who.email, claimed_at: new Date().toISOString() }).select('*').single();
      if (ins.error) return json({ error: 'send log: ' + ins.error.message }, 500);
      const r = await sendItineraryRow(ins.data, cfg, who);
      return json(r, r.status === 'sent' ? 200 : 502);
    }
    if (action === 'campaign_pump') {
      return json(await pump(cfg, who, who.who === 'automation' ? 12 : 5));
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    return json({ error: String(e).slice(0, 400) }, 500);
  }
});
