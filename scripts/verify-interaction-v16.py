import json, hashlib, pathlib, collections
root=pathlib.Path("visual-v16")
pin=json.loads(pathlib.Path("evidence/v16/interaction-baseline-pin.json").read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
files=sorted((p for p in root.rglob("*") if p.is_file()),key=lambda p:p.relative_to(root).as_posix())
assert len(files)==pin["memberCount"],len(files)
assert collections.Counter(p.suffix for p in files)=={".png":56,".json":57}
for n,h in pin["rootRegisterSha256"].items():assert sha(root/n)==h,n
manifest="".join(f"{p.relative_to(root).as_posix()} {sha(p)}\n" for p in files)
assert hashlib.sha256(manifest.encode("utf-8")).hexdigest()==pin["manifestSha256"],"Interaction baseline changed"
print("V1.6 CROSS-RUN BASELINE PASS 113/113; 56 PNG; 57 JSON")
