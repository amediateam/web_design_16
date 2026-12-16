"""Offline historical evidence and pixel comparison. PNG decoder: 8-bit RGB/RGBA, noninterlaced."""
import json, hashlib, math, pathlib, struct, zlib, collections
from pathlib import Path
out=Path("visual-v16")
out.mkdir(exist_ok=True)
def read(p): return json.loads(Path(p).read_text())
def write(name,obj): (out/name).write_text(json.dumps(obj,indent=2,sort_keys=True)+"\n")
def digest(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def small(b): return b["width"]<24 or b["height"]<24
def conflicts(a,b):
    x,y=a["x"]+a["width"]/2,a["y"]+a["height"]/2
    if small(b): return math.hypot(x-b["x"]-b["width"]/2,y-b["y"]-b["height"]/2)<24
    return math.hypot(max(b["x"]-x,0,x-b["x"]-b["width"]),max(b["y"]-y,0,y-b["y"]-b["height"]))<12
def png(p):
    data=Path(p).read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n",p
    pos=8; ids=[]; w=h=bpp=0; ended=False
    while pos<len(data):
        n=struct.unpack_from(">I",data,pos)[0]; typ=data[pos+4:pos+8]; val=data[pos+8:pos+8+n]
        assert len(val)==n and zlib.crc32(typ+val)&0xffffffff==struct.unpack_from(">I",data,pos+8+n)[0],p
        pos+=12+n
        if typ==b"IHDR":
            w,h,depth,kind,comp,filt,inter=struct.unpack(">IIBBBBB",val)
            assert depth==8 and kind in (2,6) and not (comp or filt or inter),p
            bpp=3 if kind==2 else 4
        elif typ==b"IDAT":ids.append(val)
        elif typ==b"IEND":ended=True;break
    assert ended and w>0 and h>0 and bpp,p
    raw=zlib.decompress(b"".join(ids)); stride=w*bpp; assert len(raw)==h*(stride+1)
    prev=bytearray(stride); pixels=bytearray()
    for y in range(h):
        f=raw[y*(stride+1)]; row=bytearray(raw[y*(stride+1)+1:(y+1)*(stride+1)])
        for i in range(stride):
            a=row[i-bpp] if i>=bpp else 0;b=prev[i];c=prev[i-bpp] if i>=bpp else 0
            if f==1:v=a
            elif f==2:v=b
            elif f==3:v=(a+b)//2
            elif f==4:
                q=a+b-c;pa,pb,pc=abs(q-a),abs(q-b),abs(q-c);v=a if pa<=pb and pa<=pc else b if pb<=pc else c
            else: assert f==0;v=0
            row[i]=(row[i]+v)&255
        if bpp==3:pixels.extend(row)
        else:
            assert all(row[i]==255 for i in range(3,stride,4)),p
            pixels.extend(v for i,v in enumerate(row) if i%4!=3)
        prev=row
    return w,h,pixels
def diff(a,b):
    wa,ha,pa=png(a);wb,hb,pb=png(b)
    assert (wa,ha)==(wb,hb),(a,b,wa,ha,wb,hb)
    changed=sum(pa[i:i+3]!=pb[i:i+3] for i in range(0,len(pa),3))
    return {"width":wa,"height":ha,"pixels":wa*ha,"changedPixels":changed,"mae":sum(abs(x-y) for x,y in zip(pa,pb))/(len(pa)*255),"shaBefore":digest(a),"shaAfter":digest(b)}
hist=Path("historical-v15")
for name,expected in {"accessibility-register.json":"d42499e70f5c2a01570db04b78f6a1b3231f848e9453069e4f9efaa902b6e568","screenshot-baseline.json":"95bd21687380c62746c8fe65ff0588465f71b77e53803a41d3dbf90bc24a9636"}.items():
    assert digest(hist/"visual-v15"/name)==expected,name
old=read(hist/"visual-v15/accessibility-register.json")
targets=[]; skips=[]
for r in old["rows"]:
    controls=[x for x in r["controls"] if x["name"]!="Skip to content"]
    for x in r["smallTargets"]:
        if x["name"]=="Skip to content":
            assert x["rect"]["y"]+x["rect"]["height"]<=0
            skips.append({"key":r["key"],**x});continue
        hit=[{"name":y["name"],"rect":y["rect"]} for y in controls if y is not x and y!=x and conflicts(x["rect"],y["rect"])]
        targets.append({"key":r["key"],**x,"conflicts":hit,"status":"SPACING_GEOMETRY_CLEAR" if not hit else "REVIEW"})
assert len(targets)==270 and len(skips)==24 and not any(x["conflicts"] for x in targets)
write("target-size-oracle.json",{"historical":targets,"offscreenSkipLinks":skips,"scope":"RECTANGLE_APPROXIMATION_OF_TARGET_SPACING_NOT_WCAG_CERTIFICATION"})
baseline=read("evidence/v15/screenshot-baseline.json")
protected=[]
for r in baseline["rows"]:
    key=r["key"];oldp=hist/"visual-v15/screenshots"/(key+".png");newp=Path("visual-v15/screenshots")/(key+".png")
    assert digest(oldp)==digest(newp)==r["sha256"]
    result=diff(oldp,newp);assert result["changedPixels"]==0
    protected.append({"key":key,"scope":"FULL_HISTORICAL_PAGE",**result})
states=[read(p) for p in sorted((out/"states").glob("*.json"))]
assert len(states)==14,len(states)
for state in states:
    key=state["key"];a=out/"screenshots"/(key+"-protected-before.png");b=out/"screenshots"/(key+"-protected-after.png")
    result=diff(a,b);assert result["changedPixels"]==0,(key,result)
    protected.append({"key":key,"scope":state["protectedSelector"],**result})
    for suffix in ("before","after"):
        p=out/"screenshots"/(key+"-"+suffix+".png")
        w,h,_=png(p);assert w>0 and h>0
        assert digest(p)==state["captures"][suffix]
stress=[read(p) for p in sorted((out/"stress").glob("*.json"))];assert len(stress)==8
stressrows=[x for row in stress for x in row["rows"]];assert len(stressrows)==40
contrast=[read(p) for p in sorted((out/"contrast").glob("*.json"))];assert len(contrast)==24
keyboard=[read(p) for p in sorted((out/"keyboard").glob("*.json"))];assert len(keyboard)==3
write("color-contrast-oracle.json",{"scope":"VISIBLE_TEXT_SOLID_BACKGROUND_ONLY","rows":contrast,"manualAudit":"HOLD"})
write("keyboard-navigation-register.json",{"rows":keyboard,"scope":"LOCAL_TESTED_SEQUENCES"})
write("interaction-state-baseline.json",{"rows":states,"scope":"LOCAL_CALIBRATION_NOT_ORIGINAL_PARITY"})
write("protected-region-pixel-diff.json",{"rows":protected,"scope":"24 HISTORICAL FULL PAGES + 14 STATE-SPECIFIC PROTECTED REGIONS"})
write("responsive-stress-matrix.json",{"rows":stressrows})
write("reduced-motion-register.json",{"rows":[{"key":x["key"],"motion":x["motion"]} for x in contrast],"originalMotion":"HOLD"})
summary={"historicalSmallTargets":len(targets),"offscreenSkipLinks":len(skips),"historicalSpacingConflicts":sum(bool(x["conflicts"]) for x in targets),"statePairs":len(states),"protectedPixelDiffs":len(protected),"protectedChangedPixels":sum(x["changedPixels"] for x in protected),"stressRows":len(stressrows),"stressOverflowRows":sum(x["overflow"] for x in stressrows),"contrastRows":len(contrast),"contrastObservations":sum(len(x["observations"]) for x in contrast),"contrastReview":sum(y["status"]!="PASS" for x in contrast for y in x["observations"]),"keyboardSequences":len(keyboard),"motionRows":len(contrast)}
write("summary.json",summary)
print("V1.6 VISUAL EVIDENCE",json.dumps(summary,sort_keys=True))
