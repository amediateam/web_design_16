import json,gzip,hashlib,statistics,collections,math
from pathlib import Path
out=Path('deep-v182')
def read(p):return json.loads(p.read_text())
def write(n,v):(out/n).write_text(json.dumps(v,indent=2,sort_keys=True)+'\n')
def sha(b):return hashlib.sha256(b).hexdigest()
def stats(a):
 a=list(a);return dict(n=len(a),min=min(a),median=statistics.median(a),max=max(a)) if a else dict(n=0)
def cls(entries):
 first=last=None;score=best=0
 for e in sorted((e for e in entries if not e['hadRecentInput']),key=lambda e:e['startTime']):
  t=e['startTime']
  if last is not None and t-last<1000 and t-first<5000:score+=e['value']
  else:first=t;score=e['value']
  last=t;best=max(best,score)
 return best
def check(x):
 assert math.isclose(cls(x['shifts']),x['cls'],abs_tol=1e-12)
 assert sha((out/'screenshots'/x['png']['file']).read_bytes())==x['png']['sha256']
def dom(adj,weights):
 # Cooper-Harvey-Kennedy iterative immediate dominators on reachable directed graph.
 n=len(adj);seen=bytearray(n);seen[0]=1;post=[];stack=[(0,iter(adj[0]))]
 while stack:
  u,it=stack[-1]
  try:v=next(it)
  except StopIteration:post.append(u);stack.pop();continue
  if not seen[v]:seen[v]=1;stack.append((v,iter(adj[v])))
 rpo=post[::-1];rank={v:i for i,v in enumerate(rpo)};pred=[[] for _ in range(n)]
 for u in rpo:
  for v in adj[u]:
   if seen[v]:pred[v].append(u)
 idom=[-1]*n;idom[0]=0
 def intersect(a,b):
  while a!=b:
   while rank[a]>rank[b]:a=idom[a]
   while rank[b]>rank[a]:b=idom[b]
  return a
 changes=True;passes=0
 while changes:
  changes=False;passes+=1
  for v in rpo[1:]:
   incoming=[u for u in pred[v] if idom[u]!=-1]
   if not incoming:continue
   d=incoming[0]
   for u in incoming[1:]:d=intersect(d,u)
   if idom[v]!=d:idom[v]=d;changes=True
  assert passes<1000,'dominator convergence'
 retained=list(weights)
 for v in reversed(rpo[1:]):
  assert idom[v]>=0 and rank[idom[v]]<rank[v]
  retained[idom[v]]+=retained[v]
 assert retained[0]==sum(weights[v] for v in rpo)
 return idom,retained,rpo,passes
