import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {routes} from '../../src/config/routes.js';
const out='deep-v181',origin='http://127.0.0.1:4173';
const plan=JSON.parse(fs.readFileSync('evidence/v181/lab-plan.json','utf8'));
const baseline=JSON.parse(fs.readFileSync('evidence/v15/screenshot-baseline.json','utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const profiles=[{name:'desktop',width:1440,height:900},{name:'mobile',width:390,height:844}];
const head=r=>r.kind==='home'?'Grow your restaurant online.':r.kind==='pricing'?'Pricing options':r.kind==='demo'?'Request a demo':r.label;
const options=p=>({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
function save(folder,key,value){fs.mkdirSync(out+'/'+folder,{recursive:true});fs.writeFileSync(out+'/'+folder+'/'+key+'.json',JSON.stringify(value,null,2)+'\n')}
function sessionCLS(entries){let max=0,score=0,first=0,last=0;for(const e of entries.filter(e=>!e.hadRecentInput).sort((a,b)=>a.startTime-b.startTime)){if(score&&e.startTime-last<1000&&e.startTime-first<5000)score+=e.value;else{first=e.startTime;score=e.value}last=e.startTime;max=Math.max(max,score)}return max}
for(const p of profiles)for(const [i,r] of routes.slice(0,2).entries())for(const condition of ['control','delay','reserve'])test('v181 layout '+p.name+' '+r.path+' '+condition,async({browser})=>{
 test.setTimeout(120000);
 const rows=[],key=p.name+'-'+String(i+1).padStart(2,'0')+'-'+condition;
 const reference=baseline.rows.find(x=>x.profile===p.name&&x.path===r.path);
 const reserve=plan.layout.reservePx[p.name+':'+r.path];
 for(let run=1;run<=5;run++){
  const context=await browser.newContext(options(p));try{
   const page=await context.newPage();const errors=[],outside=[],chunkRequests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(new URL(q.url()).origin!==origin||['fetch','xhr','websocket'].includes(q.resourceType()))outside.push(q.url())});
   await context.routeWebSocket('**/*',ws=>ws.close());
   await context.route('**/*',async route=>{
    const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort('blockedbyclient');
    if(q.resourceType()==='document'&&condition==='reserve'){
     const response=await route.fetch();const html=await response.text();
     const rule='<style id="v181-experiment">main:has(>p[role="status"]:only-child){min-height:'+reserve+'px}</style>';
     return route.fulfill({response,body:html.replace('</head>',rule+'</head>')});
    }
    if(new RegExp('/assets/'+(i===0?'Home':'Pricing')+'-').test(u.pathname)){chunkRequests.push(u.pathname);if(condition!=='control')await new Promise(resolve=>setTimeout(resolve,600))}
    return route.continue();
   });
   await page.addInitScript(({heading})=>{
    const data=window.__v181={marks:{},states:[],frames:[],shifts:[],supported:PerformanceObserver.supportedEntryTypes.includes('layout-shift')};
    function rect(r){return {x:r.x,y:r.y,width:r.width,height:r.height}}
    function describe(n){if(!n)return {tag:null,region:'unavailable',selector:null};const e=n.nodeType===1?n:n.parentElement;if(!e)return {tag:null,region:'unavailable',selector:null};const region=e.closest('footer')?'footer':e.closest('header')?'header':e.closest('main')?'main':'other';return {tag:e.tagName.toLowerCase(),region,selector:e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().split(/\s+/).join('.'):''),text:(e.textContent||'').trim().slice(0,100)}}
    if(data.supported)new PerformanceObserver(list=>{for(const e of list.getEntries())data.shifts.push({startTime:e.startTime,value:e.value,hadRecentInput:e.hadRecentInput,sources:(e.sources||[]).map(s=>({...describe(s.node),previous:rect(s.previousRect),current:rect(s.currentRect)}))})}).observe({type:'layout-shift',buffered:true});
    function mark(name){if(data.marks[name]===undefined){performance.mark('v181:'+name);data.marks[name]=performance.getEntriesByName('v181:'+name).at(-1).startTime}}
    let last='';
    function inspect(){
     const main=document.querySelector('main'),h=main?.querySelector('h1'),fallback=main?.querySelector(':scope > p[role=status]');
     const state=h?.textContent.trim()===heading?'ready':fallback?.textContent.trim()==='Loading…'?'fallback':main?'shell':'empty';
     if(document.querySelector('header'))mark('header');
     if(fallback?.textContent.trim()==='Loading…')mark('fallback');
     if(state==='ready')mark('ready');
     if(state!==last){last=state;data.states.push({state,time:performance.now()});requestAnimationFrame(()=>{const m=document.querySelector('main'),f=document.querySelector('footer'),h=document.querySelector('h1');data.frames.push({stateAtSchedule:state,time:performance.now(),main:m?rect(m.getBoundingClientRect()):null,footer:f?rect(f.getBoundingClientRect()):null,heading:h?.textContent.trim()||null});if(h?.textContent.trim()===heading)mark('readyFrame')})}
    }
    new MutationObserver(inspect).observe(document,{subtree:true,childList:true,characterData:true});inspect();
   },{heading:head(r)});
   const response=await page.goto(r.path,{waitUntil:'load'});expect(response.status()).toBe(200);
   await page.waitForFunction(()=>window.__v181.marks.readyFrame!==undefined);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);
   const data=await page.evaluate(()=>({...window.__v181,resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,startTime:e.startTime,responseEnd:e.responseEnd,duration:e.duration})),paints:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),fallbackPresent:!!document.querySelector('main > p[role=status]'),heading:document.querySelector('main h1')?.textContent.trim(),finalMainHeight:document.querySelector('main').getBoundingClientRect().height}));
   expect(data.supported).toBe(true);expect(data.heading).toBe(head(r));expect(data.fallbackPresent).toBe(false);expect(chunkRequests).toHaveLength(1);expect(data.marks.readyFrame).toBeGreaterThanOrEqual(data.marks.ready);expect(errors).toEqual([]);expect(outside).toEqual([]);
   if(condition!=='control')expect(data.marks.fallback).toBeDefined();
   await page.mouse.move(0,0);await page.evaluate(()=>window.scrollTo(0,0));const png=await page.screenshot({fullPage:true,animations:'disabled',caret:'hide',scale:'css'});
   expect(sha(png)).toBe(reference.sha256);
   fs.mkdirSync(out+'/screenshots',{recursive:true});fs.writeFileSync(out+'/screenshots/'+key+'-'+run+'.png',png);
   rows.push({run,...data,chunkRequests,errors,outside,settledPngSha256:sha(png),expectedPngSha256:reference.sha256,cls:sessionCLS(data.shifts),shiftSum:data.shifts.filter(e=>!e.hadRecentInput).reduce((s,e)=>s+e.value,0)});
  }finally{await context.close()}
 }
 save('layout',key,{key,profile:p.name,path:r.path,condition,delayMs:condition==='control'?0:600,reservePx:condition==='reserve'?reserve:null,rows});
});
async function heapSnapshot(cdp,key,label){
 const parts=[];const on=e=>parts.push(e.chunk);cdp.on('HeapProfiler.addHeapSnapshotChunk',on);
 try{await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false,captureNumericValue:true})}finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',on)}
 const raw=Buffer.from(parts.join(''),'utf8'),compressed=zlib.gzipSync(raw,{level:6});
 fs.mkdirSync(out+'/heap-snapshots',{recursive:true});const name=key+'-'+label+'.heapsnapshot.gz';fs.writeFileSync(out+'/heap-snapshots/'+name,compressed);
 return {file:name,rawBytes:raw.length,gzipBytes:compressed.length,rawSha256:sha(raw),gzipSha256:sha(compressed)};
}
async function go(page,r){return page.evaluate(({path,heading})=>new Promise((resolve,reject)=>{
 let timer,obs;const done=()=>{if(location.pathname===path&&document.querySelector('main h1')?.textContent.trim()===heading){clearTimeout(timer);obs?.disconnect();resolve(true);return true}return false};
 obs=new MutationObserver(done);obs.observe(document,{childList:true,subtree:true,characterData:true});timer=setTimeout(()=>{obs.disconnect();reject(new Error('Navigation not ready '+path))},10000);const link=[...document.querySelectorAll('footer a')].find(x=>x.getAttribute('href')===path);if(!link){clearTimeout(timer);obs.disconnect();reject(new Error('Missing link '+path));return}link.click();done();
 }),{path:r.path,heading:head(r)})}
