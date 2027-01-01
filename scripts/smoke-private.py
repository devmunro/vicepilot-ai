"""Private HTTPS web-handler smoke test using fake secrets and mocked Gemini (no real API calls)."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import tempfile, socket, subprocess, os, time, urllib.request, ssl
ROOT=Path(__file__).resolve().parents[1]
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
origin=f'https://localhost:{port}'
with tempfile.TemporaryDirectory() as tmp:
 tmp=Path(tmp)
 subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',str(tmp/'key.pem'),'-out',str(tmp/'cert.pem')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 server_source="""
import https from 'node:https';import fs from 'node:fs';import path from 'node:path';import {Readable} from 'node:stream';
import {createPrivateHandlers} from './vercel-private.mjs';
const root=path.resolve('public'),origin=process.env.VP_PUBLIC_ORIGIN;
const runtime=createPrivateHandlers(process.env,async(_url,options)=>{const request=JSON.parse(options.body);const input=JSON.parse(request.contents[0].parts[0].text);if(input.question.includes('Norfirst')&&_url.includes('gemini-4-hydrogen'))return {ok:false,status:429,headers:new Headers({'retry-after':'60'})};const invalid=input.question.includes('Invalidstation');const none=input.question.includes('Nonexistentstation');const action=invalid?{action:'mark',id:input.candidates[0].id}:none?{action:'unknown',id:''}:{action:'focus',id:input.candidates[0].id};return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(action)}]}}]})};});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml'};
https.createServer({key:fs.readFileSync(process.env.TEST_KEY),cert:fs.readFileSync(process.env.TEST_CERT)},async(req,res)=>{
 const u=new URL(req.url,origin);
 try{
  const fn={'/api/unlock':'unlock','/api/status':'status','/api/voice':'voice'}[u.pathname];
  if(fn){const params={method:req.method,headers:req.headers};if(req.method==='POST'){params.body=Readable.toWeb(req);params.duplex='half';}const response=await runtime[fn](new Request(u,params));res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;}
  const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root+'/'))throw Error();
  const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(Number(process.env.TEST_PORT),'127.0.0.1');
"""
 token='synthetic_mobile_test_'+ 'x'*32
 env={**os.environ,'TEST_PORT':str(port),'TEST_KEY':str(tmp/'key.pem'),'TEST_CERT':str(tmp/'cert.pem'),'VERCEL':'1','VERCEL_ENV':'production','VP_GEMINI_FREE_ONLY':'true','VP_VERCEL_PROTECTED':'true','VP_PUBLIC_ORIGIN':origin,'VP_ACCESS_TOKEN':token,'GEMINI_API_KEY':'synthetic_provider_key_'+ 'y'*30}
 with subprocess.Popen(['node','--input-type=module','-e',server_source],cwd=ROOT,env=env,stdout=subprocess.DEVNULL) as server:
  try:
   for _ in range(50):
    try:urllib.request.urlopen(origin+'/api/status',context=ssl._create_unverified_context(),timeout=.5);break
    except Exception:time.sleep(.15)
   with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,ignore_https_errors=True)
    page=ctx.new_page();page.add_init_script('window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined');page.goto(origin+'/')
    page.wait_for_url(origin+'/api/unlock')
    expect(page.get_by_role('heading',name='VicePilot private AI')).to_be_visible()
    page.get_by_label('Access token').fill(token)
    page.get_by_role('button',name='Unlock AI').click()
    expect(page.locator('#mobile-voice-open')).to_be_visible()
    expect(page.locator('#place-count')).to_have_text('13,572',timeout=30000)
    status=page.evaluate("async()=>await (await fetch('/api/status')).json()");assert status['gemini'] is True,status
    session=[c for c in ctx.cookies() if c['name']=='__Host-vp-access'][0]
    assert session['secure'] and session['httpOnly'] and session['sameSite']=='Strict'
    assert page.evaluate("()=>document.cookie.includes('__Host-vp-access')")==False
    page.on('dialog',lambda dialog:dialog.accept())
    calls=[]
    page.on('request',lambda req: calls.append(req) if req.url.endswith('/api/voice') and req.method=='POST' else None)
    page.locator('#mobile-voice-open').click()
    page.locator('#voice-query').fill('Okay Um okay find the most Self petrol station for me')
    page.locator('#voice-form button[type=submit]').click()
    expect(page.locator('.location-card h3')).to_have_text('Xero Gas - Southwind')
    assert not calls, 'Deterministic command should not use provider quota'
    page.locator('#voice-query').fill('show the Norfirst gas station')
    with page.expect_response(lambda r:r.url.endswith('/api/voice') and r.request.method=='POST') as event:
      page.locator('#voice-form button[type=submit]').click()
    assert event.value.ok,event.value.status
    expect(page.locator('#voice-status')).to_contain_text('AI selected a community location')
    expect(page.locator('#voice-status')).to_contain_text('gemini-3.8-flash (fallback)')
    expect(page.locator('.location-card')).to_be_visible()
    assert len(calls)==1
    payload=calls[0].post_data_json
    assert len(payload['candidates'])<=12 and all('x' in rec and 'y' in rec for rec in payload['candidates'])
    expect(page.locator('#layer-total')).to_have_text('1')
    selected=page.locator('.location-card h3').inner_text()
    for name in ['Invalidstation','Nonexistentstation']:
      page.locator('#voice-query').fill('show '+name+' gas station')
      with page.expect_response(lambda r:r.url.endswith('/api/voice') and r.request.method=='POST') as event:
        page.locator('#voice-form button[type=submit]').click()
      assert event.value.ok
      expect(page.locator('#voice-status')).to_contain_text('No confident match')
      expect(page.locator('.location-card h3')).to_have_text(selected)
      expect(page.locator('#visited-count')).to_have_text('0')
    assert len(calls)==3
    page.reload();expect(page.locator('#place-count')).to_have_text('13,572')
    assert page.evaluate("async()=> (await (await fetch('/api/status')).json()).gemini")
    page.goto(origin+'/api/unlock');page.get_by_role('button',name='Lock AI').click()
    expect(page.get_by_role('button',name='Unlock AI')).to_be_visible()
    page.goto(origin+'/');page.wait_for_url(origin+'/api/unlock')
    assert not ctx.request.get(origin+'/api/status').json()['gemini']
    b.close()
    print('Private HTTPS first-visit gate, mobile unlock, session persistence/reload, mocked /api/voice and logout/relock passed.')
  finally:server.terminate()
