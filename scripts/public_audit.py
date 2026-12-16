"""Bounded, read-only public asset metadata audit. Never publish raw responses."""
import hashlib, json, re, time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse, urlunparse
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError
from pathlib import Path

ORIGIN = "https://www.owner.com/"
PAGES = ["/", "/pricing", "/how-owner-works", "/restaurant-website-ai",
         "/restaurant-seo", "/case-studies", "/blog", "/demo"]
HOSTS = {"www.owner.com", "owner.com", "cdn.prod.website-files.com",
         "assets.website-files.com", "uploads-ssl.webflow.com"}
LIMIT = 8 * 1024 * 1024
blocked = set()
def allowed(url):
    p = urlparse(url)
    return p.scheme == "https" and p.hostname in HOSTS and not p.username and not p.password and p.port in (None, 443)
class Redirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("out-of-scope redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)
opener = build_opener(Redirect())
def get(url):
    host = urlparse(url).hostname
    result = {"url": url}
    if not allowed(url) or host in blocked:
        return {**result, "state": "SKIPPED_SCOPE_OR_BLOCK"}, b"", {}
    try:
        time.sleep(.15)
        with opener.open(Request(url, headers={"User-Agent": "PublicAssetMetadataAudit/1.0"}), timeout=15) as r:
            raw = r.read(LIMIT+1)
            headers = dict((k.lower(),v) for k,v in r.headers.items())
            result.update(status=r.status, final_url=r.url, content_type=headers.get("content-type"), bytes=len(raw))
            if len(raw)>LIMIT:
                return {**result,"state":"TRUNCATED"}, b"", headers
            return {**result,"state":"FETCHED","sha256":hashlib.sha256(raw).hexdigest()},raw,headers
    except HTTPError as e:
        if e.code in (401,403,429):
            blocked.add(host)
        return {**result,"state":"HTTP_ERROR","status":e.code},b"",{}
    except Exception as e:
        return {**result,"state":"ERROR","error_type":type(e).__name__},b"",{}
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.scripts=[];self.styles=[];self.links=[];self.markers={};self.inline=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html":
            self.markers={k:bool(a.get(k)) for k in ("data-wf-site","data-wf-page")}
        if tag=="script":
            if a.get("src"):self.scripts.append(a["src"])
            else:self.inline+=1
        if tag=="link":
            rel=a.get("rel","")
            if a.get("href") and ("stylesheet" in rel or "modulepreload" in rel):
                (self.styles if "stylesheet" in rel else self.scripts).append(a["href"])
        if tag=="a" and a.get("href"):self.links.append(a["href"])
def clean_url(base, value):
    u=urlparse(urljoin(base,value))
    # Query strings can contain tracking identifiers; do not expose or replay them.
    return urlunparse((u.scheme,u.netloc,u.path,"","",""))
def markers(s):
    return {k: bool(re.search(p,s,re.I)) for k,p in {
      "webflow":r"Webflow|data-wf-site|webflow[.-]",
      "vite":r"__vitePreload|__vite__mapDeps|vite/modulepreload",
      "webpack":r"webpackChunk|__webpack_require__",
      "next":r"__NEXT_DATA__|/_next/static/",
      "react":r"react-dom|react\.production|__REACT_DEVTOOLS_GLOBAL_HOOK__"
    }.items()}
report={"origin":ORIGIN,"pages":[],"resources":[],"maps":[],"discovered_routes":[],"supporting_documents":[],"limitations":["Lexical candidates are not proven runtime edges.","No source, source map contents or media published.","Queries omitted; resources requiring query signatures may be unavailable.","Bounded crawl; no bypass of access controls."]}
queue=[];seen=set();links=set()
for path in PAGES:
    row,raw,_=get(urljoin(ORIGIN,path))
    if raw and "html" in (row.get("content_type") or ""):
        s=raw.decode("utf-8","replace");p=Page();p.feed(s)
        scripts=[clean_url(row["final_url"],x) for x in p.scripts]
        styles=[clean_url(row["final_url"],x) for x in p.styles]
        row.update(scripts=scripts,styles=styles,inline_script_count=p.inline,html_markers=p.markers,lexical_markers=markers(s))
        for u in scripts+styles:
            if allowed(u) and u not in queue:queue.append(u)
        for a in p.links:
            u=clean_url(row["final_url"],a)
            if urlparse(u).hostname in {"www.owner.com","owner.com"}:links.add(urlparse(u).path)
    report["pages"].append(row)
for path in ("/robots.txt","/sitemap.xml"):
    row,raw,_=get(urljoin(ORIGIN,path))
    if path.endswith(".xml") and raw:
        import xml.etree.ElementTree as ET
        try:
            root=ET.fromstring(raw)
            locs=[e.text for e in root.iter() if e.tag.rsplit("}",1)[-1]=="loc" and e.text]
            row["location_count"]=len(locs)
            for u in locs:
                if urlparse(u).hostname in {"www.owner.com","owner.com"}:links.add(urlparse(u).path)
        except ET.ParseError:row["xml_state"]="INVALID_XML"
    report["supporting_documents"].append(row)
map_candidates={}
while queue and len(seen)<50:
    url=queue.pop(0)
    if url in seen:continue
    seen.add(url)
    row,raw,headers=get(url)
    if raw:
        s=raw.decode("utf-8","replace")
        if "html" in (row.get("content_type") or "") or s.lstrip().lower().startswith(("<!doctype html","<html")):
            row["state"]="HTML_NOT_ASSET"
        else:
            row["lexical_markers"]=markers(s)
            refs=re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)",s)
            refs += [headers[k] for k in ("sourcemap","x-sourcemap") if k in headers]
            for ref in refs:
                if ref.startswith("data:"):
                    row["inline_map_present"]=True
                else:
                    u=clean_url(row["final_url"],ref)
                    if allowed(u):map_candidates.setdefault(u,[]).append({"from":url,"method":"DECLARED"})
            if urlparse(url).path.endswith((".js",".mjs",".css")):
                map_candidates.setdefault(url+".map",[]).append({"from":url,"method":"ADJACENT_SUFFIX"})
            # Candidate path literals only; not a JS AST or confirmed imports.
            deps=set()
            for ref in re.findall(r"""["']((?:\./|\.\./|/)[^"'\\\s]{1,300}\.(?:m?js|css))["']""",s):
                u=clean_url(row["final_url"],ref)
                if allowed(u):
                    deps.add(u)
                    if u not in seen and u not in queue and len(queue)<100:queue.append(u)
            row["lexical_dependency_candidates"]=sorted(deps)[:100]
    report["resources"].append(row)
