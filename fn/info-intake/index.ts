// Welfare Avenue: info-intake (v1, 21/12/26, wave449)
// Steel (21/12/26): "I want emails that come in to info@ that get automatically sent to hub@ to inform the person that sent us the
// email that a member of our team will respond within the next 7 days. And from there ... depending on the request the email should be
// forwarded directly to the appropriate manager(s)." His choices: the automatic reply goes only to real people with an ask, once per
// thread; the forward goes to named managers with the team address copied; no clear fit or sensitive mail goes to the three co-EDs;
// the routing is a setting (app_config mail_info_intake), so names change without a release. "Build it and release it."
//
// Purpose: mail-pull keeps reading hub@ and filing every email. For an email sent to info@ this function then decides the category
//   (the llm router, task mail_triage; rules first for system mail and threads a teammate is already on), sets the team, the person
//   it is with and the one-line ask on hub_mail, and sends two emails:
//     1. the automatic reply to the sender, from info@ (Gmail, the service account acting as info@), in their language, in the same
//        thread, once per thread and at most once a week per sender; during a break (settings.break) it says when we are back;
//     2. the forward to the category's people, from hub@, the team address copied, Reply-To the sender, with the ask first and a
//        link to the email in the Hub (where "With" hands it to someone else on the team).
//   An email mail-pull ignored as noise but that a real person wrote is filed for its team.
// Trigger: cron wa-info-intake (every 5 minutes) through public.call_edge; the Hub's team-inbox notification for an info@ email waits
//   for this function (hub_mail.intake is null until it has run; see trg_wa123_mail_filed and wa430_mail_after).
// Auth: x-wa-secret (cron), or an admin's Hub sign-in.
// Actions:
//   run      {max?}            : work through the info@ emails not yet handled (since settings.since)
//   preview  {ids?|since?,max?}: decide without writing or sending; results in wa_tmp_info_preview (mail_id, result)
//   status                     : the settings, whether info@ can send, the last 20 handled
//   sample   {to, category?, lang?}: both emails as they will look, to one of the Hub's test recipients only
// Tables: hub_mail (reads; writes department, status, kind, filed, ask, assignee, assignee_email, lane, lane_by, intake),
//   app_config (mail_info_intake), team_members (names), change_log (hub_mail), wa_tmp_info_preview (preview only).
// Side effects: two emails per handled email at most (see above); never a text, never a Slack message of its own.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const svc = createClient(SUPABASE_URL, SERVICE_KEY);
const HUB = 'hub@welfareavenue.com';
const INFO = 'info@welfareavenue.com';
const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-wa-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Cat = { label: string; team: string | null; team_en?: string; team_fr?: string; to: string[]; cc: string[]; reply: boolean; forward: boolean; request: boolean; quiet?: boolean; handoff?: string[]; add_unless_toronto?: string[]; hint?: string };
type Settings = {
  on: boolean; since: string;
  reply: { on: boolean; daily_cap: number; sender_days: number; en: string; en_break: string; fr: string; fr_break: string; sign_en: string; sign_fr: string };
  forward: { on: boolean };
  break?: { from: string; to: string; back_en: string; back_fr: string; by_en: string; by_fr: string } | null;
  categories: Record<string, Cat>;
};
type Row = { id: number; gmail_id: string; thread_id: string | null; internal_date: string; from_email: string; from_name: string; to_list: string; cc_list: string; subject: string; body_text: string; attachments: Array<{ filename: string }> | null; kind: string; department: string | null; status: string; reason: string | null; ask: string | null; summary: string | null; assignee: string | null; filed: Record<string, unknown> | null; created_at: string };
type Decision = { category: string; person: boolean; lang: 'en' | 'fr'; first_name: string | null; city: string; suspicious: boolean; ask: string; why: string };
type Plan = { mail_id: number; from: string; subject: string; category: string; label: string; team: string | null; to: string[]; cc: string[]; reply: boolean; reply_why: string; reply_text: string | null; forward: boolean; request: boolean; quiet: boolean; ask: string; lang: string; suspicious: boolean; hub_was: string; refile: boolean; why: string };

