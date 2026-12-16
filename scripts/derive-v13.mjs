import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
function derive(inv,matrix,graph,summary){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const ids=x=>[...new Set(x)].sort();
 const intersect=(a,b)=>a.filter(x=>b.includes(x));
 const union=(a,b)=>ids([...a,...b]);
 const routes=matrix.routes, nodes=new Map(graph.nodes.map(n=>[n.id,n]));
 const confirmed=new Map(routes.map(p=>[p.path,p]));
 check(inv.paths.length===175&&new Set(inv.paths).size===175,"paths");
 check(routes.length===8&&routes.every(p=>p.httpStatus===200&&inv.paths.includes(p.path)),"eight verified");
 check(graph.nodes.length===58&&graph.edges.length===144&&nodes.size===58,"graph");
 check(routes.reduce((n,r)=>n+r.refs.length,0)===120,"direct refs");
 check(graph.edges.filter(e=>e.kind==="LEXICAL_CANDIDATE").length===24,"lexical refs");
 check(summary.counts.marketing200===17&&summary.counts.astro200===18,"families");
 check(routes.every(p=>p.refs.every(r=>nodes.get(r.resourceId)?.url===r.url&&nodes.get(r.resourceId)?.status===r.status)),"resource joins");
 const groupRules=[
 ["HOME",["/"]],["BLOG_INDEX",["/blog"]],["CASE_STUDY_INDEX",["/case-studies"]],
 ["PRICING",["/pricing","/ca/pricing"]],["CONVERSION",["/demo","/funnel-demo-requested","/partner-request"]],
 ["PRODUCT",["/how-owner-works","/agent","/ai-phone-ordering","/automatic-marketing","/branded-apps","/catering","/delivery","/email-sms-marketing","/kitchen-tablet","/listings-management","/loyalty-rewards","/marketplace-integrations","/mobile","/online-menu","/online-ordering","/pos","/pos-integrations","/push-notifications","/reporting-analytics","/restaurant-seo","/restaurant-website-ai","/reviews","/reviews-engine","/smart-upsells"]],
 ["COMPANY",["/builders-wanted","/careers","/givefront-joins-owner","/leadership","/our-story","/press"]],
 ["LEGAL_POLICY",["/accessibility","/copyright-policy","/disclaimer","/platform-terms","/pos-subscription-fee-waiver-terms","/privacy-policy","/restaurant-participation-agreement","/website-terms"]],
 ["PARTNER",["/owner-affiliate","/partner-with-owner"]],
 ["SUPPORT",["/support"]],["OPAQUE",["/b","/c","/d"]]];
 const prefixRules=[["BLOG_ARTICLE","/blog/"],["BLOG_AUTHOR","/blog-author/"],["BLOG_CATEGORY","/blog-category/"],["CASE_STUDY_DETAIL","/case-studies/"],["CUSTOMER_STORY","/customer-stories/"],["INFRASTRUCTURE","/cdn-cgi/"]];
 const taxonomy=inv.paths.map((path,i)=>{const p=confirmed.get(path);const exact=groupRules.find(([k,v])=>v.includes(path));const pref=prefixRules.find(([k,v])=>path.startsWith(v));const family=exact?.[0]??pref?.[0]??"UNCLASSIFIED";return {id:`PATH-${String(i+1).padStart(3,"0")}`,path,family,classificationStatus:family==="OPAQUE"||family==="UNCLASSIFIED"?"HOLD":"INFERRED",classificationBasis:exact?"EXACT_PATH_RULE":pref?`PREFIX:${pref[1]}`:"NO_RULE",discoveryStatus:"CONFIRMED",httpStatus:p?.httpStatus??null,httpEvidenceStatus:p?"CONFIRMED":"HOLD",sourcePointer:`/paths/${i}`,pageId:p?.id??null,resourceEvidence:p?"HISTORICAL_DIRECT_REFERENCES":"HOLD",templateIdentity:"HOLD"}});
 const familyCounts=Object.fromEntries(ids(taxonomy.map(t=>t.family)).map(k=>[k,taxonomy.filter(t=>t.family===k).length]));
 check(Object.values(familyCounts).reduce((s,n)=>s+n,0)===175,"taxonomy coverage");
 const sets=routes.map(p=>({path:p.path,id:p.id,all:ids(p.refs.map(x=>x.resourceId)),fetched:ids(p.refs.filter(x=>x.status===200).map(x=>x.resourceId))}));
 const marketing=sets.filter(p=>p.path!=="/demo");
 const common=(s,k)=>s.map(p=>p[k]).reduce(intersect);
 const signatures=k=>{const clusters=[];for(const p of sets){let c=clusters.find(x=>JSON.stringify(x.resourceIds)===JSON.stringify(p[k]));if(!c){c={id:`${k==="all"?"ALL":"HTTP"}-${clusters.length+1}`,resourceIds:p[k],paths:[],status:"CONFIRMED_SET_EQUALITY",templateIdentity:"HOLD"};clusters.push(c)}c.paths.push(p.path)}return clusters};
 const allClusters=signatures("all"),httpClusters=signatures("fetched");
 const shared={marketingAll:common(marketing,"all"),marketingHttp200:common(marketing,"fetched"),allPages:common(sets,"all"),allPagesHttp200:common(sets,"fetched")};
 check(shared.marketingAll.length===13&&shared.marketingHttp200.length===5&&shared.allPages.length===1&&shared.allPagesHttp200.length===0,"intersection baseline");
 const pairRows=sets.flatMap(a=>sets.map(b=>{const both=intersect(a.all,b.all),http=intersect(a.fetched,b.fetched);return {a:a.path,b:b.path,allIntersection:both,allUnionCount:union(a.all,b.all).length,http200Intersection:http,http200UnionCount:union(a.fetched,b.fetched).length,status:"CONFIRMED_METADATA",runtimeSharing:"HOLD"}}));
 const ratio=(n,d)=>d?Number((n/d).toFixed(6)):null;
 const similarity=pairRows.map(p=>({a:p.a,b:p.b,allJaccard:ratio(p.allIntersection.length,p.allUnionCount),http200Jaccard:ratio(p.http200Intersection.length,p.http200UnionCount),status:"CONFIRMED_SET_SIMILARITY",visualSimilarity:"HOLD"}));
 check(pairRows.length===64&&similarity.filter(x=>x.a===x.b).every(x=>x.allJaccard===1&&x.http200Jaccard===1),"matrix diagonal");
 check(similarity.every(x=>similarity.some(y=>y.a===x.b&&y.b===x.a&&y.allJaccard===x.allJaccard&&y.http200Jaccard===x.http200Jaccard)),"matrix symmetry");
 const prevalence=ids(sets.flatMap(p=>p.all)).map(id=>({id,url:nodes.get(id).url,status:nodes.get(id).status,paths:sets.filter(p=>p.all.includes(id)).map(p=>p.path),routeCount:sets.filter(p=>p.all.includes(id)).length}));
 const boundaries=[
 ["BND-01","Marketing shared shell",marketing.map(x=>x.path),shared.marketingHttp200,"INFERRED","Common fetched asset membership; no original component identity","Authorized DOM/layout and navigation behavior captures"],
 ["BND-02","Home and how-it-works resource overlap",["/","/how-owner-works"],intersect(sets[0].fetched,sets[2].fetched),"INFERRED","Common asset IDs do not prove shared UI","Authorized section geometry and component state captures"],
 ["BND-03","Marketing information family",["/pricing","/restaurant-website-ai","/restaurant-seo","/case-studies","/blog"],sets[1].fetched,"INFERRED","Equal HTTP 200 resource set; content layouts may differ","Independent page-level section inventories"],
 ["BND-04","Demo application isolation",["/demo"],sets.find(x=>x.path==="/demo").fetched,"INFERRED","Different namespace and no shared HTTP 200 assets with marketing","Authorized hydration/runtime and navigation captures"],
 ["BND-05","Editorial detail templates",taxonomy.filter(x=>["BLOG_ARTICLE","BLOG_AUTHOR","BLOG_CATEGORY","CASE_STUDY_DETAIL","CUSTOMER_STORY"].includes(x.family)).map(x=>x.path),[],"HOLD","URL patterns only","HTTP evidence and authorized representative page captures"],
 ["BND-06","Shared consent reference",sets.map(x=>x.path),shared.allPages,"INFERRED","Reference only; no fetched body or consent behavior","Consent-state contract and permitted integration evidence"]
 ].map(([id,name,paths,resourceIds,status,basis,gate])=>({id,name,paths,resourceIds,status,basis,gate,originalComponent:"HOLD"}));
 const integrationRules=[
 ["INT-01","Consent/privacy",["EXT-001","RES-023"],"Consent state and provider configuration unavailable"],
 ["INT-02","Monitoring/analytics",["RES-001","RES-022","RES-024","RES-020","RES-021"],"No event schema; two targets HTTP 404"],
 ["INT-03","Marketing forms and input formatting",["EXT-009","EXT-010","EXT-011"],"No form schema or verified submission"],
 ["INT-04","Motion and UI libraries",["RES-012","RES-013","EXT-002","EXT-003","EXT-004","EXT-005","EXT-006","EXT-007","EXT-008"],"No execution/animation target evidence"],
 ["INT-05","Video embed",["EXT-012"],"No playback configuration"],
 ["INT-06","Maps reference",["EXT-013"],"No maps API configuration; no key retained"],
 ["INT-07","Demo communications",["RES-026"],"No Intercom behavior or credentials"],
 ["INT-08","Demo application configuration",["RES-025","RES-028","RES-029","RES-030","RES-031","RES-032","RES-033","RES-036"],"Filename-level evidence only; no data contracts"],
 ["INT-09","Opaque/support resources",["RES-002","RES-003"],"Opaque resource purpose not inferred; email decode filename only"],
 ["INT-10","Demo build entry/runtime candidates",["RES-018","RES-019","RES-027","RES-034","RES-035","RES-037"],"No hydration/import graph proven"]];
 const integrations=integrationRules.map(([id,name,resourceIds,limit])=>({id,name,classificationStatus:"INFERRED",referenceEvidence:"CONFIRMED",runtimeStatus:"HOLD",resources:resourceIds.map(x=>({id:x,url:nodes.get(x).url,httpStatus:nodes.get(x).status,directPaths:sets.filter(p=>p.all.includes(x)).map(p=>p.path)})),limit,localPolicy:"NO_LIVE_NETWORK_INTEGRATION; OFFLINE_STUB_OR_DISABLED_UNTIL_AUTHORIZED"}));
 check(new Set(integrations.flatMap(x=>x.resources.map(r=>r.id))).size===integrations.reduce((n,x)=>n+x.resources.length,0),"integration IDs nonoverlap");
 const pages=routes.map(p=>({path:p.path,observedPageId:p.id,existingLocalFile:p.path==="/"?"src/pages/Home.jsx":p.path==="/pricing"?"src/pages/Pricing.jsx":p.path==="/demo"?"src/pages/Demo.jsx":"src/pages/Info.jsx",existingStatus:"CONFIRMED_LOCAL",proposedBoundary:p.path==="/demo"?"BND-04":p.path==="/"||p.path==="/how-owner-works"?"BND-02":"BND-03",proposedStatus:"INFERRED",originalParity:"HOLD"}));
 const blueprint={status:"PROPOSED_INDEPENDENT_ARCHITECTURE",notOriginalSource:true,existingRouteMappings:pages,proposedLayers:[
 {name:"Route registry and discovery catalog",path:"src/config/",status:"INFERRED",rule:"Keep 167 discovered-only paths in evidence; do not register automatically"},
 {name:"Marketing layout and content templates",path:"src/components/layout/ and src/pages/",status:"INFERRED",rule:"Separate data, layout and interaction; validate shared shell independently"},
 {name:"Demo route boundary",path:"src/features/demo/",status:"INFERRED",rule:"Isolated local feature; preserve current Demo placeholder until contracts exist"},
 {name:"Integration adapters",path:"src/services/",status:"INFERRED",rule:"Offline fixtures; no live external API or copied keys"},
 {name:"Motion and design tokens",path:"src/styles/ and src/components/",status:"INFERRED",rule:"Implement only authorized evidence; keep reduced-motion/accessibility"},
 {name:"Evidence and tests",path:"evidence/ and tests/",status:"INFERRED",rule:"Keep original captures and local test oracle separated"}],acceptancePolicy:{originalSource:"HOLD",liveIntegration:"HOLD",publicDeployment:"NOT_RUN",promoteOnlyWith:"Authorized evidence, matching tests and explicit acceptance"}};
 const backlog=[
 ["WP-01","P0","Verify route catalog and distinguish infrastructure/opaque paths",[],["BND-05"],"All discovered paths have provenance; no HTTP promotion absent evidence"],
 ["WP-02","P0","Define marketing shared shell capture protocol",["WP-01"],["BND-01"],"Authorized DOM, responsive geometry and navigation fixtures"],
 ["WP-03","P0","Define independent demo boundary capture protocol",["WP-01"],["BND-04"],"Authorized local/demo fixtures; no live submissions"],
 ["WP-04","P0","Establish authorized source and media rights gate",[],[],"Document permission or independent replacement; no proprietary imports"],
 ["WP-05","P1","Compare home and how-it-works layouts",["WP-02","WP-04"],["BND-02"],"Separate authorized captures, geometry and state checks"],
 ["WP-06","P1","Compare five marketing information pages",["WP-02","WP-04"],["BND-03"],"Page-specific section and navigation tests"],
 ["WP-07","P1","Sample editorial and story detail templates",["WP-01","WP-04"],["BND-05"],"Representative authorized HTTP/capture evidence per family"],
 ["WP-08","P1","Model local integration contracts",["WP-03","WP-04"],["BND-06"],"Synthetic typed fixtures; reject live requests; provider runtime remains HOLD"],
 ["WP-09","P1","Create visual and motion acceptance protocol",["WP-05","WP-06"],[],"Independent captures and reduced-motion checks; no claimed parity"],
 ["WP-10","P2","Implement evidence-supported route/template changes",["WP-05","WP-06","WP-07","WP-08","WP-09"],[],"All existing tests plus new targeted regression; no unverified routes"]];
 const tasks=backlog.map(([id,priority,title,dependsOn,boundaryIds,acceptance])=>({id,priority,title,dependsOn,boundaryIds,acceptance,status:"HOLD_PENDING_EVIDENCE",execution:"NOT_RUN"}));
 check(tasks.every((t,i)=>t.dependsOn.every(d=>tasks.slice(0,i).some(x=>x.id===d))),"backlog DAG");
 return {
 "route-taxonomy.json":{scope:"175_DISCOVERED_PATHS",classificationRules:{exact:groupRules,prefix:prefixRules},familyCounts,http200:8,unverified:167,rows:taxonomy},
 "page-family-clusters.json":{pathFamilies:Object.entries(familyCounts).map(([family,count])=>({family,count,status:"INFERRED_PATH_TAXONOMY",paths:taxonomy.filter(x=>x.family===family).map(x=>x.path)})),exactDirectResourceClusters:allClusters,exactHttp200ResourceClusters:httpClusters,limit:"Asset equality is not template equality"},
 "shared-resource-intersection-matrix.json":{scope:"8_HTTP_VERIFIED_PAGES",shared,prevalence,pairs:pairRows,uniqueUnorderedPairs:28,orderedCells:64},
 "route-similarity-matrix.json":{metric:"Jaccard = intersection/union; null if empty union; rounded to six decimal places",scope:"8_HTTP_VERIFIED_PAGES",rows:similarity,unknownPaths:167,unknownPathSimilarity:"HOLD"},
 "component-boundary-hypotheses.json":{rows:boundaries,limit:"No original component names or implementations recovered"},
 "integration-boundaries.json":{rows:integrations,limit:"Reference or filename evidence only; no external runtime executed"},
 "reconstruction-blueprint.json":blueprint,
 "prioritized-recovery-backlog.json":{rows:tasks,priorityCounts:Object.fromEntries(["P0","P1","P2"].map(k=>[k,tasks.filter(t=>t.priority===k).length])),dependencyEdges:tasks.reduce((n,x)=>n+x.dependsOn.length,0),executionAuthorized:false}
 };
}
const pinned={
  "evidence/route-inventory-v11.json": "7582451ea57a81f63e0e0edd6c307809dc8a9261",
  "evidence/v12/astro-inventory.json": "fae7f0d56819c953ec504945577037bfa53953ad",
  "evidence/v12/dependency-graph.json": "0d86341cb884f778b67425b67d8edb8e8893708f",
  "evidence/v12/framework-evidence.json": "857577ee67a74a9767f6859ab70235f738c95cf6",
  "evidence/v12/recovery-feasibility.json": "7a7defdef21d15aa7fbafab068f33f4b9671dfee",
  "evidence/v12/route-resource-matrix.json": "166a7e82f94c9aa1d96a52e9ce9ae96dd5454907",
  "evidence/v12/source-map-register.json": "1907de8d716504f6f158f4a48405a53cd56ee23b",
  "evidence/v12/summary.json": "2b3f03682a24125177382362657e56b083edd511",
  "evidence/v12/webflow-webpack-inventory.json": "9186fcf50a0744e6613715137b5aa3757b5a2ddb",
  "evidence/public-audit-v1.json": "81db0b799621618a5c6c0754b8154485d87ffba6",
  "package-lock.json": "6ebd2d8b93ea4981a53ae7b16a8b7fda20a51707"
};
for(const [p,h] of Object.entries(pinned)){const b=fs.readFileSync(p);assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p);}
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('package-lock.json')).digest('hex'),'75e8ac182baeff2020a2ebdd4f5e6f5bc4755e7f1d0d2bf2a11edd338ac447ad');
const inputs=["evidence/route-inventory-v11.json","evidence/v12/route-resource-matrix.json","evidence/v12/dependency-graph.json","evidence/v12/summary.json"];
const out=derive(...inputs.map(p=>JSON.parse(fs.readFileSync(p,'utf8'))));
const dir='evidence/v13';if(process.argv.includes('--write'))fs.mkdirSync(dir,{recursive:true});
for(const [p,data] of Object.entries(out)){const expected=JSON.stringify(data,null,2)+'\n';const dest=dir+'/'+p;if(process.argv.includes('--write'))fs.writeFileSync(dest,expected);else assert.equal(fs.readFileSync(dest,'utf8'),expected,dest);}
console.log('V1.3 OFFLINE EVIDENCE PASS',JSON.stringify({paths:out['route-taxonomy.json'].rows.length,families:out['route-taxonomy.json'].familyCounts,matrices:64,registers:8,backlog:out['prioritized-recovery-backlog.json'].rows.length}));
