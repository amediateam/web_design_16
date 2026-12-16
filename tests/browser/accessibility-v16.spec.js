import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {routes} from '../../src/config/routes.js';
const out='visual-v16',local='http://127.0.0.1:4173';
const profiles=[{name:'desktop',width:1440,height:900},{name:'tablet',width:768,height:1024},{name:'mobile',width:390,height:844}];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function save(folder,key,value){fs.mkdirSync(out+'/'+folder,{recursive:true});fs.writeFileSync(out+'/'+folder+'/'+key+'.json',JSON.stringify(value,null,2)+'\n')}
test.use({deviceScaleFactor:1,locale:'en-US',timezoneId:'UTC',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
test.beforeEach(async({context})=>{await context.route('**/*',r=>new URL(r.request().url()).origin===local?r.continue():r.abort('blockedbyclient'))});
async function ready(page,p,path){await page.setViewportSize({width:p.width,height:p.height});await page.goto(path);await expect(page.locator('h1')).toBeVisible();await page.evaluate(()=>document.fonts.ready);await page.mouse.move(0,0)}
async function targets(page){return page.evaluate(()=>{
 const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y+scrollY,width:b.width,height:b.height}};
 const rows=[...document.querySelectorAll('a[href],button,input')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({name:e.getAttribute('aria-label')||e.textContent.trim()||[...(e.labels||[])].map(x=>x.textContent.trim()).join(' '),rect:rect(e),skip:e.classList.contains('skip')}));
 const usable=rows.filter(x=>!x.skip||x.rect.y+x.rect.height>0),small=b=>b.width<24||b.height<24;
 return usable.filter(x=>small(x.rect)).map(x=>{const a=x.rect,cx=a.x+a.width/2,cy=a.y+a.height/2;return {...x,conflicts:usable.filter(y=>y!==x).filter(y=>{const b=y.rect;return small(b)?Math.hypot(cx-b.x-b.width/2,cy-b.y-b.height/2)<24:Math.hypot(Math.max(b.x-cx,0,cx-b.x-b.width),Math.max(b.y-cy,0,cy-b.y-b.height))<12}).map(y=>y.name)}});
 })}
async function contrast(page){return page.evaluate(()=>{
 const parse=s=>{const m=s.match(/^rgba?\(([^)]+)\)$/);if(!m)return null;const p=m[1].split(',').map(Number);return p.length===3?[...p,1]:p};
 const lum=rgb=>rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const rows=[];
 for(const e of document.querySelectorAll('body *')){
  if(!e.getClientRects().length||e.closest('.skip')||['SCRIPT','STYLE'].includes(e.tagName)||!Array.from(e.childNodes).some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  const s=getComputedStyle(e);if(s.visibility==='hidden')continue;
  let bg=null,unsupported=false;
  for(let p=e;p;p=p.parentElement){const q=getComputedStyle(p);if(q.backgroundImage!=='none'||Number(q.opacity)!==1){unsupported=true;break}const b=parse(q.backgroundColor);if(!b){unsupported=true;break}if(b[3]===1){bg=b;break}if(b[3]!==0){unsupported=true;break}}
  const fg=parse(s.color);const size=parseFloat(s.fontSize),weight=parseFloat(s.fontWeight);const threshold=size>=24||(size>=18.6667&&weight>=700)?3:4.5;
  const ratio=!unsupported&&bg&&fg&&fg[3]===1?(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05):null;
  rows.push({tag:e.tagName,text:e.textContent.trim().slice(0,100),foreground:s.color,background:bg,threshold,ratio:ratio===null?null:Math.round(ratio*10000)/10000,status:ratio===null?'HOLD_UNSUPPORTED':ratio>=threshold?'PASS':'REVIEW_LOW_CONTRAST'});
 }
 return {observations:rows,motion:{preference:matchMedia('(prefers-reduced-motion: reduce)').matches,activeAnimations:document.getAnimations().length}};
 })}
