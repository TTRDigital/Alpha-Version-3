# Collects every old address of the live site: its sitemaps and a crawl of every internal link.
# Usage: python3 scripts/url-check/collect.py docs/url-check/live.json
import re, json, urllib.request, urllib.parse, concurrent.futures as cf, sys
BASE="https://alphahardscapes.com"
UA={"User-Agent":"Mozilla/5.0 (site-move check)"}
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25)
        return r.status, r.headers.get("content-type",""), r.read().decode("utf-8","replace"), r.geturl()
    except urllib.error.HTTPError as e: return e.code,"","",u
    except Exception as e: return 0,"","",u
def norm(href, base):
    u=urllib.parse.urljoin(base, href.strip())
    p=urllib.parse.urlsplit(u)
    if p.scheme not in("http","https") or p.netloc.replace("www.","")!="alphahardscapes.com": return None
    return p.path or "/", p.query
sitemap=set()
_,_,idx,_=get(BASE+"/sitemap_index.xml")
for sm in re.findall(r"<loc>([^<]+)</loc>",idx):
    _,_,x,_=get(sm)
    for loc in re.findall(r"<loc>([^<]+)</loc>",x):
        n=norm(loc,BASE)
        if n: sitemap.add(n[0])
print("sitemap",len(sitemap),file=sys.stderr)
# crawl
seen=set(); queue=["/"]+sorted(sitemap); pages={}; assets=set(); qs=set()
SKIP=re.compile(r"\.(jpe?g|png|gif|webp|svg|pdf|mp4|webm|css|js|ico|xml|woff2?|ttf|zip)$",re.I)
while queue:
    batch=[p for p in queue if p not in seen][:16]; queue=[p for p in queue if p not in seen and p not in batch]
    if not batch: break
    for p in batch: seen.add(p)
    with cf.ThreadPoolExecutor(8) as ex:
        for p,(st,ct,body,final) in zip(batch, ex.map(lambda p:get(BASE+p),batch)):
            pages[p]=st
            if "html" not in ct: continue
            for href in re.findall(r'href=["\']([^"\'#]+)',body):
                n=norm(href,BASE+p)
                if not n: continue
                path,q=n
                if path.startswith(("/wp-json","/wp-admin","/xmlrpc","/cdn-cgi","/wp-login")): continue
                if SKIP.search(path):
                    if "/wp-content/uploads/" in path: assets.add(path)
                    continue
                if q: qs.add(path+"?"+q)
                if path not in seen and path not in queue and len(seen)+len(queue)<3000: queue.append(path)
    print("crawled",len(seen),file=sys.stderr)
json.dump({"sitemap":sorted(sitemap),"crawl":pages,"assets":sorted(assets),"query":sorted(qs)},open(sys.argv[1],"w"),indent=0)
