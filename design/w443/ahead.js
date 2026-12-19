<script>
  /* wave443: read-ahead for the start. The start asks for its data one request after another; this remembers what the last
     start on this browser asked for, and asks for all of it at once as soon as the person is signed in. Reads only, with the
     person's own sign-in, each answer used once, and only while the loading screen is up; after that every read is fresh. */
  const WA_AHEAD = (function () {
    const REST = "/rest/v1/", MAX = 90, LANES = 10;
    let on = true, auth = null, sub = "", seen = [], queue = [], got = new Map(), busy = 0, used = 0, asked = 0;
    const ready = () => document.documentElement.classList.contains("wa-ready");
    const store = () => "wa443.start." + sub;
    function keyOf(url, h) { return url + " " + (h.get("accept") || "") + " " + (h.get("prefer") || "") + " " + (h.get("accept-profile") || ""); }
    function subOf(a) { try { const p = JSON.parse(atob(a.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return p.role === "authenticated" ? p.sub : ""; } catch (e) { return ""; } }
    function stop() {
      if (!on) return;
      on = false; queue = []; got.clear();
      try { if (sub && seen.length) localStorage.setItem(store(), JSON.stringify(seen.slice(0, MAX))); } catch (e) { /* private browsing: no read-ahead next time */ }
    }
    function pump(h) {
      while (on && busy < LANES && queue.length) {
        const q = queue.shift(), hd = new Headers(h);
        hd.delete("accept"); hd.delete("prefer"); hd.delete("accept-profile");
        if (q.a) hd.set("accept", q.a); if (q.p) hd.set("prefer", q.p); if (q.s) hd.set("accept-profile", q.s);
        busy++; asked++;
        const pr = window.fetch(q.u, { method: "GET", headers: hd }).then(r => { if (!r.ok) throw new Error("read-ahead " + r.status); return r; });
        got.set(keyOf(q.u, hd), pr);
        pr.catch(() => {}).then(() => { busy--; pump(h); });
      }
    }
    function begin(h) {
      auth = h.get("authorization") || ""; sub = subOf(auth);
      if (!sub) { auth = null; return; }
      try { queue = (JSON.parse(localStorage.getItem(store()) || "[]") || []).filter(q => q && typeof q.u === "string" && q.u.indexOf(SUPABASE_URL + REST) === 0); } catch (e) { queue = []; }
      pump(h);
    }
    async function go(input, init) {
      const url = typeof input === "string" ? input : (input && input.url) || "", method = ((init && init.method) || "GET").toUpperCase();
      if (on && ready()) stop();
      if (!on || url.indexOf(SUPABASE_URL + REST) !== 0) return window.fetch(input, init);
      const table = url.slice((SUPABASE_URL + REST).length).split(/[?/]/)[0];
      if (method !== "GET") {
        /* a write during the start: what was read ahead from that table is dropped */
        if (method !== "HEAD" && table !== "rpc") { Array.from(got.keys()).forEach(k => { if (k.indexOf(SUPABASE_URL + REST + table + "?") === 0) got.delete(k); }); queue = queue.filter(q => q.u.indexOf(SUPABASE_URL + REST + table + "?") !== 0); }
        return window.fetch(input, init);
      }
      const h = new Headers((init && init.headers) || {}), k = keyOf(url, h);
      if (!/\d\.\d{3}Z/.test(decodeURIComponent(url)) && seen.length < MAX) seen.push({ u: url, a: h.get("accept"), p: h.get("prefer"), s: h.get("accept-profile") });
      if (auth === null) begin(h);
      if (auth && h.get("authorization") === auth) {
        const i = queue.findIndex(q => q.u === url); if (i >= 0) queue.splice(i, 1);
        const p = got.get(k);
        if (p) { got.delete(k); try { const r = await p; used++; return r; } catch (e) { /* ask again below */ } }
      }
      return window.fetch(input, init);
    }
    setTimeout(stop, 30000);
    return { fetch: go, stop: stop, state: () => ({ on: on, asked: asked, used: used, seen: seen.length }) };
  })();
</script>
