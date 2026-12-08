# Tests every old address against a site: it must answer 200, or 301 once to a 200.
# Usage: python3 scripts/url-check/test.py <base-url> [extra-paths.txt|-] [result.json]
#   addresses: docs/url-check/live.json (sitemap, crawl, old image URLs) + every redirect source in the repo
#   extra-paths.txt: one path per line, e.g. Search Console pages
import json, sys, re, os, http.client, urllib.parse, concurrent.futures as cf
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
host=sys.argv[1]; https=host.startswith("https")
hp=urllib.parse.urlsplit(host)
d=json.load(open(os.path.join(ROOT, "docs/url-check/live.json")))
red=json.load(open(os.path.join(ROOT, "content/redirects.json")))
ts=open(os.path.join(ROOT, "redirects.ts")).read()
srcs=set(r["source"] for r in red)|set(re.findall(r'source: "([^"]+)"',ts))
srcs={s for s in srcs if ":" not in s and "(" not in s}
groups={"sitemap":set(d["sitemap"]),"crawl":{p for p in d["crawl"] if not p.startswith("/_next/")},"redirects":srcs}
groups["uploads"]=set(d["assets"])|{r["source"] for r in json.load(open(os.path.join(ROOT, "content/upload-redirects.json")))}
extra=sys.argv[2] if len(sys.argv)>2 else None
if extra and extra!="-": groups["gsc"]=set(l.strip() for l in open(extra) if l.strip())
allp=sorted(set().union(*groups.values()))
def req(path):
    c=(http.client.HTTPSConnection if https else http.client.HTTPConnection)(hp.netloc,timeout=30)
    c.request("GET",path,headers={"User-Agent":"Mozilla/5.0 (redirect check)"}); r=c.getresponse(); r.read()
    return r.status, r.getheader("location")
def check(p):
    try:
        s,loc=req(urllib.parse.quote(p,safe="/%?=&"))
        if s in(301,302,307,308):
            u=urllib.parse.urlsplit(urllib.parse.urljoin(host+p,loc))
            if u.netloc and u.netloc!=hp.netloc and u.netloc!="alphahardscapes.com": return p,"offsite",loc
            s2,loc2=req(u.path+("?"+u.query if u.query else ""))
            return p,("redirect-200" if s2==200 else f"redirect-{s2}"),u.path
        return p,("200" if s==200 else str(s)),None
    except Exception as e: return p,"error",str(e)[:80]
with cf.ThreadPoolExecutor(12) as ex: res=list(ex.map(check,allp))
from collections import Counter
c=Counter(r[1] for r in res)
print("tested",len(res),dict(c))
for g,ps in groups.items(): print(" ",g,len(ps),dict(Counter(r[1] for r in res if r[0] in ps)))
bad=[r for r in res if r[1] not in("200","redirect-200")]
for r in bad: print("BAD",r)
json.dump(res,open(sys.argv[3] if len(sys.argv)>3 else os.path.join(ROOT, "docs/url-check/result.json"),"w"),indent=0)
