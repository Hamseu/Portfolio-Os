// Run against the isolated fixture (never a production account).
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
const base='http://127.0.0.1:18044/api/index.php?action=';
const login=(name,password)=>fetch(base+'login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password})});
const call=(action,token,method='GET')=>fetch(base+action,{method,headers:token?{Authorization:'Bearer '+token}:{}});
async function status(response,code){
  assert.equal(response.status,code);
  assert.equal(response.headers.get('cache-control'),'no-store');
}
for(const action of ['content&lang=en','media&id=projects']){
  await status(await call(action),401);
  await status(await call(action,'0'.repeat(64)),401);
}
await status(await login('',''),400);
await status(await login("fixture' OR 'x'='x",'wrong'),401);
async function signIn(){
  const response=await login('fixture','fixture-only');
  await status(response,200);
  return (await response.json()).token;
}
const token=await signIn();
for(const lang of ['en','ru','kz']){
  const result=await call('content&page=home&lang='+lang,token);
  await status(result,200);
  assert.equal((await result.json()).title,'Fixture home '+lang);
}
await status(await call('media&id=projects',token),200);
await status(await call('media&id=unknown',token),404);
await status(await call('logout',token,'POST'),200);
await status(await call('media&id=projects',token),401);
const expires=await signIn();
await delay(3300);
await status(await call('content&lang=en',expires),401);
for(let i=0;i<10;i++) await status(await login('fixture','wrong'),401);
await status(await login('fixture','fixture-only'),429);
console.log('PASS: direct PHP/MySQL HTTP checks (T01, T03, T06, T07, localized fixtures)');
