// Welfare Avenue: social-flows (v1.1, 12/12/26: Try a comment also finds a flow set on one post; v1 06/12/26, wave369)
// Steel, 06/12/26: "Okay set up FewChat in content studio" (FewChat is a self-hosted ManyChat: comment a keyword on Instagram,
// get the link by direct message). The Content Studio's keyword replies, on the Hub's own Meta app: when someone comments one
// of a flow's keywords on our Instagram, they get the flow's message as Instagram's private reply (one direct message per
// comment, within 7 days of it), and, when the flow has one, a public reply under their comment.
// Steel's standing rule (17/11/26): nothing goes out from the Hub unless a person chooses it. Here the choice is made twice,
// by a marketing lead or an admin: Sending (hub_settings studio_flows.mode: off, test, live) and each flow's own switch.
// With Sending off this function reads one setting and stops: nothing is sent, read from Meta or recorded.
// Trigger: meta-events, the moment Meta reports an Instagram comment (action comment); cron wa-social-flows every 10 minutes
// (action scan, the safety net: it reads the comments the inbox already holds); the Studio's page (status, try, scan).
// Auth: verify_jwt off. x-wa-secret (meta-events and the cron), or a signed-in staff member who is on the marketing team or
// an admin (wa225_marketing) for status, try and scan. comment is for the automation only.
// Actions (POST):
//   comment {comment_id}   the comment is read back from Meta (the alert is only a hint), matched and answered
//   scan                   every Instagram comment of the last 6 days in social_comments that no run covers yet
//   try {text, media_external_id?}   which flow would answer this comment; reads only, sends nothing
//   status                 Sending, the counts of the last 7 days, whether Meta still limits who we can message
// A comment is answered once (social_flow_runs.comment_id is unique and is claimed before anything is sent). Never answered:
// our own comments, a comment older than 7 days or older than the moment its flow was turned on, the same person twice for
// one flow inside 24 hours (repeat), anything past the hourly limit (capped), and, on Test, anyone but the test accounts (held).
// Tables: social_flows (read), social_flow_runs (write), social_comments and social_accounts (read), hub_settings
// studio_flows and studio_dm_sync (read), change_log (one line per message sent, never its text or the person's name).
// Vault: META_SYSTEM_TOKEN (a Page token is derived from it), WA_TRIGGER_SECRET.
// Side effects: an Instagram direct message to the commenter and, when set, a public reply under their comment. Nothing else.
// Until Meta grants Advanced Access for instagram_manage_messages, Meta refuses the message for anyone without a role on the
// HUB-Analytics app; the run is kept as failed with Meta's reason.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const svc = createClient(SUPABASE_URL, SERVICE_KEY);
const GRAPH = 'https://graph.facebook.com/v23.0';
const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-wa-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
// deno-lint-ignore no-explicit-any
type Any = any;
const WINDOW_MS = 7 * 86400000;   // Meta: a private reply within 7 days of the comment
const SCAN_MS = 6 * 86400000;     // the scan stays a day inside that