async function getSecret(name: string): Promise<string> {
  const { data, error } = await svc.rpc('get_secret', { secret_name: name });
  if (error || !data) throw new Error('secret ' + name + ' unavailable');
  return data as string;
}
async function log(entityId: string, field: string, newV: string) {
  try { await svc.from('change_log').insert({ entity_type: 'hub_mail', entity_id: entityId, field, old_value: null, new_value: newV.slice(0, 400), changed_by: 'info@ intake' }); } catch (_) { /* audit */ }
}
async function settings(): Promise<Settings> {
  const { data } = await svc.from('app_config').select('value').eq('key', 'mail_info_intake').maybeSingle();
  if (!data?.value) throw new Error('mail_info_intake is not set');
  return JSON.parse(String(data.value)) as Settings;
}
async function siteUrl(): Promise<string> {
  const { data } = await svc.from('app_config').select('value').eq('key', 'site_url').maybeSingle();
  return String((data?.value as string) || 'https://hub.welfareavenue.com').replace(/\/+$/, '');
}

/* ---- Google: the service account acts as hub@ (reads, the forward) or info@ (the automatic reply) ---- */
function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function pemToDer(pem: string): ArrayBuffer {
  const b = pem.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const raw = atob(b);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}
const TOKENS: Record<string, { value: string; exp: number }> = {};
async function googleToken(sub: string, scope: string): Promise<string> {
  const k = sub + ' ' + scope;
  const cached = TOKENS[k];
  if (cached && Date.now() < cached.exp - 60000) return cached.value;
  const sa = JSON.parse(await getSecret('GOOGLE_SA_KEY'));
  const now = Math.floor(Date.now() / 1000), enc = new TextEncoder();
  const head = b64url(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = b64url(enc.encode(JSON.stringify({ iss: sa.client_email, sub, scope, aud: sa.token_uri, iat: now, exp: now + 3600 })));
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claims)));
  const res = await fetch(sa.token_uri, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claims + '.' + b64url(sig) }) });
  const b = await res.json();
  if (!b.access_token) throw new Error('Google refused ' + sub + ': ' + String(b.error_description || b.error || res.status).slice(0, 160));
  TOKENS[k] = { value: String(b.access_token), exp: Date.now() + 3500 * 1000 };
  return TOKENS[k].value;
}
const SEND = 'https://www.googleapis.com/auth/gmail.send';
const READ = 'https://www.googleapis.com/auth/gmail.readonly';
async function gmailSend(as: string, mime: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const raw = b64url(new TextEncoder().encode(mime));
  for (let attempt = 0; attempt < 3; attempt++) {
    let token: string;
    try { token = await googleToken(as, SEND); } catch (e) { return { ok: false, error: String((e as Error).message || e).slice(0, 200) }; }
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ raw }) });
    const txt = await res.text();
    if (res.ok) { let id = ''; try { id = String(JSON.parse(txt).id || ''); } catch (_) { /* no id */ } return { ok: true, id }; }
    const busy = res.status === 429 || res.status >= 500 || (res.status === 403 && /rate ?limit/i.test(txt));
    if (busy && attempt < 2) { await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); continue; }
    return { ok: false, error: 'Gmail answered ' + res.status + ': ' + txt.replace(/\s+/g, ' ').slice(0, 160) };
  }
  return { ok: false, error: 'Gmail did not answer' };
}
/* the original's Message-ID, read from hub@'s copy, so the reply lands in the sender's thread */
async function messageId(gmailId: string): Promise<string | null> {
  try {
    const token = await googleToken(HUB, READ);
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(gmailId) + '?format=metadata&metadataHeaders=Message-ID&metadataHeaders=Auto-Submitted&metadataHeaders=Precedence', { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) return null;
    const m = await res.json();
    // deno-lint-ignore no-explicit-any
    const hs = ((m.payload?.headers || []) as any[]);
    const get = (n: string) => { const h = hs.find(x => String(x.name).toLowerCase() === n); return h ? String(h.value) : ''; };
    if (/auto-(replied|generated)/i.test(get('auto-submitted')) || /bulk|junk|list/i.test(get('precedence'))) return 'AUTO';
    return get('message-id') || null;
  } catch (_) { return null; }
}

