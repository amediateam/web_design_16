import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
function derive(a,routeInventory){
 const require=(v,m)=>{if(!v)throw new Error(m)};
 const unique=xs=>[...new Set(xs)];
 const path=u=>u.replace(/^https?:\/\/[^/]+/,"")||"/";
 const leaf=u=>u.split("/").pop();
 const family=u=>u.includes("/_astro/")?"ASTRO_NAMESPACE":/\/js\/webflow\./.test(u)?"WEBFLOW_WEBPACK_FILENAME":/\.webflow\.shared\./.test(u)?"WEBFLOW_SHARED_CSS":u.includes("/gsap/")?"MOTION_LIBRARY_URL":"OTHER";
 const resources=a.resources.map((r,i)=>({id:`RES-${String(i+1).padStart(3,"0")}`,url:r.url,filename:leaf(r.url),family:family(r.url),status:r.status??null,state:r.state,bytes:r.bytes??null,sha256:r.sha256??null,markers:r.lexical_markers??null,sourcePointer:`/resources/${i}`,directRoutes:a.pages.filter(p=>[...p.scripts,...p.styles].includes(r.url)).map(p=>path(p.url)),maps:a.maps.flatMap((m,j)=>m.discovery.some(d=>d.from===r.url)?[{pointer:`/maps/${j}`,url:m.url,status:m.status??null,state:m.state,method:m.discovery.filter(d=>d.from===r.url).map(d=>d.method)}]:[]),internalModules:"HOLD",roleEvidence:"FILENAME_OR_LEXICAL_MARKERS_ONLY"}));
 const by=new Map(resources.map(r=>[r.url,r]));
 require(by.size===37,"37 distinct resources");
 const astro=resources.filter(r=>r.family==="ASTRO_NAMESPACE");
 const marketing=resources.filter(r=>r.status===200&&r.family!=="ASTRO_NAMESPACE");
 const webpack=resources.filter(r=>r.markers?.webpack);
 const references=unique(a.pages.flatMap(p=>[...p.scripts,...p.styles]));
 const external=references.filter(u=>!by.has(u)).map((url,i)=>({id:`EXT-${String(i+1).padStart(3,"0")}`,url,status:null,state:"NOT_FETCHED_IN_AUDIT",family:"EXTERNAL_REFERENCE"}));
 const nodes=[...resources.map(({id,url,status,state,family})=>({id,url,status,state,family})),...external];
 const allBy=new Map(nodes.map(n=>[n.url,n]));
 const routes=a.pages.map((p,i)=>({id:`PAGE-${i+1}`,path:path(p.url),url:p.url,httpStatus:p.status,sourcePointer:`/pages/${i}`,htmlMarkers:p.html_markers??null,lexicalMarkers:p.lexical_markers??null,inlineScriptCount:p.inline_script_count,refs:[...p.scripts.map((u,j)=>({url:u,kind:"SCRIPT_OR_MODULEPRELOAD",sourcePointer:`/pages/${i}/scripts/${j}`})),...p.styles.map((u,j)=>({url:u,kind:"STYLESHEET",sourcePointer:`/pages/${i}/styles/${j}`}))].map(x=>({...x,resourceId:allBy.get(x.url).id,status:allBy.get(x.url).status})),uniqueRefCount:unique([...p.scripts,...p.styles]).length}));
 const lexical=a.resources.flatMap((r,i)=>(r.lexical_dependency_candidates??[]).map((u,j)=>({from:by.get(r.url).id,to:allBy.get(u)?.id??null,targetUrl:u,kind:"LEXICAL_CANDIDATE",targetStatus:allBy.get(u)?.status??null,sourcePointer:`/resources/${i}/lexical_dependency_candidates/${j}`,runtimeImport:"HOLD"})));
 require(lexical.every(e=>e.to),"all lexical targets represented");
 const direct=routes.flatMap(p=>p.refs.map(x=>({from:p.id,to:x.resourceId,kind:x.kind,sourcePointer:x.sourcePointer})));
 const reachable=route=>{const seen=new Set(route.refs.map(x=>x.resourceId));const queue=[...seen];while(queue.length){const n=queue.shift();for(const e of lexical.filter(e=>e.from===n)){if(!seen.has(e.to)){seen.add(e.to);queue.push(e.to)}}}return [...seen].sort()};
 const matrix=routes.map(p=>({...p,directHttp200:p.refs.filter(x=>x.status===200).length,directUnfetched:p.refs.filter(x=>x.status===null).length,lexicallyReachableResourceIds:reachable(p),reachabilityMeaning:"STATIC_CANDIDATE_CLOSURE_NOT_RUNTIME"}));
 const maps=a.maps.map((m,i)=>({id:`MAP-${i+1}`,url:m.url,status:m.status??null,state:m.state,discovery:m.discovery,sourcePointer:`/maps/${i}`,recovery:"HOLD"}));
 const counts={pages:routes.length,http200Pages:routes.filter(p=>p.httpStatus===200).length,webflowPages:routes.filter(p=>p.htmlMarkers?.["data-wf-site"]&&p.htmlMarkers?.["data-wf-page"]).length,resources:resources.length,http200Resources:resources.filter(r=>r.status===200).length,http404Resources:resources.filter(r=>r.status===404).length,marketing200:marketing.length,astro200:astro.filter(r=>r.status===200).length,webpackMarkers:webpack.length,directUnique:references.length,externalUnfetched:external.length,directEdges:direct.length,direct200:matrix.reduce((s,r)=>s+r.directHttp200,0),inlineScripts:routes.reduce((s,r)=>s+r.inlineScriptCount,0),lexicalEdges:lexical.length,lexicalTargets:unique(lexical.map(e=>e.to)).length,lexical200:lexical.filter(e=>e.targetStatus===200).length,lexical404:lexical.filter(e=>e.targetStatus===404).length,astroLexicalEdges:lexical.filter(e=>astro.some(r=>r.id===e.from)).length,paths:routeInventory.paths.length,mapCandidates:maps.length,map508:maps.filter(m=>m.status===508).length,map403:maps.filter(m=>m.status===403).length,map404:maps.filter(m=>m.status===404).length,mapSkipped:maps.filter(m=>m.status===null).length,validMaps:a.maps.filter(m=>m.map_state==="VALID_V3_HEADER").length};
 const expected={pages:8,http200Pages:8,webflowPages:7,resources:37,http200Resources:35,http404Resources:2,marketing200:17,astro200:18,webpackMarkers:11,directUnique:32,externalUnfetched:13,directEdges:120,direct200:57,inlineScripts:142,lexicalEdges:24,lexicalTargets:18,lexical200:22,lexical404:2,astroLexicalEdges:22,paths:175,mapCandidates:34,map508:18,map403:1,map404:1,mapSkipped:14,validMaps:0};
 for(const k in expected)require(counts[k]===expected[k],`${k}: ${counts[k]} != ${expected[k]}`);
 require(JSON.stringify(routeInventory.paths)===JSON.stringify(a.discovered_routes.filter(Boolean)),"route list exact");
 require(resources.filter(r=>r.status===200).every(r=>/^[a-f0-9]{64}$/.test(r.sha256)),"resource SHA256 provenance");
 const framework=[
 {claim:"Webflow marketing HTML",status:"CONFIRMED_MARKERS",evidence:routes.filter(p=>p.htmlMarkers?.["data-wf-site"]&&p.htmlMarkers?.["data-wf-page"]).map(p=>p.sourcePointer),limit:"HTML markers, not source project"},
 {claim:"Webpack marketing build",status:"CONFIRMED_LEXICAL_MARKERS",evidence:webpack.map(r=>r.sourcePointer),limit:"No internal module IDs or import graph"},
 {claim:"Astro demo build namespace",status:"STRONG_FILENAME_EVIDENCE",evidence:astro.map(r=>r.sourcePointer),limit:"No runtime or Astro source verified"},
 ...["React","Vite","Next.js"].map((name,i)=>({claim:name,status:i===2?"NOT_OBSERVED_IN_SCOPE":"HOLD",evidence:resources.filter(r=>r.markers?.[["react","vite","next"][i]]).map(r=>r.sourcePointer),filenameEvidence:name==="React"?astro.filter(r=>r.filename.startsWith("react.")).map(r=>r.sourcePointer):[],limit:"Absence of lexical marker does not prove absence of framework"})),
 {claim:"GSAP and ScrollTrigger 3.15.0",status:"HTTP_200_VERSIONED_URL",evidence:resources.filter(r=>r.family==="MOTION_LIBRARY_URL").map(r=>r.sourcePointer),limit:"No animation targets or runtime timelines"},
 {claim:"React Router / hydration / lazy loading",status:"HOLD",evidence:[],limit:"Not observable in retained metadata"}];
 const feasibility=[
 ["Public route inventory","PASS_METADATA","175 discovered; only 8 HTTP verified","Do not auto-promote paths"],
 ["Marketing asset membership","PASS_METADATA","17 fetched; 11 Webpack markers","No internal module names"],
 ["Demo asset membership","PASS_METADATA","18 Astro-named resources","No Astro component source"],
 ["Direct page associations","PASS_METADATA","120 recorded refs","Not proof of execution"],
 ["Lexical graph","PASS_CANDIDATES_ONLY","24 edges; 2 missing targets","No AST/import or runtime claim"],
 ["Source map recovery","HOLD","34 candidates; 0 valid","No retries on blocked scope"],
 ["Exact original module architecture","HOLD","Only asset-level metadata","Authorized build/source needed"],
 ["UI and motion parity","HOLD","No geometry or timeline evidence","Authorized reference captures needed"],
 ["API contracts and data flow","HOLD","No request/response evidence","Authorized fixtures/docs needed"],
 ["Third party source and media","HOLD","Rights not established","No import"],
 ["Local React/Vite prototype","HISTORICAL_PASS","31/31 prior tests","New CI required"]];
 return {"webflow-webpack-inventory.json":{scope:"MARKETING_ASSET_LEVEL",resources:marketing,webpackIds:webpack.map(r=>r.id),externalRefs:external.filter(e=>routes.some(p=>p.path!=="/demo"&&p.refs.some(x=>x.url===e.url)))},
 "astro-inventory.json":{scope:"ASTRO_ASSET_LEVEL",resources:astro,directIds:astro.filter(r=>r.directRoutes.length).map(r=>r.id),candidateOnlyIds:astro.filter(r=>!r.directRoutes.length).map(r=>r.id),externalRefs:external.filter(e=>routes.some(p=>p.path==="/demo"&&p.refs.some(x=>x.url===e.url)))},
 "route-resource-matrix.json":{routes:matrix,discoveredPathCount:routeInventory.paths.length,additionalPathStatus:"DISCOVERED_NOT_HTTP_VERIFIED"},
 "framework-evidence.json":{claims:framework},
 "dependency-graph.json":{nodes:[...routes.map(({id,url,httpStatus})=>({id,url,status:httpStatus,family:"PAGE"})),...nodes],edges:[...direct,...lexical],runtimeGraph:"HOLD"},
 "recovery-feasibility.json":{rows:feasibility.map(([area,status,evidence,next])=>({area,status,evidence,next}))},
 "source-map-register.json":{maps,valid:counts.validMaps,scope:"HISTORICAL_ONLY"},
 "summary.json":{counts,originalRuntime:"HOLD",sourceRecovery:"HOLD",newOriginRequests:0,sourceBodiesImported:0,deployed:false}};
}
const audit='evidence/public-audit-v1.json', lock='package-lock.json';
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(digest(audit),'91d03eb343328f71b953bc17dedb1681ce1eadda5e6252ddbe2a2ade3270042a');
assert.equal(digest(lock),'75e8ac182baeff2020a2ebdd4f5e6f5bc4755e7f1d0d2bf2a11edd338ac447ad');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const output=derive(read(audit),read('evidence/route-inventory-v11.json'));
const dir='evidence/v12';
if(process.argv.includes('--write'))fs.mkdirSync(dir,{recursive:true});
for(const [file,data] of Object.entries(output)){const expected=JSON.stringify(data,null,2)+'\n';const p=dir+'/'+file;if(process.argv.includes('--write'))fs.writeFileSync(p,expected);else assert.equal(fs.readFileSync(p,'utf8'),expected,p+' differs from derivation');}
console.log('V1.2 OFFLINE EVIDENCE PASS', JSON.stringify(output['summary.json'].counts));
