"""Analyze actual Chromium heap snapshots and layout records. Strong graph path examples, not full leak proof."""
import json, gzip, hashlib, pathlib, collections, statistics, array, math
from pathlib import Path
out=Path("deep-v181")
def read(p): return json.loads(Path(p).read_text())
def write(n,v): (out/n).write_text(json.dumps(v,indent=2,sort_keys=True)+"\n")
def sha(b): return hashlib.sha256(b).hexdigest()
def stats(a):
    a=list(a)
    return {"n":len(a),"min":min(a),"median":statistics.median(a),"max":max(a)} if a else {"n":0}
def cls(entries):
    result=total=0; first=last=None
    for x in sorted((x for x in entries if not x["hadRecentInput"]),key=lambda x:x["startTime"]):
        t=x["startTime"]
        if last is not None and t-last<1000 and t-first<5000: total+=x["value"]
        else: first=t;total=x["value"]
        last=t;result=max(result,total)
    return result
layout=[read(p) for p in sorted((out/"layout").glob("*.json"))]
assert len(layout)==12 and all(len(x["rows"])==5 for x in layout)
layout_stats=[]; source_counts=collections.Counter(); source_values=collections.Counter()
for g in layout:
    for x in g["rows"]:
        assert math.isclose(cls(x["shifts"]),x["cls"],abs_tol=1e-12)
        assert x["settledPngSha256"]==x["expectedPngSha256"]
        p=out/"screenshots"/(g["key"]+"-"+str(x["run"])+".png")
        assert sha(p.read_bytes())==x["expectedPngSha256"]
        for s in x["shifts"]:
            for source in s["sources"]:
                source_counts[source["region"]]+=1
                source_values[source["region"]]+=s["value"]
    layout_stats.append({"key":g["key"],"profile":g["profile"],"path":g["path"],"condition":g["condition"],"cls":stats(x["cls"] for x in g["rows"]),"shiftSum":stats(x["shiftSum"] for x in g["rows"]),"readyMs":stats(x["marks"]["ready"] for x in g["rows"]),"readyFrameMs":stats(x["marks"]["readyFrame"] for x in g["rows"]),"fallbackMs":stats(x["marks"]["fallback"] for x in g["rows"] if "fallback" in x["marks"]),"fallbackDurationMs":stats(x["marks"]["ready"]-x["marks"]["fallback"] for x in g["rows"] if "fallback" in x["marks"]),"sourceRegions":dict(collections.Counter(s["region"] for x in g["rows"] for e in x["shifts"] for s in e["sources"])),"settledPngMatches":5})
def load_snapshot(meta):
    b=(out/"heap-snapshots"/meta["file"]).read_bytes(); assert sha(b)==meta["gzipSha256"]
    raw=gzip.decompress(b);assert len(raw)==meta["rawBytes"] and sha(raw)==meta["rawSha256"]
    return json.loads(raw)
def graph(s):
    m=s["snapshot"]["meta"]; nf=m["node_fields"]; ef=m["edge_fields"]; ns=len(nf);es=len(ef);nodes=s["nodes"];edges=s["edges"];strings=s["strings"]
    n=len(nodes)//ns; assert n==s["snapshot"]["node_count"]
    ni={k:nf.index(k) for k in ["type","name","id","self_size","edge_count"]}
    ei={k:ef.index(k) for k in ["type","name_or_index","to_node"]}
    nt=m["node_types"][ni["type"]];et=m["edge_types"][ei["type"]]
    starts=array.array("I",[0]);ids=set()
    for i in range(n):
        o=i*ns; starts.append(starts[-1]+nodes[o+ni["edge_count"]]*es);ids.add(nodes[o+ni["id"]])
    assert starts[-1]==len(edges)
    def info(i):
        o=i*ns;return {"id":nodes[o+ni["id"]],"type":nt[nodes[o+ni["type"]]],"name":strings[nodes[o+ni["name"]]],"selfBytes":nodes[o+ni["self_size"]],"detachedness":nodes[o+nf.index("detachedness")] if "detachedness" in nf else None}
    return n,ns,es,nodes,edges,strings,ni,ei,nt,et,starts,ids,info