for(const p of profiles)for(const [i,r] of routes.entries())test('v16 contrast and motion '+p.name+' '+r.path,async({page})=>{
 await ready(page,p,r.path);const data=await contrast(page),key=p.name+'-'+String(i+1).padStart(2,'0');
 save('contrast',key,{key,path:r.path,...data});expect(data.observations.length).toBeGreaterThan(0);expect(data.motion.preference).toBe(true);expect(data.motion.activeAnimations).toBe(0);
 // Uncertain backgrounds and contrast findings remain explicit review records, not silent passes.
});
async function capture(page,key,selector,action){
 fs.mkdirSync(out+'/screenshots',{recursive:true});
 const opt={fullPage:true,animations:'disabled',caret:'hide',scale:'css'};
 const region={animations:'disabled',caret:'hide',scale:'css'};
 const before=await page.screenshot(opt);const pb=await page.locator(selector).screenshot(region);await action();
 await page.mouse.move(0,0);
 const after=await page.screenshot(opt);const pa=await page.locator(selector).screenshot(region);
 for(const [suffix,buf] of Object.entries({before,after,'protected-before':pb,'protected-after':pa}))fs.writeFileSync(out+'/screenshots/'+key+'-'+suffix+'.png',buf);
 expect(sha(before)).not.toBe(sha(after));
 save('states',key,{key,protectedSelector:selector,captures:{before:sha(before),after:sha(after)},targetGeometry:await targets(page)});
}
for(const p of profiles){
 test('v16 tab state '+p.name,async({page})=>{await ready(page,p,'/');await capture(page,p.name+'-tabs','header',async()=>{await page.getByRole('tab',{name:'Ordering'}).click();await expect(page.getByRole('tabpanel')).toContainText('direct ordering')})});
 test('v16 currency state '+p.name,async({page})=>{await ready(page,p,'/pricing');await capture(page,p.name+'-currency','header',async()=>{await page.getByRole('button',{name:'CAD'}).click();await expect(page.getByRole('button',{name:'CAD'})).toHaveAttribute('aria-pressed','true')})});
 test('v16 lookup state '+p.name,async({page})=>{await ready(page,p,'/');await capture(page,p.name+'-lookup','header',async()=>{await page.getByLabel('Restaurant name').fill('Synthetic example');await page.getByRole('button',{name:'Check availability'}).click();await expect(page.getByRole('status')).toContainText('not connected')})});
 test('v16 keyboard focus '+p.name,async({page})=>{
  await ready(page,p,'/');const steps=[];
  await capture(page,p.name+'-focus','footer',async()=>{await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();const state=await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e),r=e.getBoundingClientRect();return {name:e.textContent,outline:s.outlineStyle,width:s.outlineWidth,color:s.outlineColor,top:r.top,bottom:r.bottom,viewport:innerHeight}});steps.push(state);expect(state.outline).toBe('solid');expect(parseFloat(state.width)).toBeGreaterThanOrEqual(2);expect(state.top).toBeGreaterThanOrEqual(0);expect(state.bottom).toBeLessThanOrEqual(state.viewport)});
  const tab=page.getByRole('tab',{name:'Discovery'});await tab.focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:'Ordering'})).toBeFocused();await page.keyboard.press('End');await expect(page.getByRole('tab',{name:'Mobile'})).toBeFocused();await page.keyboard.press('Home');await expect(tab).toBeFocused();
  steps.push({name:'Tab roving focus',keys:['ArrowRight','End','Home'],status:'PASS'});
  save('keyboard',p.name,{key:p.name,steps,manualAudit:'HOLD'});
 });
}
for(const p of profiles.filter(x=>x.name!=='desktop'))test('v16 expanded menu '+p.name,async({page})=>{await ready(page,p,'/');const menu=page.getByRole('button',{name:'Menu'});await capture(page,p.name+'-menu','footer',async()=>{await menu.click();await expect(menu).toHaveAttribute('aria-expanded','true');await expect(page.getByRole('navigation',{name:'Main navigation'})).toBeVisible()});await menu.focus();await page.keyboard.press('Escape');await expect(menu).toHaveAttribute('aria-expanded','false');await expect(menu).toBeFocused()});
for(const [i,r] of routes.entries())test('v16 stress '+r.path,async({page})=>{const rows=[];for(const width of [320,360,700,1100,1920]){await ready(page,{width,height:900},r.path);const row=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth,heading:document.querySelector('h1').textContent}));rows.push({...row,path:r.path});}save('stress',String(i+1).padStart(2,'0'),{path:r.path,rows});expect(rows.filter(x=>x.overflow)).toEqual([])});
