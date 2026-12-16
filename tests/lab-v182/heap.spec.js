import {test,expect,chromium} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {routes} from '../../src/config/routes.js';
const out='deep-v182',origin='http://127.0.0.1:4173';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const heading=r=>r.kind==='home'?'Grow your restaurant online.':r.kind==='pricing'?'Pricing options':r.kind==='demo'?'Request a demo':r.label;
async function snapshot(cdp,key,label){const parts=[],on=e=>parts.push(e.chunk);cdp.on('HeapProfiler.addHeapSnapshotChunk',on);try{await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false,captureNumericValue:true})}finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',on)}const raw=Buffer.from(parts.join(''),'utf8'),gz=zlib.gzipSync(raw,{level:6});fs.mkdirSync(out+'/snapshots',{recursive:true});const file=key+'-'+label+'.heapsnapshot.gz';fs.writeFileSync(out+'/snapshots/'+file,gz);return {file,rawBytes:raw.length,rawSha256:sha(raw),gzipBytes:gz.length,gzipSha256:sha(gz)}}
async function go(page,r){await page.evaluate(({path,heading})=>new Promise((resolve,reject)=>{
 let timer,obs;const done=()=>{if(location.pathname===path&&document.querySelector('main h1')?.textContent.trim()===heading){clearTimeout(timer);obs?.disconnect();resolve(true);return true}return false};
 obs=new MutationObserver(done);obs.observe(document,{childList:true,subtree:true,characterData:true});timer=setTimeout(()=>{obs.disconnect();reject(new Error('Navigation not ready '+path))},10000);
 const link=[...document.querySelectorAll('footer a')].find(x=>x.getAttribute('href')===path);if(!link){clearTimeout(timer);obs.disconnect();reject(new Error('Missing link'));return}link.click();done()
 }),{path:r.path,heading:heading(r)})}
for(const mode of ['normal','jitless','idle'])for(let rep=1;rep<=5;rep++)test('handle-free heap '+mode+' '+rep,async()=>{
 test.setTimeout(240000);const browser=await chromium.launch({args:mode==='jitless'?['--js-flags=--jitless']:[]});
 try{const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort('blockedbyclient'));await context.routeWebSocket('**/*',ws=>ws.close());
 const page=await context.newPage(),errors=[],outside=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(new URL(q.url()).origin!==origin||['fetch','xhr','websocket'].includes(q.resourceType()))outside.push(q.url())});
 await page.goto(origin+'/');await expect(page.locator('h1')).toHaveText(heading(routes[0]));const cdp=await context.newCDPSession(page);await cdp.send('HeapProfiler.enable');
 async function cycle(){for(const r of routes.slice(1))await go(page,r);await go(page,routes[0])}
 async function checkpoint(cycle){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await cdp.send('HeapProfiler.collectGarbage');const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');const state=await page.evaluate(()=>({historyLength:history.length,index:history.state?.idx??null,documentElements:document.querySelectorAll('*').length,mainElements:document.querySelector('main').querySelectorAll('*').length,headers:document.querySelectorAll('header').length,footers:document.querySelectorAll('footer').length,elapsedMs:performance.now()}));return {cycle,...state,heapUsedBytes:heap.usedSize,heapTotalBytes:heap.totalSize,cdpDOM:dom}}
 await cycle();const key=mode+'-'+rep,rows=[await checkpoint(0)],snapshots=[await snapshot(cdp,key,'warm')];
 for(let i=1;i<=40;i++){if(mode==='idle')await page.waitForTimeout(50);else await cycle();if([1,5,10,20,40].includes(i))rows.push(await checkpoint(i))}
 snapshots.push(await snapshot(cdp,key,'end'));
 for(const r of rows){expect(r.documentElements).toBe(rows[0].documentElements);expect(r.mainElements).toBe(rows[0].mainElements);expect(r.headers).toBe(1);expect(r.footers).toBe(1)}
 if(mode==='idle')expect(rows.at(-1).historyLength).toBe(rows[0].historyLength);else expect(rows.at(-1).index).toBeGreaterThan(rows[0].index);
 expect(errors).toEqual([]);expect(outside).toEqual([]);fs.mkdirSync(out+'/heap',{recursive:true});fs.writeFileSync(out+'/heap/'+key+'.json',JSON.stringify({key,mode,replicate:rep,cycles:40,postWarmTransitions:mode==='idle'?0:320,launchArgs:mode==='jitless'?['--js-flags=--jitless']:[],scope:'No page listener wrapper, no persistent JSHandle, primitive serialization; idle checkpoint-matched not duration-matched; jitless launch is experimental control',rows,snapshots},null,2)+'\n');await context.close();
 }finally{await browser.close()}
});