/* ---- MIME ---- */
function mimeWord(s: string): string {
  // deno-lint-ignore no-control-regex
  return /^[\x00-\x7F]*$/.test(s) ? s : '=?UTF-8?B?' + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + '?=';
}
function b64lines(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return (btoa(bin).match(/.{1,76}/g) || []).join('\r\n');
}
const sx = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const oneLine = (s: string) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
function mime(h: { from: string; to: string[]; cc?: string[]; replyTo?: string | null; subject: string; inReplyTo?: string | null; auto: 'auto-replied' | 'auto-generated' }, text: string, html: string): string {
  const boundary = 'wa449' + crypto.randomUUID().replace(/-/g, '');
  return [
    'From: ' + h.from,
    'To: ' + h.to.join(', '),
    ...(h.cc && h.cc.length ? ['Cc: ' + h.cc.join(', ')] : []),
    ...(h.replyTo ? ['Reply-To: ' + h.replyTo] : []),
    'Subject: ' + mimeWord(oneLine(h.subject).slice(0, 200)),
    ...(h.inReplyTo ? ['In-Reply-To: ' + h.inReplyTo, 'References: ' + h.inReplyTo] : []),
    'MIME-Version: 1.0',
    'Auto-Submitted: ' + h.auto,
    'X-Auto-Response-Suppress: All',
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    '',
    '--' + boundary,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    b64lines(text),
    '--' + boundary,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    b64lines(html),
    '--' + boundary + '--',
    '',
  ].join('\r\n');
}
const textHtml = (t: string) => '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:22px;color:#1c1c1c;">' + sx(t).replace(/\n/g, '<br>') + '</div>';

