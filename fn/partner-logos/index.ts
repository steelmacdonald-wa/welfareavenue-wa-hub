// Welfare Avenue: partner-logos (wave395, 16/12/26). Steel: "For partners try to grab logos and add them".
// For each organization with a website: open the site, check the page names the organization (so a wrong website never gives a
// logo), take its app icon (apple-touch-icon), else its largest icon, else Google's favicon service; store the image in the public
// content-images bucket at partners/<id>.<ext> and save wa_partners.logo_url. Runs for a staff member (their sign-in) or the trigger secret.
import { createClient } from 'jsr:@supabase/supabase-js@2';
const URL0 = Deno.env.get('SUPABASE_URL')!, ANON = Deno.env.get('SUPABASE_ANON_KEY')!, SVC = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const svc = createClient(URL0, SVC);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-wa-secret', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const GENERIC = new Set(['the', 'and', 'des', 'les', 'du', 'de', 'la', 'le', 'of', 'for', 'montreal', 'montréal', 'toronto', 'canada', 'quebec', 'québec', 'university', 'college', 'group', 'club', 'centre', 'center', 'foundation', 'fondation', 'association', 'student', 'branch', 'program', 'inc', 'grand']);
function fold(s: string) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function tokens(name: string): string[] {
  const base = name.replace(/\(([^)]*)\)/g, ' $1 ');
  return [...new Set(fold(base).split(/[^a-z0-9]+/).filter(t => t.length >= 4 && !GENERIC.has(t)))];
}
async function get(u: string, ms = 9000): Promise<Response> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(u, { redirect: 'follow', signal: c.signal, headers: { 'User-Agent': UA, 'Accept-Language': 'en-CA,en;q=0.9,fr;q=0.8' } }); } finally { clearTimeout(t); }
}
function attr(tag: string, name: string): string { const m = tag.match(new RegExp(name + '\\s*=\\s*["\']([^"\']+)["\']', 'i')); return m ? m[1] : ''; }
function icons(html: string, base: string): Array<{ url: string; score: number; kind: string }> {
  const out: Array<{ url: string; score: number; kind: string }> = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const rel = attr(tag, 'rel').toLowerCase(), href = attr(tag, 'href'); if (!href) continue;
    let url = ''; try { url = new URL(href, base).toString(); } catch (_) { continue; }
    const size = Number((attr(tag, 'sizes').match(/(\d+)/) || [])[1] || 0);
    if (rel.includes('apple-touch-icon')) out.push({ url, score: 1000 + (size || 180), kind: 'app icon' });
    else if (/(^|\s)icon(\s|$)/.test(rel)) out.push({ url, score: (/\.svg(\?|$)/i.test(url) ? 600 : size || 32), kind: 'icon' });
  }
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const p = (attr(tag, 'property') || attr(tag, 'name') || attr(tag, 'itemprop')).toLowerCase();
    if (p === 'og:logo' || p === 'logo') { try { out.push({ url: new URL(attr(tag, 'content'), base).toString(), score: 900, kind: 'logo' }); } catch (_) { /* skip */ } }
  }
  return out.sort((a, b) => b.score - a.score);
}
async function one(p: { id: number; name: string; aka: string[] | null; website: string }) {
  let res: Response; let html = '', final = p.website;
  try { res = await get(p.website); final = res.url || p.website; html = (await res.text()).slice(0, 400000); }
  catch (e) { return { id: p.id, ok: false, why: 'site did not open: ' + String((e as Error).message).slice(0, 60) }; }
  const host = new URL(final).hostname.replace(/^www\./, '');
  const hay = fold(html + ' ' + host);
  const toks = [...tokens(p.name), ...(p.aka || []).flatMap(tokens)];
  if (toks.length && !toks.some(t => hay.includes(t))) return { id: p.id, ok: false, why: 'the site does not name them (' + host + ')' };
  const cands = icons(html, final);
  cands.push({ url: 'https://www.google.com/s2/favicons?domain=' + host + '&sz=128', score: 1, kind: 'favicon' });
  for (const c of cands.slice(0, 5)) {
    try {
      const r = await get(c.url, 8000); if (!r.ok) continue;
      const type = (r.headers.get('content-type') || '').split(';')[0].trim();
      if (!/^image\//.test(type)) continue;
      const buf = new Uint8Array(await r.arrayBuffer());
      if (buf.length < (c.kind === 'favicon' ? 1200 : 300) || buf.length > 1500000) continue;
      const ext = type.includes('svg') ? 'svg' : type.includes('png') ? 'png' : type.includes('jpeg') ? 'jpg' : type.includes('webp') ? 'webp' : type.includes('icon') ? 'ico' : 'png';
      const path = 'partners/' + p.id + '.' + ext;
      const up = await svc.storage.from('content-images').upload(path, buf, { contentType: type, upsert: true, cacheControl: '86400' });
      if (up.error) return { id: p.id, ok: false, why: 'store failed: ' + up.error.message };
      const pub = svc.storage.from('content-images').getPublicUrl(path).data.publicUrl + '?v=' + Date.now().toString(36);
      await svc.from('wa_partners').update({ logo_url: pub, logo_source: host + ' (' + c.kind + ')', website: 'https://' + host }).eq('id', p.id);
      return { id: p.id, ok: true, kind: c.kind, host };
    } catch (_) { /* try the next */ }
  }
  return { id: p.id, ok: false, why: 'no usable icon on ' + host };
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const sec = req.headers.get('x-wa-secret');
    if (sec) { const { data } = await svc.rpc('get_secret', { secret_name: 'WA_TRIGGER_SECRET' }); if (!data || sec !== data) return json({ error: 'forbidden' }, 403); }
    else {
      const auth = req.headers.get('Authorization') || ''; if (!auth.startsWith('Bearer ') || auth === 'Bearer ' + ANON) return json({ error: 'sign in first' }, 401);
      const asUser = createClient(URL0, ANON, { global: { headers: { Authorization: auth } } });
      const { data: staff } = await asUser.rpc('is_wa_staff'); if (staff !== true) return json({ error: 'forbidden' }, 403);
    }
    const body = await req.json().catch(() => ({}));
    let q = svc.from('wa_partners').select('id,name,aka,website,logo_url').not('website', 'is', null).neq('website', '');
    if (Array.isArray(body.ids) && body.ids.length) q = q.in('id', body.ids.map(Number));
    const { data: list } = await q;
    const todo = ((list || []) as Array<{ id: number; name: string; aka: string[] | null; website: string; logo_url: string | null }>).filter(p => body.force || !p.logo_url).slice(0, Math.min(Number(body.max) || 30, 40));
    const out: unknown[] = [];
    for (let i = 0; i < todo.length; i += 6) out.push(...await Promise.all(todo.slice(i, i + 6).map(one)));
    return json({ ok: true, done: out.length, results: out });
  } catch (e) { return json({ error: String((e as Error).message).slice(0, 200) }, 500); }
});