for(const mode of ['push','replace'])for(let replicate=1;replicate<=5;replicate++)test('v181 heap '+mode+' '+replicate,async({browser})=>{
 test.setTimeout(180000);
 const context=await browser.newContext(options(profiles[0]));try{
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort('blockedbyclient'));await context.routeWebSocket('**/*',ws=>ws.close());
  const page=await context.newPage();const errors=[],outside=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(new URL(q.url()).origin!==origin||['fetch','xhr','websocket'].includes(q.resourceType()))outside.push(q.url())});
  await page.addInitScript(({mode})=>{
   const active=new Set(),add=window.addEventListener,remove=window.removeEventListener;window.__v181Keydowns=()=>active.size;
   window.addEventListener=function(type,fn,...rest){if(type==='keydown')active.add(fn);return add.call(this,type,fn,...rest)};
   window.removeEventListener=function(type,fn,...rest){if(type==='keydown')active.delete(fn);return remove.call(this,type,fn,...rest)};
   if(mode==='replace'){const replace=history.replaceState;history.pushState=function(...args){return replace.apply(history,args)}}
  },{mode});
  await page.goto('/');await expect(page.locator('h1')).toHaveText(head(routes[0]));
  const cdp=await context.newCDPSession(page);await cdp.send('HeapProfiler.enable');
  async function cycle(){for(const r of routes.slice(1))await go(page,r);await go(page,routes[0])}
  async function checkpoint(cycle){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');const state=await page.evaluate(()=>({historyLength:history.length,historyIndex:history.state?.idx??null,keydown:window.__v181Keydowns(),documentElements:document.querySelectorAll('*').length,mainElements:document.querySelector('main').querySelectorAll('*').length,headers:document.querySelectorAll('header').length,footers:document.querySelectorAll('footer').length}));return {cycle,...state,heapUsedBytes:heap.usedSize,heapTotalBytes:heap.totalSize,cdpDOM:dom}}
  await cycle();const rows=[await checkpoint(0)],key=mode+'-'+replicate;const snapshots=[await heapSnapshot(cdp,key,'warm')];
  for(let i=1;i<=20;i++){await cycle();if([1,5,10,15,20].includes(i))rows.push(await checkpoint(i))}
  snapshots.push(await heapSnapshot(cdp,key,'end'));
  for(const row of rows){expect(row.keydown).toBe(rows[0].keydown);expect(row.documentElements).toBe(rows[0].documentElements);expect(row.mainElements).toBe(rows[0].mainElements);expect(row.headers).toBe(1);expect(row.footers).toBe(1)}
  expect(rows[0].keydown).toBe(1);if(mode==='replace')expect(rows.at(-1).historyLength).toBe(rows[0].historyLength);else expect(rows.at(-1).historyLength).toBeGreaterThan(rows[0].historyLength);
  expect(errors).toEqual([]);expect(outside).toEqual([]);
  save('heap',key,{key,mode,replicate,profile:'desktop',cycles:20,postWarmTransitions:160,rows,snapshots,errors,outside,scope:'CONTROLLED HISTORY REPLACE DIAGNOSTIC NOT PRODUCTION ROUTER'});
 }finally{await context.close()}
});
