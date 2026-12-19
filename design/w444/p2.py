import json,hashlib
s=open('/home/claude/live3.html').read()
E=[
('function L(e){return("cabm"===e.source||"fcabq"===e.source)&&!/Asked to sign up/.test(e.status_note||"")}','function L(e){return("cabm"===e.source||"fcabq"===e.source)&&!/Asked to sign up/.test(e.status_note||"")&&!C(e).known}'),
('if(u.kind=e,u.pre=null,u.err="",c[e].form)return u.list=u.list.filter(function(e){return"website"!==e.source&&e.email}),void te();','if(u.kind=e,u.pre=null,u.err="",c[e].form){var s={};return u.list=u.list.filter(function(e){var t=e.person_id||"a"+e.id;return"website"!==e.source&&e.email&&!s[t]&&(s[t]=1)}),void te()}'),
('r=n.filter(L).length,o=n.filter(function(e){return!L(e)}).length','r=new Set(n.filter(L).map(function(e){return e.person_id||"a"+e.id})).size,o=n.filter(function(e){return!L(e)}).length'),
('function X(e){return"fr"===e.language?"fr":"en"}','function X(e){return"fr"===e.language||!e.language&&"fcabq"===e.source?"fr":"en"}'),
('t.factsAt=0,J(!0),U()}','t.factsAt=0,J(!0),U();try{window.w209.load(!0).then(U)}catch(e){}}'),
]
for a,b in E:
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
open('/home/claude/w444/cand.html','w').write(s); print(hashlib.md5(s.encode()).hexdigest())
c=open('/home/claude/w444/c.js').read()
F=[(".test(a.status_note || ''); }",".test(a.status_note || '') && !fact(a).known; }"),
("R.list = R.list.filter(function (a) { return a.source !== 'website' && a.email; }); dry(); return;","var one = {}; R.list = R.list.filter(function (a) { var k = a.person_id || 'a' + a.id; return a.source !== 'website' && a.email && !one[k] && (one[k] = 1); }); dry(); return;"),
("f = nw.filter(needsForm).length","f = new Set(nw.filter(needsForm).map(function (a) { return a.person_id || 'a' + a.id; })).size"),
("function lg(a) { return a.language === 'fr' ? 'fr' : 'en'; }","function lg(a) { return a.language === 'fr' || (!a.language && a.source === 'fcabq') ? 'fr' : 'en'; }"),
("S.factsAt = 0; load(true); repaint(); }","S.factsAt = 0; load(true); repaint(); try { window.w209.load(true).then(repaint); } catch (e) { /* fine */ } }")]
for a,b in F:
    assert c.count(a)==1,(c.count(a),a); c=c.replace(a,b)
open('/home/claude/w444/c.js','w').write(c)