def compare_snapshots(before,after):
    b=graph(before);a=graph(after)
    n,ns,es,nodes,edges,strings,ni,ei,nt,et,starts,ids,info=a
    old=b[-2];groups=collections.defaultdict(lambda:[0,0,None]);new_count=0;new_bytes=0;detached=[]
    for i in range(n):
        v=info(i)
        if v["id"] not in old:
            new_count+=1;new_bytes+=v["selfBytes"]
            g=groups[(v["type"],v["name"])];g[0]+=1;g[1]+=v["selfBytes"]
            if g[2] is None or v["selfBytes"]>info(g[2])["selfBytes"]:g[2]=i
        if v["detachedness"]==2 and len(detached)<10:detached.append(i)
    # Non-weak edge BFS. This reports one shortest graph path, not a dominator or complete retaining set.
    parent=array.array("i",[-1])*n; via=array.array("i",[-1])*n;parent[0]=0;q=collections.deque([0])
    while q:
        u=q.popleft()
        for off in range(starts[u],starts[u+1],es):
            if et[edges[off+ei["type"]]]=="weak":continue
            v=edges[off+ei["to_node"]]//ns
            if parent[v]==-1:parent[v]=u;via[v]=off;q.append(v)
    def path(i):
        if parent[i]<0:return None
        rows=[]
        while i!=0:
            off=via[i];typ=et[edges[off+ei["type"]]];name=edges[off+ei["name_or_index"]]
            rows.append({"node":info(i),"incomingEdge":{"type":typ,"name":name if typ in ("element","hidden") else strings[name]}});i=parent[i]
        rows.append({"node":info(0),"incomingEdge":None});return rows[::-1]
    top=[]
    for (typ,name),(count,size,i) in sorted(groups.items(),key=lambda x:(-x[1][1],x[0]))[:15]:
        top.append({"type":typ,"name":name,"newCount":count,"newSelfBytes":size,"exampleStrongRootPath":path(i)})
    return {"warmNodes":b[0],"endNodes":n,"sharedIds":len(ids&old),"newNodes":new_count,"newSelfBytes":new_bytes,"topNewGroups":top,"detachedExamples":[{"node":info(i),"exampleStrongRootPath":path(i)} for i in detached],"scope":"Snapshot IDs compared within one CDP session; shallow bytes not retained size; shortest non-weak paths are examples, not proof of leak or exclusive ownership."}
heap=[read(p) for p in sorted((out/"heap").glob("*.json"))];assert len(heap)==10
analyses=[]
for r in heap:
    assert len(r["snapshots"])==2 and [x["cycle"] for x in r["rows"]]==[0,1,5,10,15,20]
    before,after=(load_snapshot(x) for x in r["snapshots"])
    analyses.append({"key":r["key"],"mode":r["mode"],"replicate":r["replicate"],"heapDeltaBytes":r["rows"][-1]["heapUsedBytes"]-r["rows"][0]["heapUsedBytes"],"historyLengthStart":r["rows"][0]["historyLength"],"historyLengthEnd":r["rows"][-1]["historyLength"],"historyIndexStart":r["rows"][0]["historyIndex"],"historyIndexEnd":r["rows"][-1]["historyIndex"],**compare_snapshots(before,after)})
    del before,after
    print("V1.8.1 HEAP GRAPH",r["key"],flush=True)
heap_groups=[]
for mode in ("push","replace"):
    a=[r for r in analyses if r["mode"]==mode];assert len(a)==5
    heap_groups.append({"mode":mode,"heapDeltaBytes":stats(x["heapDeltaBytes"] for x in a),"newNodes":stats(x["newNodes"] for x in a),"newSelfBytes":stats(x["newSelfBytes"] for x in a),"historyLengths":[[x["historyLengthStart"],x["historyLengthEnd"]] for x in a]})
write("layout-shift-attribution.json",{"groups":layout_stats,"sourceCounts":dict(source_counts),"sourceEventValueOverlap":dict(source_values),"scope":"Sources may overlap; sums by source region are not additive attribution of CLS."})
write("render-readiness.json",{"groups":[{k:v for k,v in x.items() if k in ("key","profile","path","condition","readyMs","readyFrameMs","fallbackMs","fallbackDurationMs")} for x in layout_stats],"scope":"In-page MutationObserver marks; readyFrame is rAF callback, not actual paint completion."})
write("heap-retaining-paths.json",{"analyses":analyses,"scope":"Strong graph path examples after forced GC; no full leak proof"})
write("history-growth.json",{"groups":heap_groups,"scope":"Experimental replaceState wrapper changes actual history length; not a shipping router change"})
write("listener-lifecycle.json",{"rows":[{"key":r["key"],"rows":r["rows"]} for r in heap]})
summary={"layoutGroups":len(layout),"layoutSamples":60,"settledPngMatches":60,"shiftEntries":sum(len(x["shifts"]) for g in layout for x in g["rows"]),"shiftSources":sum(source_counts.values()),"sourceCounts":dict(source_counts),"heapRuns":len(heap),"heapSnapshots":20,"heapCheckpoints":60,"postWarmTransitions":1600,"heapGroups":heap_groups,"originalParity":"HOLD"}
write("summary.json",summary);print("V1.8.1 SUMMARY",json.dumps(summary,sort_keys=True),flush=True)
