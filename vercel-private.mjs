import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createProtectedGeminiResolver, validateVoiceRequest } from './gemini.mjs';

const SESSION=7*24*60*60; // seconds; rotating access token invalidates every session immediately on redeploy
const COOKIE='__Host-vp-access';
const headers={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'geolocation=(),camera=(),microphone=(self)','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const fail=message=>json({error:message},403);
function safeEqual(a,b){
 if(typeof a!=='string'||typeof b!=='string')return false;
 const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);
}
function validOrigin(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash&&u.origin===value?u.origin:null;}catch{return null;}
}
export function privateConfiguration(env){
 const origin=validOrigin(env.VP_PUBLIC_ORIGIN);
 const access=typeof env.VP_ACCESS_TOKEN==='string'&&/^[A-Za-z0-9_+./!$%-]{32,256}$/.test(env.VP_ACCESS_TOKEN)?env.VP_ACCESS_TOKEN:null;
 // Platform protection is operator-verified before setting the flag. The independent auth
 // cookie below is still mandatory. Do not treat arbitrary forwarded/identity headers as proof.
 if(env.VERCEL!=='1'||env.VERCEL_ENV!=='production'||env.VP_VERCEL_PROTECTED!=='true'||env.VP_GEMINI_FREE_ONLY!=='true'||!origin||!access||typeof env.GEMINI_API_KEY!=='string'||env.GEMINI_API_KEY.length<21)return null;
 if(access===env.GEMINI_API_KEY)return null; // separate passphrase; never enter provider key into the unlock form
 return {origin,access};
}
function sessionSignature(cfg,contents){return createHmac('sha256',cfg.access).update('vicepilot-session-v1:'+cfg.origin+':'+contents).digest('base64url');}
function sessionValue(cfg,now){const data=Math.floor(now()/1000+SESSION)+'.'+randomBytes(18).toString('base64url');return data+'.'+sessionSignature(cfg,data);}
function cookieValue(request){const values=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));return values.length===1?values[0].slice(COOKIE.length+1):null;}
function sessionValid(request,cfg,now){
 const token=cookieValue(request);
 if(!token||token.length>180)return false;
 const fields=token.split('.');if(fields.length!==3)return false;
 const [expiry,nonce,signature]=fields,seconds=Math.floor(now()/1000);
 if(!/^\d{10}$/.test(expiry)||!/^[-_A-Za-z0-9]{24}$/.test(nonce)||Number(expiry)<=seconds||Number(expiry)>seconds+SESSION||!safeEqual(signature,sessionSignature(cfg,expiry+'.'+nonce)))return false;
 return true;
}
const cookie=(value,maxAge)=>COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+maxAge;
function requestAtOrigin(request,cfg){try{return new URL(request.url).origin===cfg.origin;}catch{return false;}}
function sameOriginPost(request,cfg){return requestAtOrigin(request,cfg)&&request.headers.get('origin')===cfg.origin;}
async function boundedBody(request,limit){
 const size=request.headers.get('content-length');if(size!==null&&(!/^\d+$/.test(size)||Number(size)>limit))throw Error('Too large');
 if(!request.body)return '';
 const reader=request.body.getReader();const chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('Too large');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return Buffer.concat(chunks).toString('utf8');
}
const page=(body)=>'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VicePilot private AI</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#191326;color:#f8eaf1;font:17px system-ui}main{width:min(390px,calc(100% - 48px));padding:24px;background:#2f253c;border:1px solid #725168;border-radius:14px}h1{margin:0 0 16px;font-size:25px}p{line-height:1.5}label{display:block;font-size:15px;margin-bottom:7px}input,button{box-sizing:border-box;width:100%;font:16px system-ui;padding:12px;border:1px solid #886778;border-radius:8px;background:#21192d;color:#fff}button{margin-top:12px;background:#ffacb9;color:#20182c;font-weight:700;border:0}a{color:#ffb6c5}</style></head><body><main><h1>VicePilot private AI</h1>'+body+'</main></body></html>';
const html=(body,status=200,more={})=>new Response(page(body),{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8',...more}});
const unlockForm='<p>Unlock Gemini for this device. Enter your separate VicePilot access token, not the Gemini API key.</p><form method="POST" action="/api/unlock"><label for="token">Access token</label><input id="token" type="password" name="token" required minlength="32" maxlength="256" autocomplete="current-password"><button type="submit">Unlock AI</button></form><p><a href="/">Continue without AI</a></p>';
const unlockedForm='<p>AI is unlocked on this device for up to seven days.</p><p><a href="/">Open the map</a></p><form method="POST" action="/api/unlock"><button type="submit" name="logout" value="1">Lock AI</button></form>';
const redirect=(setCookie)=>new Response(null,{status:303,headers:{...headers,Location:'/', 'Set-Cookie':setCookie}});
export function createPrivateHandlers(env=process.env,providerFetch=fetch,now=Date.now){
 const cfg=privateConfiguration(env);
 const resolver=createProtectedGeminiResolver(env,!!cfg,providerFetch,now);
 const tries=[]; // best-effort per warm instance; high-entropy secret & platform access gate also required
 return {
   status(request){
      if(request.method!=='GET')return json({error:'Method not allowed'},405);
      const authorized=!!cfg&&requestAtOrigin(request,cfg)&&sessionValid(request,cfg,now);
      return json({configured:false,vision:false,gemini:authorized&&resolver.configured,unlock:!!cfg&&requestAtOrigin(request,cfg)&&!authorized});
   },
   async unlock(request){
      if(!cfg||!resolver.configured||!requestAtOrigin(request,cfg))return html('<p>Private AI is disabled. Continue using the map offline.</p><p><a href="/">Open map</a></p>',503);
      if(request.method==='GET')return html(sessionValid(request,cfg,now)?unlockedForm:unlockForm);
      if(request.method!=='POST')return json({error:'Method not allowed'},405);
      if(!sameOriginPost(request,cfg)||!(/^application\/x-www-form-urlencoded(?:;|$)/i).test(request.headers.get('content-type')||''))return fail('Same-origin form required');
      let values;try{values=new URLSearchParams(await boundedBody(request,2048));}catch{return html('<p>Invalid input.</p>'+unlockForm,400);}
      if(values.get('logout')==='1'&&sessionValid(request,cfg,now))return redirect(cookie('',0));
      const t=now();while(tries.length&&t-tries[0]>=60000)tries.shift();
      if(tries.length>=5)return html('<p>Too many attempts. Try again in a minute.</p>'+unlockForm,429);
      tries.push(t);
      if(values.getAll('token').length!==1||!safeEqual(values.get('token'),cfg.access))return html('<p>Access token not recognised.</p>'+unlockForm,403);
      return redirect(cookie(sessionValue(cfg,now),SESSION));
   },
   async voice(request){
      if(request.method!=='POST')return json({error:'Method not allowed'},405);
      if(!cfg||!resolver.configured)return json({error:'Private AI is disabled'},503);
      if(!sameOriginPost(request,cfg)||!sessionValid(request,cfg,now))return fail('Private AI unlock required');
      if(!(/^application\/json(?:;|$)/i).test(request.headers.get('content-type')||''))return json({error:'JSON request required'},415);
      let input;try{input=validateVoiceRequest(JSON.parse(await boundedBody(request,100000)));}catch{return json({error:'Invalid request or missing explicit consent'},400);}
      const result=await resolver.resolve(input);return json(result.body,result.status);
   }
 };
}
const runtime=createPrivateHandlers();
export default runtime;
