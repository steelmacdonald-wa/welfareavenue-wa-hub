import json
s=open('c443.html').read(); A=open('ahead.js').read().rstrip('\n')
E=[('  const FUNCTIONS_BASE = SUPABASE_URL + "/functions/v1";\n</script>','  const FUNCTIONS_BASE = SUPABASE_URL + "/functions/v1";\n</script>\n'+A),
('{ auth: { flowType: "pkce" } });\n    cloudOn = true;','{ auth: { flowType: "pkce" }, global: { fetch: WA_AHEAD.fetch } });\n    cloudOn = true;'),
("    try { document.documentElement.classList.add('wa-ready'); } catch (e) { /* no */ }\n    try { setTimeout(function () { var v = document.getElementById('wa110veil')","    try { document.documentElement.classList.add('wa-ready'); } catch (e) { /* no */ }\n    try { WA_AHEAD.stop(); } catch (e) { /* no */ }\n    try { setTimeout(function () { var v = document.getElementById('wa110veil')")]
for a,b in E:
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
json.dump(E,open('edits444.json','w')); open('c444.html','w').write(s)