for u,methods in list(map_candidates.items())[:60]:
    row,raw,_=get(u);row["discovery"]=methods
    if raw:
        try:
            obj=json.loads(raw)
            if not isinstance(obj,dict) or obj.get("version")!=3 or not ("sources" in obj or "sections" in obj):
                row["map_state"]="NOT_SOURCE_MAP"
            else:
                sources=obj.get("sources") or []
                contents=obj.get("sourcesContent") or []
                row.update(map_state="VALID_V3_HEADER",source_count=len(sources),embedded_nonempty_count=sum(isinstance(x,str) and bool(x) for x in contents),indexed_section_count=len(obj.get("sections") or []),mapping_chars=len(obj.get("mappings") or ""))
                # Hash source identifiers, not source bodies or local paths.
                row["source_identifier_hashes"]=[hashlib.sha256(str(x).encode()).hexdigest() for x in sources[:2000]]
        except (ValueError,TypeError):row["map_state"]="INVALID_JSON_OR_MAP"
    report["maps"].append(row)
report["discovered_routes"]=sorted(links)
report["remaining_asset_queue"]=len(queue)
report["unprobed_map_candidates"]=max(0,len(map_candidates)-60)
report["blocked_hosts"]=sorted(blocked)
Path("audit-output").mkdir(exist_ok=True)
Path("audit-output/public-audit.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print(json.dumps({"pages":len(report["pages"]),"fetched_pages":sum(r["state"]=="FETCHED" for r in report["pages"]),"resources":len(report["resources"]),"maps":len(report["maps"]),"valid_map_headers":sum(r.get("map_state")=="VALID_V3_HEADER" for r in report["maps"]),"routes_discovered":len(links),"blocked_hosts":sorted(blocked)}))
