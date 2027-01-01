import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateHandlers,privateConfiguration} from '../vercel-private.mjs';
import statusHandler from '../api/status.js';
import voiceHandler from '../api/voice.js';
import unlockHandler from '../api/unlock.js';
const origin='https://vicepilot-private.example';
const access='test-access-only-'.replace(/-/g,'_')+'a'.repeat(36);
const key='test-model-key-'.replace(/-/g,'_')+'b'.repeat(30);
const env={VERCEL:'1',VERCEL_ENV:'production',VP_VERCEL_PROTECTED:'true',VP_GEMINI_FREE_ONLY:'true',VP_PUBLIC_ORIGIN:origin,VP_ACCESS_TOKEN:access,GEMINI_API_KEY:key};
const voiceBody={question:'A fictional game landmark',consent:true,candidates:[{id:'a',name:'Example A',area:'Game area',type:'landmark',tags:[]}],layers:[{id:'layer',name:'Landmarks'}]};
const get=(path,cookie='',hostname=origin)=>new Request(hostname+path,{headers:{cookie}});
const post=(path,body,cookie='',originHeader=origin,ctype='application/json',hostname=origin)=>new Request(hostname+path,{method:'POST',headers:{Origin:originHeader,'Content-Type':ctype,cookie},body:typeof body==='string'?body:JSON.stringify(body)});
const unlock=(handlers,token=access,originHeader=origin)=>handlers.unlock(post('/api/unlock',new URLSearchParams({token}).toString(),'',originHeader,'application/x-www-form-urlencoded'));
test('Vercel exported web handlers fail closed without environment',async()=>{
 assert.equal((await statusHandler.fetch(get('/api/status'))).status,200);
 assert.equal((await (await statusHandler.fetch(get('/api/status'))).json()).gemini,false);
 assert.equal((await voiceHandler.fetch(post('/api/voice',voiceBody))).status,503);
 assert.equal((await unlockHandler.fetch(get('/api/unlock'))).status,503);
});
test('rejects absent protection, preview, nonfree, invalid origin and same secret',()=>{
 for(const change of [{VP_VERCEL_PROTECTED:'false'},{VERCEL_ENV:'preview'},{VERCEL:'0'},{VP_GEMINI_FREE_ONLY:'false'},{VP_PUBLIC_ORIGIN:'http://insecure'},{VP_PUBLIC_ORIGIN:origin+'/'},{VP_ACCESS_TOKEN:key},{VP_ACCESS_TOKEN:'weak'}])assert.equal(privateConfiguration({...env,...change}),null);
 assert.ok(privateConfiguration(env));
});
test('unlock form omits secrets, session is expiring HttpOnly Secure host-only SameSite cookie',async()=>{
 const h=createPrivateHandlers(env);
 const first=await h.status(get('/api/status'));assert.deepEqual(await first.json(),{configured:false,vision:false,gemini:false,unlock:true});
 const form=await h.unlock(get('/api/unlock'));const page=await form.text();assert.equal(form.status,200);assert.ok(page.includes('Unlock AI'));assert.ok(!page.includes(key)&&!page.includes(access));assert.equal(form.headers.get('cache-control'),'no-store, private');
 const result=await unlock(h);assert.equal(result.status,303);assert.equal(result.headers.get('location'),'/');const set=result.headers.get('set-cookie');
 assert.ok(set.startsWith('__Host-vp-access='));assert.ok(set.includes('HttpOnly')&&set.includes('Secure')&&set.includes('SameSite=Strict')&&set.includes('Max-Age=604800')&&set.includes('Path=/'));assert.ok(!set.includes('Domain=')&&!set.includes(access)&&!set.includes(key));
 const cookie=set.split(';')[0];assert.deepEqual(await (await h.status(get('/api/status',cookie))).json(),{configured:false,vision:false,gemini:true,unlock:false});
 assert.equal((await unlock(h,'wrong')).status,403);assert.equal((await unlock(h,access,'https://evil.example')).status,403);
 assert.equal((await h.status(get('/api/status',cookie+'garbage')).json()).gemini,false);
 assert.equal((await h.status(get('/api/status',cookie, 'https://other.example')).json()).gemini,false);
});
test('expiry, rotation and logout invalidate sessions',async()=>{
 let time=Date.now();const h=createPrivateHandlers(env,fetch,()=>time);
 const cookie=(await unlock(h)).headers.get('set-cookie').split(';')[0];const lock=await h.unlock(post('/api/unlock','logout=1',cookie,origin,'application/x-www-form-urlencoded'));assert.equal(lock.status,303);assert.match(lock.headers.get('set-cookie'),/Max-Age=0/);
 const other=createPrivateHandlers({...env,VP_ACCESS_TOKEN:'new_random_token_'+ 'c'.repeat(40)},fetch,()=>time);assert.equal((await other.status(get('/api/status',cookie)).json()).gemini,false);
 time+=7*86400000;assert.equal((await h.status(get('/api/status',cookie)).json()).gemini,false);
});
test('voice route validates independent auth, origin, consent, body and provider IDs; no billed tools or leaked secrets',async()=>{
 let calls=0;const mock=async(url,init)=>{
  calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent');
  assert.equal(init.headers['x-goog-api-key'],key);assert.ok(!init.body.includes(key)&&!init.body.includes(access));const payload=JSON.parse(init.body);assert.equal(payload.generationConfig.maxOutputTokens,1024);assert.equal(payload.tools,undefined);
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({action:'focus',id:calls===1?'a':'not-known'})}]}}]})};
 };
 const h=createPrivateHandlers(env,mock,()=>Date.now());const cookie=(await unlock(h)).headers.get('set-cookie').split(';')[0];
 assert.equal((await h.voice(post('/api/voice',voiceBody))).status,403);
 assert.equal((await h.voice(post('/api/voice',voiceBody,cookie,'https://evil.example'))).status,403);
 assert.equal((await h.voice(post('/api/voice',{...voiceBody,consent:false},cookie))).status,400);
 assert.equal((await h.voice(post('/api/voice','x'.repeat(100001),cookie))).status,400);
 assert.equal((await h.voice(post('/api/voice',voiceBody,cookie,origin,'text/plain'))).status,415);assert.equal(calls,0);
 const valid=await h.voice(post('/api/voice',voiceBody,cookie));assert.deepEqual(await valid.json(),{action:'focus',id:'a',model:'gemini-4-hydrogen',fallback:false});
 assert.deepEqual(await (await h.voice(post('/api/voice',voiceBody,cookie))).json(),{action:'unknown',id:'',model:'gemini-4-hydrogen',fallback:false});
 await h.voice(post('/api/voice',voiceBody,cookie));await h.voice(post('/api/voice',voiceBody,cookie));assert.equal((await h.voice(post('/api/voice',voiceBody,cookie))).status,429);assert.equal(calls,4);
});
