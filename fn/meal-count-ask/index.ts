// Welfare Avenue: meal-count-ask (wave388, 14/12/26)
// Steel (14/12/26): "if meals were forgotten to be counted please send operations and program development a message on slack ask
// for an amount in which someone could reply with the number and it gets added to the event and the source of truth number".
//
// Once a day (cron wa-meal-count-ask, 10:23 Toronto) this looks for servings after the meals base date that ended at least a day
// ago with nothing counted (public.wa388_due) and posts one ask for each, in the city's operations channel and in
// #program-development. The answer comes back through slack-command (the "Add the count" button opens a box for the number, or
// a reply in the thread that tags @WA HUB with the number) and is written by public.wa388_record: that many meals on the event,
// so the event, Program Builder, the board numbers and the one meals figure (www_impact_figures) all include it.
//
// Called by the database (call_edge) with x-wa-secret = WA_TRIGGER_SECRET. Body: { action: 'run' } posts, { action: 'preview' }
// only lists what it would post. verify_jwt=false; the secret is the gate.
import { createClient } from 'jsr:@supabase/supabase-js@2';
const svc = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
const SLACK_API = 'https://slack.com/api';
const PROGDEV = 'program-development';
const OPS = { Montreal: 'operations-mtl', Toronto: 'operations-toronto' };

async function secret(name: string) {
  try { const { data } = await svc.rpc('get_secret', { secret_name: name }); return data ? String(data) : ''; } catch (_) { return ''; }
}
let TOKEN = '';
async function slack(method: string, payload: Record<string, unknown>, get = false) {
  if (!TOKEN) TOKEN = (await secret('SLACK_BOT_TOKEN')).trim();
  if (!TOKEN) return { ok: false, error: 'no_bot_token' };
  try {
    let res;
    if (get) {
      const qs = new URLSearchParams();
      Object.keys(payload).forEach((k) => { const v = payload[k]; if (v !== undefined && v !== null) qs.set(k, String(v)); });
      res = await fetch(SLACK_API + '/' + method + '?' + qs.toString(), { headers: { Authorization: 'Bearer ' + TOKEN } });
    } else {
      res = await fetch(SLACK_API + '/' + method, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) });
    }
    return await res.json();
  } catch (e) { return { ok: false, error: String(e).slice(0, 120) }; }
}
async function channelIds(names: string[]) {
  const want = new Set(names), out: Record<string, string> = {};
  let cursor = '';
  for (let i = 0; i < 10 && want.size; i++) {
    const r = await slack('conversations.list', { types: 'public_channel,private_channel', exclude_archived: true, limit: 1000, cursor: cursor || undefined }, true);
    if (!r || !r.ok) break;
    for (const c of r.channels || []) if (want.has(c.name)) { out[c.name] = c.id; want.delete(c.name); }
    cursor = (r.response_metadata && r.response_metadata.next_cursor) || '';
    if (!cursor) break;
  }
  return out;
}
function dayText(d: string) {
  const dt = new Date(d + 'T12:00:00Z');
  return dt.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
function blocks(ev: Record<string, unknown>, botId: string) {
  const what = ev.kind === 'meal' ? 'free meal event' : 'serving';
  const name = ev.title ? ' (' + String(ev.title).replace(/[<>&]/g, '') + ')' : '';
  return [
    { type: 'section', text: { type: 'mrkdwn', text: ':knife_fork_plate: *How many meals did we serve on ' + dayText(String(ev.event_date)) + '?*\nNo meals were counted at the ' + ev.city + ' ' + what + name + ', so they are not in our meals total yet. If you know the number, add it here: it goes straight onto the event and into our total.' } },
    { type: 'actions', elements: [{ type: 'button', action_id: 'w388_count', style: 'primary', text: { type: 'plain_text', text: 'Add the count' }, value: String(ev.event_id) }] },
    { type: 'context', elements: [{ type: 'mrkdwn', text: 'Or reply in this thread with ' + (botId ? '<@' + botId + '>' : '@WA HUB') + ' and the number, like "85". No meals served that day? Put 0. ' + ev.code } ] }
  ];
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const want = (await secret('WA_TRIGGER_SECRET')).trim();
  if (!want || req.headers.get('x-wa-secret') !== want) return new Response('forbidden', { status: 403 });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_) { body = {}; }
  const action = String(body.action || 'run');
  const { data: due, error } = await svc.rpc('wa388_due');
  if (error) return Response.json({ ok: false, error: error.message });
  const list = (due || []) as Record<string, unknown>[];
  if (action === 'preview' || !list.length) return Response.json({ ok: true, action, due: list });
  const me = await slack('auth.test', {});
  const botId = me && me.ok ? String(me.user_id || '') : '';
  const ids = await channelIds([PROGDEV, OPS.Montreal, OPS.Toronto]);
  const done: unknown[] = [];
  for (const ev of list) {
    const names = [OPS[String(ev.city) as 'Montreal' | 'Toronto'] || OPS.Montreal, PROGDEV];
    const posts: { channel: string; ts: string; name: string }[] = [];
    const fails: string[] = [];
    for (const n of names) {
      const ch = ids[n];
      if (!ch) { fails.push(n + ': not found'); continue; }
      const payload = { channel: ch, text: 'How many meals did we serve on ' + dayText(String(ev.event_date)) + '? Add the count so it goes onto the event and into our total.', blocks: blocks(ev, botId), unfurl_links: false };
      let r = await slack('chat.postMessage', payload);
      if (r && !r.ok && r.error === 'not_in_channel') { await slack('conversations.join', { channel: ch }); r = await slack('chat.postMessage', payload); }
      if (r && r.ok) posts.push({ channel: ch, ts: String(r.ts), name: n }); else fails.push(n + ': ' + (r && r.error));
    }
    if (posts.length) await svc.from('pb_count_asks').insert({ event_id: ev.event_id, posts });
    done.push({ event: ev.code, posts: posts.map((p) => p.name), fails });
  }
  return Response.json({ ok: true, done });
});
