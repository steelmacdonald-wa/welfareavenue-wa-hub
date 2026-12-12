#!/usr/bin/env python3
"""Local Hub preview. Stock RPCs use a disposable localhost PostgreSQL fixture.

All other Hub APIs use the repository's offline stub. Production APIs are blocked.
"""
import argparse
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
DSN=os.environ.get('WA_STORAGE_TEST_DSN','postgresql://postgres@127.0.0.1:55474/wa_storage_preview_test')
dburl=urlsplit(DSN)
if dburl.hostname not in ('127.0.0.1','localhost') or not dburl.path.endswith('_test'):
    raise SystemExit('A disposable localhost test database is required.')
PSQL=shutil.which('psql') or '/opt/homebrew/opt/libpq/bin/psql'
CLAIMS=json.dumps(dict(sub='11111111-1111-4111-8111-111111111111',email='inventory-test@example.invalid',role='authenticated',staff=True,page=True))
POLICY="default-src 'none';script-src 'self' 'unsafe-inline' 'unsafe-eval';style-src 'self' 'unsafe-inline';font-src 'self';img-src 'self' data: blob:;media-src 'self' blob:;connect-src 'self';frame-src 'self';base-uri 'none';form-action 'none'"
quote=lambda value:"'"+str(value).replace("'","''")+"'"

def rpc(name,args=None):
    if name not in ('storage_snapshot','storage_alert_count','storage_commit'):
        return dict(data=None,error=dict(message='This preview exposes only inventory RPCs.'))
    expression='public.'+name+'('+((quote(json.dumps(args['p_input']))+'::jsonb') if name=='storage_commit' else '')+')'
    query='begin;set local role authenticated;set local request.jwt.claims='+quote(CLAIMS)+';select '+expression+';commit;'
    result=subprocess.run([PSQL,'-X',DSN,'-v','ON_ERROR_STOP=1','-Atq','-c',query],capture_output=True,text=True)
    if result.returncode:
        error=next((line[6:].strip() for line in result.stderr.splitlines() if line.startswith('ERROR:')),'The local test database is unavailable.')
        return dict(data=None,error=dict(message=error,code='40001' if 'This item changed' in error else 'P0001'))
    return dict(data=json.loads(result.stdout),error=None)

class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,data,kind='text/html',status=200):
        body=data.encode() if isinstance(data,str) else data
        self.send_response(status)
        for key,value in [('Content-Type',kind),('Content-Length',str(len(body))),('Cache-Control','no-store'),('Content-Security-Policy',POLICY)]:self.send_header(key,value)
        self.end_headers();self.wfile.write(body)
    def do_POST(self):
        origin=self.headers.get('Origin')
        if self.path!='/inventory-rpc' or (origin and origin!='http://'+self.headers.get('Host','')) or not self.headers.get('Content-Type','').startswith('application/json'):
            return self.reply('Blocked','text/plain',403)
        length=int(self.headers.get('Content-Length','0'))
        if not 0<length<20000:return self.reply('Invalid request','text/plain',400)
        try:
            body=json.loads(self.rfile.read(length));result=rpc(body['name'],body.get('args'))
            self.reply(json.dumps(result),'application/json')
        except (KeyError,ValueError,TypeError):self.reply('Invalid request','text/plain',400)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=='/stub.js':
            adapter="""
            (function(){const create=window.supabase.createClient;window.supabase.createClient=function(){const client=create.apply(this,arguments),old=client.rpc.bind(client);client.rpc=function(name,args){return ['storage_snapshot','storage_alert_count','storage_commit'].includes(name)?fetch('/inventory-rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,args})}).then(response=>response.json()):old(name,args);};return client;};})();
            """
            return self.reply((ROOT/'test/stub_supabase.js').read_text()+adapter,'application/javascript')
        if path=='/fonts.css':
            css=''.join("@font-face{font-family:'%s';font-style:normal;font-weight:%d;src:url('/fonts/%s-latin-%d-normal.woff2') format('woff2');}"%(family,weight,stem,weight) for family,stem in [('Barlow Condensed','barlow-condensed'),('Space Grotesk','space-grotesk')] for weight in [400,500,600,700])
            return self.reply(css,'text/css')
        if path.startswith('/fonts/'):
            font=ROOT/'test/fonts'/Path(path).name
            if font.is_file():return self.reply(font.read_bytes(),'font/woff2')
        if path=='/phone.html':
            return self.reply('<!doctype html><style>body{margin:12px;background:#ddd}iframe{border:0;width:390px;height:650px}</style><iframe title="Phone inventory preview" src="/index.html#volunteering/inventory"></iframe>')
        if path not in ('/','/index.html'):return self.reply('Not found','text/plain',404)
        fixture=json.loads((ROOT/'test/fixture.json').read_text())
        email='inventory-test@example.invalid'
        fixture.update(team_members=[dict(id=900001,name='Inventory Preview',email=email,department='opsmtl',role='Coordinator',active=True)],hub_roles=[dict(email=email,role='admin',profile='executive')])
        fixture['app_config']=[row for row in fixture.get('app_config',[]) if row['key']!='page_gate']+[dict(key='page_gate',value='off')]
        stock=rpc('storage_snapshot')
        if stock['error']:return self.reply(stock['error']['message'],'text/plain',503)
        fixture['volunteer_inventory']=stock['data']['volunteer_inventory']
        init='window.__WAFIX='+json.dumps(fixture)+';window.__WA_TEST_EMAIL='+json.dumps(email)+';window.__WA_TEST_NAME="Inventory Preview";window.__WA_TEST_ROLE="staff";window.__WA_RPCS={is_wa_admin:true,is_wa_staff:true};'
        init+="['wa84tour','wa112done','wa75nudge','wa262.seen'].forEach(k=>localStorage.setItem(k,'1'));localStorage.setItem('w118bSnooze',String(Date.now()+9e9));"
        html=(ROOT/'build/candidate.html').read_text().replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','/stub.js')
        html=re.sub(r'https://fonts.googleapis.com/css2[^"\'<>]*','/fonts.css',html)
        html=html.replace('<head>','<head><script>'+init.replace('</','<\\/')+'</script>',1)
        html+='<div style="position:fixed;bottom:12px;left:50%;transform:translateX(-50%);max-width:90vw;z-index:5000;background:#103F39;color:#FFFAF2;border:1px solid #DCA527;border-radius:20px;padding:7px 13px;font:11px sans-serif;pointer-events:none">LOCAL TEST DATABASE · Fictional stock · Other Hub APIs mocked</div>'
        self.reply(html)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=4175);args=parser.parse_args()
    print('Local inventory integration: http://127.0.0.1:'+str(args.port)+'/index.html#volunteering/inventory',flush=True)
    ThreadingHTTPServer(('127.0.0.1',args.port),Preview).serve_forever()