/* ---- deciding ---- */
const AUTO_SENDER = /(^|[._+-])(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|bounces?|notifications?|notify|alerts?|newsletters?|news|digest|dmarc[a-z_.-]*|dmarcreport|mailer|billing|invoice[a-z0-9+_.-]*|receipts?|statements?|catch|causes|security|updates?|marketing|campaigns?)@/i;
const AUTO_SUBJECT = /^(auto(matic)?[- ]?(reply|response)|out of office|réponse automatique|absence|undeliverable|delivery status|report domain|\[preview\] report domain)/i;
const RULE_NOISE = /^(system or calendar mail|security mail)/i;
function staffOn(r: Row, staff: Set<string>): string | null {
  const from = String(r.from_email || '').toLowerCase();
  if (staff.has(from)) return from;
  const hay = (String(r.to_list || '') + ',' + String(r.cc_list || '')).toLowerCase();
  for (const e of staff) if (hay.indexOf(e) >= 0) return e;
  return null;
}
async function decide(r: Row, s: Settings): Promise<Decision> {
  const keys = Object.keys(s.categories);
  const tool = {
    name: 'route_info',
    description: 'What an email sent to info@welfareavenue.com is, so it reaches the right people.',
    input_schema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: keys },
        person: { type: 'boolean', description: 'True only when a real person wrote this themselves and is waiting to hear back from Welfare Avenue (a question, an offer, a request, an application). False for automated mail, receipts, notices, newsletters, mass mailings and sales pitches.' },
        language: { type: 'string', enum: ['en', 'fr'], description: 'The language the sender wrote in' },
        first_name: { type: ['string', 'null'], description: 'The sender\'s first name as they sign or as their display name shows, else null. Never an organization name.' },
        city: { type: 'string', enum: ['montreal', 'toronto', 'both', 'unknown'], description: 'Which city the email is about' },
        suspicious: { type: 'boolean', description: 'True when it looks like phishing or a scam: a legal or account threat from a free email address, a sender who does not match who they claim to be, pressure to click a link or to answer within days. False for ordinary notices from a bank, a payment service or a platform we use.' },
        ask: { type: 'string', description: 'One line, at most 160 characters, to the teammate who will handle it: what to do (reply, book, confirm, decide, send), with who, what and when. Plain and kind. No em dashes.' },
        why: { type: 'string', description: 'A few words on why this category' },
      },
      required: ['category', 'person', 'language', 'first_name', 'city', 'suspicious', 'ask', 'why'],
    },
  };
  const system = 'Emails sent to info@welfareavenue.com, the public address of Welfare Avenue (a youth-powered charity serving meals and essentials to people in need in Montreal and Toronto), are sorted into one category so the right people receive them. Pick exactly one category from the list. Read the whole email: a first-person message from an ordinary address is a real person even when it is short. Categories:\n'
    + keys.map(k => '- ' + k + ': ' + s.categories[k].label + (s.categories[k].hint ? '. ' + s.categories[k].hint : '')).join('\n')
    + '\nNever use em dashes.';
  const user = 'From: ' + r.from_name + ' <' + r.from_email + '>\nDate: ' + r.internal_date + '\nSubject: ' + r.subject + '\nAttachments: ' + ((r.attachments || []).map(a => a.filename).join(', ') || 'none')
    + '\n\nBODY:\n' + String(r.body_text || '').slice(0, 5000);
  const res = await fetch(SUPABASE_URL + '/functions/v1/llm', {
    method: 'POST', headers: { 'Authorization': 'Bearer ' + SERVICE_KEY, 'x-wa-task': 'mail_triage', 'x-wa-caller': 'info-intake', 'Content-Type': 'application/json' },
    body: JSON.stringify({ max_tokens: 500, temperature: 0, system, messages: [{ role: 'user', content: user }], tools: [tool], tool_choice: { type: 'tool', name: 'route_info' } }),
  });
  if (!res.ok) throw new Error('the Hub could not read it (' + res.status + ')');
  const body = await res.json();
  // deno-lint-ignore no-explicit-any
  const tu = (body.content || []).find((c: any) => c.type === 'tool_use');
  if (!tu?.input) throw new Error('the Hub gave no decision');
  const i = tu.input as Record<string, unknown>;
  const category = keys.includes(String(i.category)) ? String(i.category) : 'sensitive';
  return {
    category, person: i.person === true, lang: i.language === 'fr' ? 'fr' : 'en',
    first_name: i.first_name ? String(i.first_name).replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 40) || null : null,
    city: ['montreal', 'toronto', 'both'].includes(String(i.city)) ? String(i.city) : 'unknown',
    suspicious: i.suspicious === true,
    ask: String(i.ask || '').replace(/\s*—\s*/g, ', ').replace(/\s+/g, ' ').trim().slice(0, 200),
    why: String(i.why || '').slice(0, 160),
  };
}
function todayToronto(): string { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' }); }
function onBreak(s: Settings): boolean { const b = s.break; if (!b) return false; const t = todayToronto(); return t >= b.from && t < b.to; }
function replyText(s: Settings, c: Cat, d: Decision): string {
  const brk = onBreak(s), fr = d.lang === 'fr';
  let body = fr ? (brk ? s.reply.fr_break : s.reply.fr) : (brk ? s.reply.en_break : s.reply.en);
  const team = fr ? (c.team_fr || 'concernée') : (c.team_en || 'right');
  body = body.replace(/\{team\}/g, team).replace(/\{back\}/g, s.break ? (fr ? s.break.back_fr : s.break.back_en) : '').replace(/\{by\}/g, s.break ? (fr ? s.break.by_fr : s.break.by_en) : '');
  const hi = fr ? (d.first_name ? 'Bonjour ' + d.first_name + ',' : 'Bonjour,') : (d.first_name ? 'Hi ' + d.first_name + ',' : 'Hello,');
  return hi + '\n\n' + body + '\n\n' + (fr ? s.reply.sign_fr : s.reply.sign_en);
}
async function plan(r: Row, s: Settings, staff: Set<string>, opts: { repliedThreads: Set<string>; repliedSenders: Set<string>; repliesToday: number }): Promise<{ plan: Plan; d: Decision | null }> {
  const base = { mail_id: r.id, from: (r.from_name ? r.from_name + ' ' : '') + '<' + r.from_email + '>', subject: r.subject, hub_was: (r.status === 'ignored' ? 'ignored' : (r.department || 'no team')) + (r.assignee ? ' / ' + r.assignee : '') };
  const none = (category: string, why: string): { plan: Plan; d: null } => ({ d: null, plan: { ...base, category, label: category === 'on_thread' ? 'A teammate is already on the thread' : 'System mail', team: null, to: [], cc: [], reply: false, reply_why: why, reply_text: null, forward: false, request: false, quiet: category !== 'on_thread', ask: r.ask || '', lang: 'en', suspicious: false, refile: false, why } });
  if (r.kind === 'meeting_summary') return none('system', 'a meeting recap');
  if (r.status === 'ignored' && (RULE_NOISE.test(String(r.reason || '')) || AUTO_SENDER.test(r.from_email) || AUTO_SUBJECT.test(r.subject) || /@welfareavenue\.com$/i.test(r.from_email))) return none('system', 'automated sender');
  const on = staffOn(r, staff);
  if (on) return none('on_thread', on + ' is on the email');
  const d = await decide(r, s);
  const c = s.categories[d.category];
  const to = c.to.slice();
  for (const e of (c.add_unless_toronto || [])) if (d.city !== 'toronto' && !to.includes(e)) to.push(e);
  let reply = false, why = '';
  if (!s.reply.on) why = 'automatic replies are off';
  else if (!c.reply) why = 'this category gets no automatic reply';
  else if (!d.person) why = 'not a person waiting on us';
  else if (d.suspicious) why = 'looks like a scam';
  else if (AUTO_SENDER.test(r.from_email)) why = 'automated sender';
  else if (AUTO_SUBJECT.test(r.subject)) why = 'an automatic message';
  else if (/@welfareavenue\.com$/i.test(r.from_email)) why = 'from our own team';
  else if (r.thread_id && opts.repliedThreads.has(r.thread_id)) why = 'this thread already got the reply';
  else if (opts.repliedSenders.has(r.from_email.toLowerCase())) why = 'this sender got the reply in the last ' + s.reply.sender_days + ' days';
  else if (opts.repliesToday >= s.reply.daily_cap) why = 'daily cap reached';
  else reply = true;
  const forward = s.forward.on && c.forward && to.length > 0;
  return { d, plan: { ...base, category: d.category, label: c.label, team: c.team, to, cc: c.cc.filter(e => !to.includes(e)), reply, reply_why: reply ? 'a person with an ask' : why, reply_text: reply ? replyText(s, c, d) : null, forward, request: c.request && d.person, quiet: c.quiet === true, ask: d.ask || r.ask || '', lang: d.lang, suspicious: d.suspicious, refile: r.status === 'ignored' && !!c.team && c.quiet !== true, why: d.why } };
}

/* ---- the two emails ---- */
async function sendReply(r: Row, p: Plan): Promise<Record<string, unknown>> {
  const mid = await messageId(r.gmail_id);
  if (mid === 'AUTO') return { sent: false, why: 'the original was an automatic message' };
  const subject = /^re:/i.test(r.subject) ? r.subject : 'Re: ' + r.subject;
  const text = String(p.reply_text || '');
  const out = await gmailSend(INFO, mime({ from: 'Welfare Avenue <' + INFO + '>', to: [r.from_email], subject, inReplyTo: mid, auto: 'auto-replied' }, text, textHtml(text)));
  return out.ok ? { sent: true, at: new Date().toISOString(), gmail_id: out.id || null, lang: p.lang } : { sent: false, error: out.error };
}
async function sendForward(r: Row, p: Plan, s: Settings, replied: boolean, site: string, names: Record<string, string>): Promise<Record<string, unknown>> {
  const c = s.categories[p.category];
  const who = (r.from_name ? r.from_name + ' ' : '') + '<' + r.from_email + '>';
  const when = new Date(r.internal_date).toLocaleString('en-CA', { timeZone: 'America/Toronto', dateStyle: 'medium', timeStyle: 'short' });
  const link = site + '/#requests/m/' + r.id;
  const brk = onBreak(s);
  const lines: string[] = [];
  if (p.suspicious) lines.push('Careful: this looks like it could be a scam. Do not click its links or reply before checking who really sent it.', '');
  lines.push(p.ask || 'Please take a look and reply to them.', '');
  lines.push('From: ' + who, 'Sent to info@ on ' + when, 'What it is: ' + c.label);
  lines.push('With: ' + p.to.map(e => names[e] || e).join(', ') + (p.cc.length ? ' (copied: ' + p.cc.map(e => names[e] || e).join(', ') + ')' : ''));
  lines.push(replied ? 'They were told: a member of our team will respond ' + (brk && s.break ? 'by ' + s.break.by_en + ' (we are on break until ' + s.break.back_en + ')' : 'within 7 days') + '.' : 'No automatic reply was sent to them.');
  lines.push('', 'Reply to this email and it goes straight to ' + (r.from_name || r.from_email) + '.');
  lines.push('Open it in the Hub: ' + link);
  if (c.handoff && c.handoff.length) lines.push('To hand it to someone on your team (' + c.handoff.map(e => names[e] || e).join(', ') + '), open it in the Hub and change "With".');
  lines.push('When it is dealt with, mark it handled in the Hub.');
  const top = lines.join('\n');
  const orig = '---------- Forwarded message ---------\nFrom: ' + who + '\nDate: ' + when + '\nSubject: ' + r.subject + '\nTo: ' + INFO
    + ((r.attachments || []).length ? '\nAttachments (in the Hub): ' + (r.attachments || []).map(a => a.filename).join(', ') : '')
    + '\n\n' + String(r.body_text || '').slice(0, 12000);
  const text = top + '\n\n' + orig;
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:22px;color:#1c1c1c;">'
    + sx(top).replace(sx(link), '<a href="' + link + '">' + sx(link) + '</a>').replace(/\n/g, '<br>')
    + '<br><br><div style="border-left:3px solid #103f39;padding-left:12px;color:#333;">' + sx(orig).replace(/\n/g, '<br>') + '</div></div>';
  const out = await gmailSend(HUB, mime({ from: 'Welfare Avenue Hub <' + HUB + '>', to: p.to, cc: p.cc, replyTo: r.from_email, subject: 'Fwd: ' + r.subject, auto: 'auto-generated' }, text, html));
  return out.ok ? { sent: true, at: new Date().toISOString(), to: p.to, cc: p.cc } : { sent: false, error: out.error, to: p.to, cc: p.cc };
}

/* ---- the work ---- */
const COLS = 'id, gmail_id, thread_id, internal_date, from_email, from_name, to_list, cc_list, subject, body_text, attachments, kind, department, status, reason, ask, summary, assignee, filed, created_at';
async function context(s: Settings) {
  const { data: tm } = await svc.from('team_members').select('name, email').eq('active', true);
  const staff = new Set<string>(), names: Record<string, string> = {};
  for (const m of (tm || []) as Array<{ name: string; email: string | null }>) { if (m.email && /@welfareavenue\.com$/i.test(m.email)) { const e = m.email.toLowerCase(); if (e !== HUB && e !== INFO) { staff.add(e); names[e] = m.name; } } }
  const since = new Date(Date.now() - s.reply.sender_days * 86400000).toISOString();
  const { data: rep } = await svc.from('hub_mail').select('thread_id, from_email, intake').eq('mailbox', 'info').not('intake', 'is', null).gte('created_at', new Date(Date.now() - 90 * 86400000).toISOString());
  const repliedThreads = new Set<string>(), repliedSenders = new Set<string>();
  let repliesToday = 0;
  const today = todayToronto();
  // deno-lint-ignore no-explicit-any
  for (const x of (rep || []) as any[]) {
    const at = x.intake?.reply?.at as string | undefined;
    if (!at || x.intake?.reply?.sent !== true) continue;
    if (x.thread_id) repliedThreads.add(x.thread_id);
    if (at >= since) repliedSenders.add(String(x.from_email || '').toLowerCase());
    if (new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' }) === today) repliesToday++;
  }
  return { staff, names, repliedThreads, repliedSenders, repliesToday };
}
async function run(max: number): Promise<Record<string, unknown>> {
  const s = await settings();
  if (!s.on) return { ok: true, on: false };
  const { data, error } = await svc.from('hub_mail').select(COLS).eq('mailbox', 'info').is('intake', null).in('status', ['filed', 'ignored']).gte('created_at', s.since).not('gmail_id', 'like', 'test-%').order('created_at', { ascending: true }).limit(max);
  if (error) throw new Error(error.message);
  const rows = (data || []) as Row[];
  if (!rows.length) return { ok: true, handled: 0 };
  const ctx = await context(s), site = await siteUrl();
  const done: Record<string, unknown>[] = [];
  for (const r of rows) {
    let p: Plan;
    try { p = (await plan(r, s, ctx.staff, ctx)).plan; }
    catch (e) {
      /* could not decide: let the Hub's own filing stand and tell its team, as before this function existed */
      await svc.from('hub_mail').update({ intake: { error: String((e as Error).message || e).slice(0, 200), at: new Date().toISOString() } }).eq('id', r.id).is('intake', null);
      done.push({ id: r.id, error: String((e as Error).message || e).slice(0, 120) });
      continue;
    }
    const intake: Record<string, unknown> = { category: p.category, label: p.label, to: p.to, cc: p.cc, lang: p.lang, why: p.why, quiet: p.quiet, suspicious: p.suspicious, reply: { planned: p.reply, why: p.reply_why }, forward: { planned: p.forward }, at: new Date().toISOString() };
    const patch: Record<string, unknown> = { intake };
    if (p.category !== 'system' && p.category !== 'on_thread') {
      if (p.team && (p.refile || (r.status === 'filed' && r.department !== p.team && r.kind === 'update'))) patch.department = p.team;
      if (p.refile) { patch.status = 'filed'; patch.kind = 'update'; patch.filed = { type: 'info', id: null, department: p.team, title: r.subject, site, by: 'info-intake' }; }
      if (p.ask && (!r.ask || p.refile)) patch.ask = p.ask;
      const first = p.to.find(e => ctx.names[e]);
      if (first) { patch.assignee = ctx.names[first]; patch.assignee_email = first; } else if (p.to.length || p.quiet) { patch.assignee = null; patch.assignee_email = null; }
      if (p.request && (r.status === 'filed' || p.refile)) { patch.lane = 'request'; patch.lane_by = 'info-intake'; }
    }
    /* claim the email first (only one run ever gets it), then send */
    const claim = await svc.from('hub_mail').update(patch).eq('id', r.id).is('intake', null).select('id');
    if (claim.error || !(claim.data || []).length) { done.push({ id: r.id, skipped: claim.error ? claim.error.message : 'already handled' }); continue; }
    let reply: Record<string, unknown> = { planned: false, why: p.reply_why }, forward: Record<string, unknown> = { planned: false };
    if (p.reply) {
      reply = { planned: true, ...(await sendReply(r, p)) };
      if (reply.sent === true) { if (r.thread_id) ctx.repliedThreads.add(r.thread_id); ctx.repliedSenders.add(r.from_email.toLowerCase()); ctx.repliesToday++; }
    }
    if (p.forward) forward = { planned: true, ...(await sendForward(r, p, s, reply.sent === true, site, ctx.names)) };
    await svc.from('hub_mail').update({ intake: { ...intake, reply, forward } }).eq('id', r.id);
    await log(String(r.id), 'info@ intake', p.label + (p.to.length ? ' -> ' + p.to.map(e => ctx.names[e] || e).join(', ') : '') + (reply.sent === true ? '; automatic reply sent' : '') + (forward.sent === true ? '; forwarded' : '') + (reply.error || forward.error ? '; a send failed' : ''));
    done.push({ id: r.id, category: p.category, reply: reply.sent === true, forward: forward.sent === true, error: reply.error || forward.error || null });
  }
  return { ok: true, handled: done.length, done };
}
async function preview(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const s = await settings();
  let q = svc.from('hub_mail').select(COLS).eq('mailbox', 'info').in('status', ['filed', 'ignored']);
  if (Array.isArray(body.ids) && body.ids.length) q = q.in('id', (body.ids as unknown[]).map(Number));
  else q = q.gte('internal_date', String(body.since || new Date(Date.now() - 7 * 86400000).toISOString())).order('internal_date', { ascending: true }).limit(Math.min(40, Number(body.max || 20)));
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const ctx = await context(s);
  let n = 0;
  for (const r of (data || []) as Row[]) {
    let result: Record<string, unknown>;
    try { result = (await plan(r, s, ctx.staff, ctx)).plan as unknown as Record<string, unknown>; } catch (e) { result = { mail_id: r.id, error: String((e as Error).message || e).slice(0, 200) }; }
    await svc.from('wa_tmp_info_preview').upsert({ mail_id: r.id, result, at: new Date().toISOString() });
    n++;
  }
  return { ok: true, previewed: n };
}
async function status(): Promise<Record<string, unknown>> {
  const s = await settings();
  const can: Record<string, unknown> = {};
  try { await googleToken(INFO, SEND); can.info_send = true; } catch (e) { can.info_send = String((e as Error).message || e).slice(0, 200); }
  try { await googleToken(HUB, SEND); can.hub_send = true; } catch (e) { can.hub_send = String((e as Error).message || e).slice(0, 200); }
  try { await googleToken(HUB, READ); can.hub_read = true; } catch (e) { can.hub_read = String((e as Error).message || e).slice(0, 200); }
  const { data } = await svc.from('hub_mail').select('id, internal_date, from_email, subject, department, assignee, intake').eq('mailbox', 'info').not('intake', 'is', null).order('created_at', { ascending: false }).limit(20);
  const { count } = await svc.from('hub_mail').select('id', { count: 'exact', head: true }).eq('mailbox', 'info').is('intake', null).in('status', ['filed', 'ignored']).gte('created_at', s.since);
  return { ok: true, on: s.on, since: s.since, on_break: onBreak(s), can, waiting: count || 0, last: data || [] };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let caller: string | null = null;
  try { const g = req.headers.get('x-wa-secret'); if (g && g === (await getSecret('WA_TRIGGER_SECRET'))) caller = 'automation'; } catch (_) { /* no */ }
  if (!caller) {
    const authHeader = req.headers.get('Authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const asUser = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
      try { const a = await asUser.rpc('is_hub_admin'); if (a.data === true) { const u = await asUser.auth.getUser(); caller = (u.data?.user?.email || '').toLowerCase() || null; } } catch (_) { /* no */ }
    }
  }
  if (!caller) return json({ error: 'unauthorized' }, 401);
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const action = String(body.action || 'status');
  try {
    if (action === 'status') {
      const out = await status();
      if (body.keep === true) await svc.from('wa_tmp_info_preview').upsert({ mail_id: 0, result: out, at: new Date().toISOString() });
      return json(out);
    }
    if (action === 'sample') {
      /* both emails as they will look, sent only to one of the Hub's test recipients (app_config mail_test_recipients) */
      const { data: tr } = await svc.from('app_config').select('value').eq('key', 'mail_test_recipients').maybeSingle();
      const allowed = String(tr?.value || '').toLowerCase().split(/[\s,;"\[\]]+/).filter(x => x.includes('@'));
      const to = String(body.to || '').toLowerCase();
      if (!allowed.includes(to)) return json({ error: 'A sample goes to a test recipient only.' }, 400);
      const s = await settings(), site = await siteUrl(), ctx = await context(s);
      const key = String(body.category || 'volunteer_individual');
      const c = s.categories[key];
      if (!c) return json({ error: 'unknown category' }, 400);
      const fr = body.lang === 'fr';
      const d: Decision = { category: key, person: true, lang: fr ? 'fr' : 'en', first_name: 'Alex', city: 'montreal', suspicious: false, ask: 'Reply to Alex with the next serving dates and the volunteer sign-up form.', why: 'sample' };
      const r: Row = { id: 0, gmail_id: 'sample', thread_id: null, internal_date: new Date().toISOString(), from_email: to, from_name: 'Alex Sample', to_list: INFO, cc_list: '', subject: '[Sample] ' + (fr ? 'Bénévolat en janvier' : 'Volunteering in January'), body_text: fr ? 'Bonjour,\n\nJ\'aimerais faire du bénévolat à un de vos services du dimanche en janvier. Comment puis-je m\'inscrire?\n\nMerci,\nAlex' : 'Hello,\n\nI would love to volunteer at one of your Sunday servings in January. How do I sign up?\n\nThank you,\nAlex', attachments: [], kind: 'update', department: c.team, status: 'filed', reason: null, ask: null, summary: null, assignee: null, filed: null, created_at: new Date().toISOString() };
      const real = c.to.slice();
      const p: Plan = { mail_id: 0, from: 'Alex Sample <' + to + '>', subject: r.subject, category: key, label: c.label, team: c.team, to: real, cc: c.cc, reply: true, reply_why: 'sample', reply_text: replyText(s, c, d), forward: true, request: true, quiet: false, ask: d.ask, lang: d.lang, suspicious: false, hub_was: 'sample', refile: false, why: 'sample' };
      const reply = await sendReply(r, p);
      /* the forward names the real people in its text, but is addressed to the test recipient alone */
      const names = { ...ctx.names };
      const shown = { ...p, to: [to], cc: [] as string[] };
      names[to] = real.map(e => ctx.names[e] || e).join(', ') + (c.cc.length ? ' (copied: ' + c.cc.join(', ') + ')' : '') + ' [sample: sent to you only]';
      const forward = await sendForward(r, shown, s, reply.sent === true, site, names);
      const out = { ok: true, to, reply, forward };
      await svc.from('wa_tmp_info_preview').upsert({ mail_id: -1, result: out, at: new Date().toISOString() });
      return json(out);
    }
    if (action === 'run' || action === 'preview') {
      const job = (action === 'run' ? run(Math.min(25, Number(body.max || 12))) : preview(body)).catch(async (e) => { console.error(action + ' failed', e); await log('0', 'info@ intake failed', String((e as Error).message || e)); return { error: String(e) }; });
      if (body.wait === true) return json(await job);
      // @ts-ignore EdgeRuntime is provided by the Supabase edge runtime
      if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) { EdgeRuntime.waitUntil(job); return json({ accepted: true }, 202); }
      return json(await job);
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e).slice(0, 300) }, 500);
  }
});
