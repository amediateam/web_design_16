import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import {createServer} from 'node:http';
import {routes} from '../../src/config/routes.js';
const out='production-v18',origin='http://127.0.0.1:4173';
const profiles=[{name:'desktop',width:1440,height:900},{name:'mobile',width:390,height:844}];
const heading=r=>r.kind==='home'?'Grow your restaurant online.':r.kind==='pricing'?'Pricing options':r.kind==='demo'?'Request a demo':r.label;
function save(folder,key,value){fs.mkdirSync(out+'/'+folder,{recursive:true});fs.writeFileSync(out+'/'+folder+'/'+key+'.json',JSON.stringify(value,null,2)+'\n')}
async function isolate(context){await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort('blockedbyclient'));await context.routeWebSocket('**/*',ws=>ws.close())}
async function ready(page,r){await expect(page.locator('h1')).toHaveText(heading(r));await expect(page.locator('#main')).toHaveAttribute('data-layout-boundary',r.kind==='demo'?'demo':'marketing');await expect(page.locator('h1')).toHaveCount(1)}
async function nav(page,r){await page.getByRole('navigation',{name:'Footer navigation'}).getByRole('link',{name:r.label,exact:true}).click();await ready(page,r);await expect(page).toHaveURL(u=>u.pathname===r.path)}
test.use({serviceWorkers:'block',deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce'});
const probes=[
 {key:'fetch',directive:'connect-src'},{key:'xhr',directive:'connect-src'},{key:'websocket',directive:'connect-src'},{key:'beacon',directive:'connect-src'},
 {key:'inline-script',directive:'script-src-elem'},{key:'external-script',directive:'script-src-elem'},{key:'external-image',directive:'img-src'},
 {key:'frame',directive:'frame-src'},{key:'form',directive:'form-action'},{key:'object',directive:'object-src'},{key:'base',directive:'base-uri'}
];
for(const probe of probes)test('v18 CSP '+probe.key,async({page,context})=>{
 // The fixture measures real transport, not browser request-attempt notifications.
 // All endpoints are loopback; no external destination and no WebSocket interception for these probes.
 const receipts=[],upgrades=[],events=[],attempts=[];
 const server=createServer((req,res)=>{receipts.push({method:req.method,path:req.url});res.writeHead(200,{'content-type':'text/plain','access-control-allow-origin':'*','connection':'close'});res.end('synthetic fixture')});
 server.on('upgrade',(req,socket)=>{upgrades.push(req.url);socket.destroy()});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 try{
  const fixture='http://127.0.0.1:'+server.address().port;
  const positive=await context.request.get(fixture+'/positive-control');expect(positive.status()).toBe(200);expect(receipts).toHaveLength(1);receipts.length=0;
  await context.route('**/*',route=>[origin,fixture].includes(new URL(route.request().url()).origin)?route.continue():route.abort('blockedbyclient'));
  await page.exposeFunction('__recordV18Csp',v=>{events.push(v)});
  await page.goto('/');await ready(page,routes[0]);page.on('request',q=>{if(q.url().includes('__v18_probe__'))attempts.push(q.resourceType())});
  await page.evaluate(({key,fixture})=>{
   document.addEventListener('securitypolicyviolation',e=>{void window.__recordV18Csp({directive:e.effectiveDirective,disposition:e.disposition})});
   const target=fixture+'/__v18_probe__/'+key;
   if(key==='fetch'){fetch(target).catch(()=>{})}
   else if(key==='xhr'){const x=new XMLHttpRequest();x.open('GET',target);x.onerror=()=>{};try{x.send()}catch{}}
   else if(key==='websocket'){try{const x=new WebSocket(target.replace(/^http/,'ws'));x.onerror=()=>{}}catch{}}
   else if(key==='beacon'){navigator.sendBeacon(target,'synthetic')}
   else if(key==='inline-script'){const e=document.createElement('script');e.textContent='window.__v18InlineExecuted=true';document.head.append(e)}
   else if(key==='external-script'){const e=document.createElement('script');e.src=target;document.head.append(e)}
   else if(key==='external-image'){const e=document.createElement('img');e.src=target;document.body.append(e)}
   else if(key==='frame'){const e=document.createElement('iframe');e.src=target;document.body.append(e)}
   else if(key==='form'){const e=document.createElement('form');e.action=target;e.method='post';document.body.append(e);e.submit()}
   else if(key==='object'){const e=document.createElement('object');e.data=target;e.type='text/html';document.body.append(e)}
   else if(key==='base'){const e=document.createElement('base');e.href=target;document.head.append(e)}
  },{key:probe.key,fixture});
  await expect.poll(()=>events.some(v=>v.disposition==='enforce'&&v.directive===probe.directive)).toBeTruthy();
  // A blocked navigation may replace the document with an internal error page. The fixture and enforcement event are the oracle.
  await new Promise(resolve=>setTimeout(resolve,250));
  expect(receipts).toEqual([]);expect(upgrades).toEqual([]);
  if(probe.key==='inline-script')expect(await page.evaluate(()=>Boolean(window.__v18InlineExecuted))).toBe(false);
  if(probe.key==='base')expect(await page.evaluate(()=>document.baseURI)).not.toContain('__v18_probe__');
  save('security',probe.key,{key:probe.key,expectedDirective:probe.directive,enforced:true,positiveControl:true,probeHttpRequests:receipts.length,probeWebSocketUpgrades:upgrades.length,browserRequestAttempts:attempts.length,scope:'ENFORCED_CSP_EVENT_AND_ACTUAL_LOOPBACK_FIXTURE_RECEIPTS'});
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
test('v18 response security boundary inventory',async({page,context})=>{await isolate(context);const response=await page.goto('/');await ready(page,routes[0]);const h=await response.allHeaders();const meta=await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');expect(meta).toContain("connect-src 'none'");await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
 const keys=['content-security-policy','strict-transport-security','x-content-type-options','x-frame-options','referrer-policy','permissions-policy','cross-origin-opener-policy'];save('security','headers',{scope:'VITE_PREVIEW_ONLY',httpStatus:response.status(),metaCsp:meta,headers:Object.fromEntries(keys.map(k=>[k,h[k]??null])),deploymentHeaders:'HOLD',frameAncestors:'HOLD',tls:'HOLD'});
});
for(const p of profiles)for(const [i,r] of routes.entries())test('v18 independent performance '+p.name+' '+r.path,async({browser})=>{
 test.setTimeout(120000);const rows=[];
 for(let run=1;run<=5;run++){
  const context=await browser.newContext({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});try{
   await isolate(context);const page=await context.newPage();const errors=[],outside=[],bad=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(new URL(q.url()).origin!==origin||['fetch','xhr','websocket'].includes(q.resourceType()))outside.push(q.url())});page.on('response',q=>{if(q.status()>=400)bad.push({url:q.url(),status:q.status()})});
   await page.addInitScript(()=>{window.__v18Perf={lcp:[],layoutShift:[],longTask:[]};for(const [type,key] of [['largest-contentful-paint','lcp'],['layout-shift','layoutShift'],['longtask','longTask']])if(PerformanceObserver.supportedEntryTypes.includes(type)){new PerformanceObserver(list=>{for(const e of list.getEntries())window.__v18Perf[key].push({start:e.startTime,duration:e.duration,value:e.value??null,hadRecentInput:e.hadRecentInput??null})}).observe({type,buffered:true})}});
   const response=await page.goto(r.path,{waitUntil:'load'});await ready(page,r);const headingReadyMs=await page.evaluate(()=>performance.now());await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250);
   const m=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],paints=performance.getEntriesByType('paint');const resources=performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,initiator:e.initiatorType,transferBytes:e.transferSize,encodedBytes:e.encodedBodySize,decodedBytes:e.decodedBodySize,durationMs:e.duration}));return {ttfbMs:n.responseStart,dclMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,fcpMs:paints.find(e=>e.name==='first-contentful-paint')?.startTime??null,lcpCandidateMs:window.__v18Perf.lcp.at(-1)?.start??null,observedLayoutShift:window.__v18Perf.layoutShift.filter(e=>!e.hadRecentInput).reduce((n,e)=>n+(e.value??0),0),longTasks:window.__v18Perf.longTask.length,resources,domElements:document.querySelectorAll('*').length}});
   expect(response.status()).toBe(200);expect(headingReadyMs).toBeLessThan(10000);expect(m.fcpMs).not.toBeNull();expect(m.loadMs).toBeGreaterThan(0);expect(errors).toEqual([]);expect(outside).toEqual([]);expect(bad).toEqual([]);
   rows.push({run,headingReadyMs,...m,errors,outside,bad});
  }finally{await context.close()}
 }
 save('performance',p.name+'-'+String(i+1).padStart(2,'0'),{profile:p.name,path:r.path,samples:rows});
});
for(const p of profiles)test('v18 route chunk lifecycle '+p.name,async({page,context})=>{
 test.setTimeout(120000);await isolate(context);await page.setViewportSize({width:p.width,height:p.height});const scriptRequests=[],errors=[];page.on('request',q=>{if(q.resourceType()==='script')scriptRequests.push(new URL(q.url()).pathname)});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await ready(page,routes[0]);const initial=[...scriptRequests],rows=[];
 for(let cycle=1;cycle<=2;cycle++)for(const r of routes){const at=scriptRequests.length;await nav(page,r);rows.push({cycle,path:r.path,newScriptRequests:scriptRequests.slice(at),mainElements:await page.locator('main').evaluate(e=>e.querySelectorAll('*').length)})}
 expect(rows.filter(r=>r.cycle===2).flatMap(r=>r.newScriptRequests)).toEqual([]);expect(errors).toEqual([]);save('chunks',p.name,{profile:p.name,initialScriptRequests:initial,rows,scope:'MODULE_REUSE_IN_ONE_DOCUMENT; HTTP_CACHE_DISABLED_BY_INTERCEPTION'});
});
for(const p of profiles)test('v18 DOM and listener lifecycle '+p.name,async({page,context})=>{
 test.setTimeout(120000);await isolate(context);await page.setViewportSize({width:p.width,height:p.height});
 await page.addInitScript(()=>{const active=new Set(),add=window.addEventListener,remove=window.removeEventListener;window.__v18KeydownCount=()=>active.size;window.addEventListener=function(type,fn,...rest){if(type==='keydown')active.add(fn);return add.call(this,type,fn,...rest)};window.removeEventListener=function(type,fn,...rest){if(type==='keydown')active.delete(fn);return remove.call(this,type,fn,...rest)}});
 await page.goto('/');await ready(page,routes[0]);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const cdp=await context.newCDPSession(page);async function sample(cycle){await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');const state=await page.evaluate(()=>({windowKeydownListeners:window.__v18KeydownCount(),documentElements:document.querySelectorAll('*').length,mainElements:document.querySelector('main').querySelectorAll('*').length,headers:document.querySelectorAll('header').length,footers:document.querySelectorAll('footer').length}));return {cycle,...state,heapUsedBytes:heap.usedSize,heapTotalBytes:heap.totalSize,cdpDOM:dom}}
 async function cycle(){for(const r of routes.slice(1))await nav(page,r);await nav(page,routes[0])}
 await cycle();const rows=[await sample(0)];for(let i=1;i<=5;i++){await cycle();rows.push(await sample(i))}
 const start=rows[0];expect(start.windowKeydownListeners).toBe(1);for(const x of rows){expect(x.windowKeydownListeners).toBe(start.windowKeydownListeners);expect(x.documentElements).toBe(start.documentElements);expect(x.mainElements).toBe(start.mainElements);expect(x.headers).toBe(1);expect(x.footers).toBe(1)}expect(errors).toEqual([]);
 save('lifecycle',p.name,{profile:p.name,rows,scope:'EXPLICIT WINDOW KEYDOWN HANDLERS AND LIVE DOM; GC HEAP/CDP COUNTERS OBSERVATIONAL, NOT LEAK CERTIFICATION'});
});
