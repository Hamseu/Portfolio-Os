// Edge/Chromium CDP smoke test. Both ports are isolated loopback fixtures (see README).
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const origin='http://127.0.0.1:18045';
const debug='http://127.0.0.1:19242';
async function tab(){
  const info=await (await fetch(debug+'/json/new?about:blank',{method:'PUT'})).json();
  const ws=new WebSocket(info.webSocketDebuggerUrl);
  await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
  let seq=0;
  const pending=new Map(), urls=new Set();
  ws.onmessage=({data})=>{
    const msg=JSON.parse(data);
    if(msg.method==='Network.requestWillBeSent')urls.add(msg.params.request.url);
    pending.get(msg.id)?.(msg);
  };
  async function send(method,params={}){
    const id=++seq;
    const result=new Promise(resolve=>pending.set(id,resolve));
    ws.send(JSON.stringify({id,method,params}));
    const reply=await result;pending.delete(id);
    assert.ok(!reply.error,JSON.stringify(reply.error));
    return reply.result;
  }
  async function evaluate(expression){
    const result=await send('Runtime.evaluate',{expression,returnByValue:true});
    assert.ok(!result.exceptionDetails,result.exceptionDetails?.exception?.description);
    return result.result.value;
  }
  async function until(expr){
    for(let i=0;i<100;i++){if(await evaluate(expr))return;await delay(40);}
    throw new Error('Timed out: '+expr);
  }
  await send('Network.enable');
  return {send,evaluate,until,urls,close:async()=>{ws.close();await fetch(debug+'/json/close/'+info.id);}};
}
const browser=await tab();
const {send,evaluate,until}=browser;
const layout='document.documentElement.scrollWidth <= innerWidth';
const timings=[];
try {
  await send('Page.navigate',{url:origin+'/projects'});
  await until("location.pathname==='/' && !!document.querySelector('#username')");
  for(const width of [360,768,1024,1440]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    for(const lang of ['EN','RU','KZ']){
      await evaluate("Array.from(document.querySelectorAll('.languages button')).find(b=>b.textContent.trim()==="+JSON.stringify(lang)+").click()");
      await until("document.documentElement.lang==="+JSON.stringify(lang==='KZ'?'kk':lang.toLowerCase()));
      assert.ok(await evaluate(layout),'Public overflow');
    }
  }
  const authenticate=async()=>{
    await evaluate("document.querySelector('#username').value='fixture';document.querySelector('#password').value='fixture-only';document.querySelector('form').requestSubmit()");
    await until("document.querySelector('h1')?.textContent.includes('Fixture home')");
  };
  await authenticate();
  const other=await tab();
  try {await other.send('Page.navigate',{url:origin});await other.until("!!document.querySelector('#password')");}
  finally {await other.close();}
  const navigation=await evaluate('performance.timeOrigin');
  for(const width of [360,768,1024,1440]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    for(const lang of ['EN','RU','KZ']){
      await evaluate("Array.from(document.querySelectorAll('.languages button')).find(b=>b.textContent.trim()==="+JSON.stringify(lang)+").click()");
      for(const page of ['about','education','projects','home']){
        const path=page==='home'?'/':'/'+page;
        const start=performance.now();
        await evaluate("document.querySelector('nav a[href="+JSON.stringify(path)+"]').click()");
        await until("document.querySelector('h1')?.textContent==="+JSON.stringify('Fixture '+page+' '+lang.toLowerCase()));
        timings.push(performance.now()-start);
        if(page!=='home')await until("document.querySelector('figure img')?.naturalWidth>0");
        assert.ok(await evaluate(layout),'Private overflow: '+width+'/'+lang+'/'+page);
      }
    }
  }
  assert.equal(await evaluate('performance.timeOrigin'),navigation);
  await evaluate("document.querySelector('footer button').click()");
  await until("!!document.querySelector('#username')");
  await authenticate();
  await send('Page.reload');
  await until("!!document.querySelector('#username')");
  assert.ok([...browser.urls].every(url=>url.startsWith(origin+'/')||url.startsWith('blob:'+origin+'/')));
  console.log('PASS: 12 guest layouts; 48 authenticated page/language/width combinations; direct route, new tab, logout, reload; same-origin requests. Local click-to-heading polling median: '+Math.round(timings.sort((a,b)=>a-b)[24])+' ms.');
} finally {await browser.close();}