async function getSecret(name: string): Promise<string> {
  const { data, error } = await svc.rpc('get_secret', { secret_name: name });
  if (error || !data) throw new Error('secret ' + name + ' unavailable');
  return data as string;
}
function same(a: string, b: string): boolean { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
type Me = { email: string; auto: boolean };
async function caller(req: Request): Promise<Me | null> {
  const g = req.headers.get('x-wa-secret');
  if (g) { let s = ''; try { s = await getSecret('WA_TRIGGER_SECRET'); } catch (_) { s = ''; } if (s && same(g, s)) return { email: 'automation', auto: true }; }
  const auth = req.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const asUser = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } } });
  const { data } = await asUser.auth.getUser();
  const email = String(data?.user?.email || '').toLowerCase();
  if (!email) return null;
  const { data: mk } = await asUser.rpc('wa225_marketing');
  return mk === true ? { email, auto: false } : null;
}
async function graph(method: 'GET' | 'POST', path: string, token: string, params: Record<string, string> = {}, body?: Any): Promise<Any> {
  const u = new URL(GRAPH + (path.startsWith('/') ? path : '/' + path));
  let init: RequestInit;
  if (method === 'GET') { for (const k of Object.keys(params)) u.searchParams.set(k, params[k]); init = { method, headers: { Authorization: 'Bearer ' + token } }; }
  else if (body) init = { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  else { const b = new URLSearchParams(); for (const k of Object.keys(params)) b.set(k, params[k]); init = { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/x-www-form-urlencoded' }, body: b.toString() }; }
  const res = await fetch(u.toString(), init);
  const b = await res.json().catch(() => ({}));
  if (!res.ok || b.error) { const e = b.error || {}; throw new Error((e.error_user_msg || e.message || ('HTTP ' + res.status)) + (e.code ? ' (code ' + e.code + (e.error_subcode ? '/' + e.error_subcode : '') + ')' : '')); }
  return b;
}
type Ctx = { pageId: string; pageToken: string; igId: string; igHandle: string };
let CTX: { v: Ctx; at: number } | null = null;
async function ctx(): Promise<Ctx> {
  if (CTX && Date.now() - CTX.at < 20 * 60000) return CTX.v;
  const token = await getSecret('META_SYSTEM_TOKEN');
  const { data: accs } = await svc.from('social_accounts').select('platform, external_id, handle, status').in('platform', ['facebook', 'instagram']).in('status', ['connected', 'error']);
  const fb = ((accs || []) as Any[]).find(a => a.platform === 'facebook');
  const ig = ((accs || []) as Any[]).find(a => a.platform === 'instagram');
  if (!fb || !ig) throw new Error('Instagram is not connected (Content Studio, Connections)');
  let pt = token;
  try { const r = await graph('GET', '/' + fb.external_id, token, { fields: 'access_token' }); if (r.access_token) pt = String(r.access_token); } catch (_) { pt = token; /* the vault token may already be the Page's */ }
  const v = { pageId: String(fb.external_id), pageToken: pt, igId: String(ig.external_id), igHandle: String(ig.handle || '').replace(/^@/, '').toLowerCase() };
  CTX = { v, at: Date.now() };
  return v;
}

/* ---------- settings, flows, matching ---------- */
type Settings = { mode: 'off' | 'test' | 'live'; test: string[]; cap: number };
async function settings(): Promise<Settings> {
  const { data } = await svc.from('hub_settings').select('value').eq('key', 'studio_flows').maybeSingle();
  const v = ((data && data.value) || {}) as Any;
  const mode = v.mode === 'live' ? 'live' : (v.mode === 'test' ? 'test' : 'off');
  return { mode, test: ((v.test_handles || []) as Any[]).map(h => String(h).toLowerCase().replace(/^@/, '')), cap: Math.max(1, Math.min(600, Number(v.hourly_cap) || 100)) };
}
type Flow = { id: number; name: string; keywords: string[]; match: string; media_external_id: string | null; dm_text: string; public_reply: string | null; active: boolean; active_since: string | null };
async function flows(onlyActive: boolean): Promise<Flow[]> {
  let q = svc.from('social_flows').select('id, name, keywords, match, media_external_id, dm_text, public_reply, active, active_since').is('archived_at', null).eq('platform', 'instagram');
  if (onlyActive) q = q.eq('active', true);
  const { data, error } = await q.order('id');
  if (error) throw new Error(error.message);
  return (data || []) as Flow[];
}
/* the same as public.wa369_norm: lower case, accents off, anything but letters and digits is a space */
function norm(s: string): string {
  return String(s || '').toLowerCase().replace(/œ/g, 'o').replace(/æ/g, 'a').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function matchFlow(list: Flow[], text: string, mediaId: string | null, anyPost = false): { flow: Flow; keyword: string } | null {
  const t = norm(text); if (!t) return null;
  const padded = ' ' + t + ' ';
  /* a flow for this post goes before a flow for every post; then the older flow */
  const order = list.filter(f => anyPost || !f.media_external_id || (mediaId && f.media_external_id === mediaId))
    .sort((a, b) => (a.media_external_id ? 0 : 1) - (b.media_external_id ? 0 : 1) || a.id - b.id);
  for (const f of order) {
    for (const k of (f.keywords || [])) {
      const key = norm(k); if (!key) continue;
      if (f.match === 'exact' ? t === key : padded.includes(' ' + key + ' ')) return { flow: f, keyword: key };
    }
  }
  return null;
}

/* ---------- one comment ---------- */
type Comment = { id: string; text: string; handle: string; fromId: string | null; mediaId: string | null; at: number };
async function readComment(id: string): Promise<Comment | null> {
  const c = await ctx();
  const r = await graph('GET', '/' + id, c.pageToken, { fields: 'id,text,username,timestamp,from,media{id}' });
  if (!r || !r.id) return null;
  return { id: String(r.id), text: String(r.text || ''), handle: String(r.username || (r.from && r.from.username) || '').toLowerCase(), fromId: r.from && r.from.id ? String(r.from.id) : null,
    mediaId: r.media && r.media.id ? String(r.media.id) : null, at: r.timestamp ? Date.parse(r.timestamp) : Date.now() };
}
function reason(e: unknown): string {
  const m = String((e as Error).message || e).slice(0, 260);
  if (/role on|advanced access|does not have the capability|2534001|\(code 10[/)]|\(code 200[/)]/i.test(m)) return 'Meta only lets us message people with a role on our Meta app until it approves Advanced Access. ' + m;
  if (/outside of allowed window|2534022|7 days/i.test(m)) return 'The comment is too old for a private reply (Meta allows 7 days). ' + m;
  return m;
}
async function handle(cm: Comment, source: 'webhook' | 'scan', st: Settings, list: Flow[]): Promise<string> {
  const c = await ctx();
  if ((cm.fromId && cm.fromId === c.igId) || (cm.handle && cm.handle === c.igHandle)) return 'ours';
  if (Date.now() - cm.at > WINDOW_MS) return 'too old';
  const hit = matchFlow(list, cm.text, cm.mediaId);
  if (!hit) return 'no keyword';
  const f = hit.flow;
  if (f.active_since && cm.at < Date.parse(f.active_since)) return 'before the flow was on';
  /* claim the comment first: the unique comment_id makes a second caller stop here */
  const claim = await svc.from('social_flow_runs').insert({ flow_id: f.id, comment_id: cm.id, media_external_id: cm.mediaId, author_handle: cm.handle || null, keyword: hit.keyword, status: 'claimed', source }).select('id').single();
  if (claim.error) return /duplicate|unique/i.test(claim.error.message) ? 'already handled' : 'not recorded: ' + claim.error.message.slice(0, 120);
  const runId = claim.data.id as number;
  const done = async (status: string, extra: Any = {}) => { await svc.from('social_flow_runs').update({ status, ...extra }).eq('id', runId); return status; };
  if (st.mode === 'test' && !(cm.handle && st.test.includes(cm.handle))) return await done('held');
  if (cm.handle) {
    const { count } = await svc.from('social_flow_runs').select('id', { count: 'exact', head: true }).eq('flow_id', f.id).eq('author_handle', cm.handle).eq('status', 'sent').gte('sent_at', new Date(Date.now() - 86400000).toISOString());
    if ((count || 0) > 0) return await done('repeat');
  }
  const { count: hour } = await svc.from('social_flow_runs').select('id', { count: 'exact', head: true }).eq('status', 'sent').gte('sent_at', new Date(Date.now() - 3600000).toISOString());
  if ((hour || 0) >= st.cap) return await done('capped');
  const text = f.dm_text.replace(/\{handle\}/g, cm.handle ? '@' + cm.handle : 'there').slice(0, 1000);
  try { await graph('POST', '/' + c.pageId + '/messages', c.pageToken, {}, { recipient: { comment_id: cm.id }, message: { text } }); }
  catch (e) { return await done('failed', { error: reason(e) }); }
  const now = new Date().toISOString();
  let pub = false, note: string | null = null;
  if (f.public_reply) {
    try { await graph('POST', '/' + cm.id + '/replies', c.pageToken, { message: f.public_reply.slice(0, 280) }); pub = true; }
    catch (e) { note = 'The message went; the public reply did not: ' + String((e as Error).message || e).slice(0, 200); }
  }
  await done('sent', { sent_at: now, public_replied: pub, error: note });
  const log = await svc.from('change_log').insert({ entity_type: 'social_flow', entity_id: String(f.id), field: 'sent', old_value: null, new_value: 'A direct message for the keyword "' + hit.keyword + '"' + (pub ? ', with the public reply' : ''), changed_by: 'social-flows' });
  if (log.error) console.warn('social-flows change_log', log.error.message);
  return 'sent';
}

async function onComment(id: string): Promise<Any> {
  const st = await settings(); if (st.mode === 'off') return { ok: true, result: 'sending is off' };
  const list = await flows(true); if (!list.length) return { ok: true, result: 'no flow is on' };
  const cm = await readComment(id); if (!cm) return { ok: true, result: 'comment not found' };
  return { ok: true, result: await handle(cm, 'webhook', st, list) };
}
async function scan(): Promise<Any> {
  const st = await settings(); if (st.mode === 'off') return { ok: true, mode: 'off', checked: 0 };
  const list = await flows(true); if (!list.length) return { ok: true, mode: st.mode, flows: 0, checked: 0 };
  const firstOn = Math.min(...list.map(f => f.active_since ? Date.parse(f.active_since) : Date.now()));
  const since = new Date(Math.max(Date.now() - SCAN_MS, firstOn)).toISOString();
  const { data: cms, error } = await svc.from('social_comments').select('external_id, media_external_id, author_handle, author_id, text, commented_at, from_us').eq('platform', 'instagram').gte('commented_at', since).order('commented_at', { ascending: true }).limit(400);
  if (error) throw new Error(error.message);
  const rows = ((cms || []) as Any[]).filter(r => !r.from_us && r.external_id);
  if (!rows.length) return { ok: true, mode: st.mode, flows: list.length, checked: 0 };
  const { data: seen } = await svc.from('social_flow_runs').select('comment_id').in('comment_id', rows.map(r => String(r.external_id)));
  const have = new Set(((seen || []) as Any[]).map(r => String(r.comment_id)));
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (have.has(String(r.external_id))) continue;
    const cm: Comment = { id: String(r.external_id), text: String(r.text || ''), handle: String(r.author_handle || '').toLowerCase().replace(/^@/, ''), fromId: r.author_id ? String(r.author_id) : null, mediaId: r.media_external_id ? String(r.media_external_id) : null, at: Date.parse(r.commented_at) };
    let res: string;
    try { res = await handle(cm, 'scan', st, list); } catch (e) { res = 'error'; console.warn('social-flows scan', String((e as Error).message || e).slice(0, 200)); }
    out[res] = (out[res] || 0) + 1;
  }
  return { ok: true, mode: st.mode, flows: list.length, checked: rows.length, results: out };
}
async function status(): Promise<Any> {
  const st = await settings();
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const { data: runs } = await svc.from('social_flow_runs').select('status, created_at').gte('created_at', since).limit(5000);
  const c: Record<string, number> = {};
  for (const r of ((runs || []) as Any[])) c[r.status] = (c[r.status] || 0) + 1;
  const { data: dm } = await svc.from('hub_settings').select('value').eq('key', 'studio_dm_sync').maybeSingle();
  const lim = (dm && dm.value && (dm.value as Any).result && (dm.value as Any).result.instagram && (dm.value as Any).result.instagram.limited) || null;
  const { data: ev } = await svc.from('meta_events').select('received_at').eq('object', 'instagram').eq('field', 'comments').order('received_at', { ascending: false }).limit(1);
  return { ok: true, mode: st.mode, test_handles: st.test, hourly_cap: st.cap, last_7_days: c, limited: !!lim, last_comment_alert: ev && ev[0] ? ev[0].received_at : null };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const me = await caller(req);
  if (!me) return json({ error: 'unauthorized' }, 401);
  let body: Any = {}; try { body = await req.json(); } catch (_) { body = {}; }
  const action = String(body.action || 'status');
  try {
    if (action === 'status') return json(await status());
    if (action === 'try') {
      const text = String(body.text || '').slice(0, 2200);
      const list = await flows(false);
      /* v1.1 (12/12/26): with no post named, Try a comment looks at every flow, the ones for a single post too */
      const hit = matchFlow(list, text, body.media_external_id ? String(body.media_external_id) : null, !body.media_external_id);
      const st = await settings();
      return json({ ok: true, match: hit ? { id: hit.flow.id, name: hit.flow.name, keyword: hit.keyword, active: hit.flow.active, dm_text: hit.flow.dm_text, public_reply: hit.flow.public_reply } : null, mode: st.mode, read_as: norm(text) });
    }
    if (action === 'scan') return json(await scan());
    if (action === 'comment') {
      if (!me.auto) return json({ error: 'the automation only' }, 403);
      const id = String(body.comment_id || ''); if (!/^\d{5,40}$/.test(id)) return json({ error: 'comment id' }, 400);
      return json(await onComment(id));
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e).slice(0, 300) }, 500);
  }
});
