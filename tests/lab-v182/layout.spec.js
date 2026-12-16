import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {routes} from '../../src/config/routes.js';
const out='deep-v182',base='http://127.0.0.1:4173',candidate='http://127.0.0.1:4174';
const plan=JSON.parse(fs.readFileSync('evidence/v182/lab-plan.json','utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const heading=r=>r.kind==='home'?'Grow your restaurant online.':r.kind==='pricing'?'Pricing options':r.kind==='demo'?'Request a demo':r.label;
const chunk=r=>r.kind==='home'?'Home':r.kind==='pricing'?'Pricing':r.kind==='demo'?'Demo':'Info';
function save(n,v){fs.mkdirSync(out+'/layout',{recursive:true});fs.writeFileSync(out+'/layout/'+n+'.json',JSON.stringify(v,null,2)+'\n')}
function cls(entries){let max=0,score=0,first=0,last=0;for(const e of entries.filter(e=>!e.hadRecentInput).sort((a,b)=>a.startTime-b.startTime)){if(score&&e.startTime-last<1000&&e.startTime-first<5000)score+=e.value;else{first=e.startTime;score=e.value}last=e.startTime;max=Math.max(max,score)}return max}
async function measure(browser,r,p,condition,run,key){
 const origin=condition==='candidate'?candidate:base;
 const ctx=await browser.newContext({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(),errors=[],outside=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(new URL(q.url()).origin!==origin||['fetch','xhr','websocket'].includes(q.resourceType()))outside.push(q.url())});
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort('blockedbyclient');
   if(condition==='margin'&&q.resourceType()==='document'){const res=await route.fetch();return route.fulfill({response:res,body:(await res.text()).replace('</head>','<style>main:has(>p[role="status"]:only-child){display:flow-root}main>p[role="status"]:only-child{margin:0}</style></head>')})}
   if(new RegExp('/assets/'+chunk(r)+'-').test(u.pathname)){requests.push(u.pathname);await new Promise(resolve=>setTimeout(resolve,450))}
   return route.continue();
  });
  await page.addInitScript(({heading})=>{
   const d=window.__v182={marks:{},states:[],shifts:[]};
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
   const snap=()=>{const main=document.querySelector('main'),footer=document.querySelector('footer'),h=document.querySelector('main h1'),f=main?.querySelector(':scope > p[role=status]:only-child');return {main:main?rect(main):null,footer:footer?rect(footer):null,heading:h?.textContent.trim()??null,marginTop:f?getComputedStyle(f).marginTop:null,marginBottom:f?getComputedStyle(f).marginBottom:null,display:main?getComputedStyle(main).display:null,overflow:document.documentElement.scrollWidth>innerWidth}};
   const mark=name=>{if(d.marks[name]===undefined){performance.mark('v182:'+name);d.marks[name]=performance.getEntriesByName('v182:'+name).at(-1).startTime}};
   if(PerformanceObserver.supportedEntryTypes.includes('layout-shift'))new PerformanceObserver(list=>{for(const e of list.getEntries())d.shifts.push({startTime:e.startTime,value:e.value,hadRecentInput:e.hadRecentInput,sources:e.sources.map(s=>({tag:s.node?.nodeName??null,region:s.node?.closest?.('footer')?'footer':s.node?.closest?.('main')?'main':'other',previous:{x:s.previousRect.x,y:s.previousRect.y,width:s.previousRect.width,height:s.previousRect.height},current:{x:s.currentRect.x,y:s.currentRect.y,width:s.currentRect.width,height:s.currentRect.height}}))})}).observe({type:'layout-shift',buffered:true});
   let last='';function inspect(){const h=document.querySelector('main h1'),f=document.querySelector('main > p[role=status]:only-child');const state=h?.textContent.trim()===heading?'ready':f?.textContent.trim()==='Loading…'?'fallback':'other';if(state===last)return;last=state;mark(state);requestAnimationFrame(()=>{const s=snap();d.states.push({state,time:performance.now(),...s});if(state==='ready'&&s.heading===heading)mark('readyFrame')})}
   new MutationObserver(inspect).observe(document,{subtree:true,childList:true,characterData:true});inspect();
  },{heading:heading(r)});
  const response=await page.goto(origin+r.path,{waitUntil:'load'});expect(response.status()).toBe(200);
  await page.waitForFunction(()=>window.__v182.marks.readyFrame!==undefined);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(500);
  const data=await page.evaluate(()=>({...window.__v182,final:{heading:document.querySelector('main h1')?.textContent.trim(),fallback:!!document.querySelector('main > p[role=status]:only-child'),width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,csp:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content},resourcePaths:performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)}));
  expect(data.final.heading).toBe(heading(r));expect(data.final.fallback).toBe(false);expect(data.final.width).toBe(p.width);expect(data.final.csp).toContain("connect-src 'none'");expect(errors).toEqual([]);expect(outside).toEqual([]);expect(requests).toHaveLength(1);
  const f=data.states.find(x=>x.state==='fallback'&&x.heading===null),ready=data.states.find(x=>x.state==='ready'&&x.heading===heading(r));expect(f).toBeDefined();expect(ready).toBeDefined();
  await page.mouse.move(0,0);await page.evaluate(()=>window.scrollTo(0,0));const png=await page.screenshot({fullPage:true,animations:'disabled',caret:'hide',scale:'css'});
  fs.mkdirSync(out+'/screenshots',{recursive:true});const file=key+'-'+condition+'-'+run+'.png';fs.writeFileSync(out+'/screenshots/'+file,png);
  return {run,condition,cls:cls(data.shifts),mainDeltaY:ready.main.y-f.main.y,footerDeltaY:ready.footer.y-f.footer.y,fallback:f,ready,marks:data.marks,shifts:data.shifts,final:data.final,resources:data.resourcePaths,requests,png:{file,sha256:sha(png),bytes:png.length}};
 }finally{await ctx.close()}
}
for(const p of plan.layout.profiles)for(const [i,r] of routes.entries())test('paired adaptive candidate '+p.width+' '+r.path,async({browser})=>{
 test.setTimeout(180000);const key=p.width+'-'+(i+1),rows=[];
 for(let n=1;n<=5;n++){const order=n%2?['control','candidate']:['candidate','control'];const pair={};for(const c of order)pair[c]=await measure(browser,r,p,c,n,key);expect(pair.candidate.png.sha256).toBe(pair.control.png.sha256);rows.push(pair)}
 save(key,{key,profile:p,path:r.path,rows});
});
for(const p of plan.layout.profiles.filter(p=>p.kind==='calibration'))for(const [i,r] of routes.slice(0,2).entries())test('margin-only attribution '+p.width+' '+r.path,async({browser})=>{
 test.setTimeout(120000);const key=p.width+'-'+(i+1)+'-margin',rows=[];for(let n=1;n<=5;n++)rows.push(await measure(browser,r,p,'margin',n,key));save(key,{key,profile:p,path:r.path,rows,condition:'margin'});
});