assert dom([[1,2],[3],[3],[]],[1,2,3,4])[:2]==([0,0,0,0],[10,2,3,4])
assert dom([[1],[2],[]],[1,2,3])[:2]==([0,0,1],[6,5,3])
def snapshot(m):
 gz=(out/'snapshots'/m['file']).read_bytes();assert sha(gz)==m['gzipSha256'];raw=gzip.decompress(gz);assert sha(raw)==m['rawSha256'] and len(raw)==m['rawBytes'];s=json.loads(raw);meta=s['snapshot']['meta'];nf=meta['node_fields'];ef=meta['edge_fields'];ns=len(nf);es=len(ef);nodes=s['nodes'];edges=s['edges'];strings=s['strings'];n=len(nodes)//ns;assert n==s['snapshot']['node_count']
 ni={k:nf.index(k) for k in ['type','name','id','self_size','edge_count']};ei={k:ef.index(k) for k in ['type','to_node']};nt=meta['node_types'][ni['type']];et=meta['edge_types'][ei['type']]
 names=[];types=[];ids=[];weights=[];adj=[];off=0;weak=0
 for i in range(n):
  o=i*ns;types.append(nt[nodes[o+ni['type']]]);names.append(strings[nodes[o+ni['name']]]);ids.append(nodes[o+ni['id']]);weights.append(nodes[o+ni['self_size']]);a=[]
  for j in range(off,off+nodes[o+ni['edge_count']]*es,es):
   if et[edges[j+ei['type']]]=='weak':weak+=1;continue
   a.append(edges[j+ei['to_node']]//ns)
  off+=nodes[o+ni['edge_count']]*es;adj.append(a)
 assert off==len(edges)
 idom,retained,rpo,passes=dom(adj,weights);groups=collections.Counter()
 for i,t in enumerate(types):groups[t]+=weights[i]
 def info(i):return dict(id=ids[i],type=types[i],name=names[i],selfBytes=weights[i],retainedBytes=retained[i])
 top=[dict(node=info(i),immediateDominator=info(idom[i])) for i in sorted(rpo[1:],key=lambda i:retained[i],reverse=True)[:20]]
 code=[dict(node=info(i),immediateDominator=info(idom[i])) for i in sorted((i for i in rpo if types[i]=='code'),key=lambda i:retained[i],reverse=True)[:20]]
 return dict(nodes=n,reachable=len(rpo),unreachable=n-len(rpo),nonWeakEdges=sum(map(len,adj)),weakEdgesExcluded=weak,passes=passes,rootRetainedBytes=retained[0],allSelfBytes=sum(weights),shallowByType=dict(groups),topDominators=top,topCodeDominators=code)
layout=[read(p) for p in sorted((out/'layout').glob('*.json'))];assert len(layout)==36
pairs=[g for g in layout if 'condition' not in g];margins=[g for g in layout if g.get('condition')=='margin'];assert len(pairs)==32 and len(margins)==4
results=[];margin_results=[]
for g in pairs:
 assert len(g['rows'])==5
 for pair in g['rows']:
  c,b=pair['candidate'],pair['control'];check(c);check(b);assert c['png']['sha256']==b['png']['sha256']
 results.append(dict(key=g['key'],path=g['path'],profile=g['profile'],controlCLS=stats(p['control']['cls'] for p in g['rows']),candidateCLS=stats(p['candidate']['cls'] for p in g['rows']),controlDeltaY=stats(p['control']['mainDeltaY'] for p in g['rows']),candidateDeltaY=stats(p['candidate']['mainDeltaY'] for p in g['rows']),controlReadyMs=stats(p['control']['marks']['ready'] for p in g['rows']),candidateReadyMs=stats(p['candidate']['marks']['ready'] for p in g['rows']),pngMatches=5,nonRegression=all(p['candidate']['cls']<=p['control']['cls']+1e-9 for p in g['rows'])))
for g in margins:
 assert len(g['rows'])==5
 for r in g['rows']:check(r)
 reference=next(x for x in pairs if x['path']==g['path'] and x['profile']==g['profile'])
 matches=sum(r['png']['sha256']==reference['rows'][i]['control']['png']['sha256'] for i,r in enumerate(g['rows']));assert matches==5
 margin_results.append(dict(key=g['key'],path=g['path'],profile=g['profile'],cls=stats(r['cls'] for r in g['rows']),deltaY=stats(r['mainDeltaY'] for r in g['rows']),marginTop=[r['fallback']['marginTop'] for r in g['rows']],pngMatches=matches))
write('layout-comparison.json',dict(groups=results,marginOnly=margin_results,scope='Paired settled PNG equality; CLS measured over local bounded window; no universal field claim'))
heap=[read(p) for p in sorted((out/'heap').glob('*.json'))];assert len(heap)==15
analyses=[]
for r in heap:
 assert len(r['snapshots'])==2 and [x['cycle'] for x in r['rows']]==[0,1,5,10,20,40]
 b,a=(snapshot(m) for m in r['snapshots'])
 analyses.append(dict(key=r['key'],mode=r['mode'],heapDeltaBytes=r['rows'][-1]['heapUsedBytes']-r['rows'][0]['heapUsedBytes'],codeShallowDelta=a['shallowByType'].get('code',0)-b['shallowByType'].get('code',0),historyStart=r['rows'][0]['historyLength'],historyEnd=r['rows'][-1]['historyLength'],warm=b,end=a))
 print('V1.8.2 DOMINATOR',r['key'],flush=True)
groups=[]
for mode in ['normal','jitless','idle']:
 a=[x for x in analyses if x['mode']==mode];assert len(a)==5
 groups.append(dict(mode=mode,heapDeltaBytes=stats(x['heapDeltaBytes'] for x in a),codeShallowDelta=stats(x['codeShallowDelta'] for x in a),history=[[x['historyStart'],x['historyEnd']] for x in a]))
write('heap-dominators.json',dict(analyses=analyses,groups=groups,scope='Reachable non-weak graph including shortcut edges; immediate dominator and subtree retained shallow bytes under this graph model, not DevTools-equivalent or leak proof; launch flag not exclusive causal proof'))
summary=dict(layoutGroups=32,marginGroups=4,pairedSamples=160,layoutSamples=340,pairedPngMatches=160,marginPngMatches=20,clsNonRegressionGroups=sum(x['nonRegression'] for x in results),candidateZeroMainDeltaGroups=sum(x['candidateDeltaY']['min']==0 and x['candidateDeltaY']['max']==0 for x in results),heapRuns=15,heapSnapshots=30,heapCheckpoints=90,postWarmTransitions=sum(x['postWarmTransitions'] for x in heap),heapGroups=groups,productionIntegration='HOLD',originalParity='HOLD')
write('summary.json',summary);print('V1.8.2 SUMMARY',json.dumps(summary,sort_keys=True),flush=True)
