"""Searches the same Shopify storefronts the Worker uses, for building the catalogue.

  python scripts/shops.py explore "query" ["query" ...]   prints the top results of each query (cached)
The cache lives in scripts/.shopcache.json so repeated builds don't ask the shops again.
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

SHOPS = [
    ("shop-us.doverstreetmarket.com", "any"), ("cncpts.com", "any"), ("unionlosangeles.com", "any"),
    ("bdgastore.com", "any"), ("kith.com", "any"), ("notre-shop.com", "any"), ("aimeleondore.com", "man"),
    ("toddsnyder.com", "man"), ("drakes.com", "man"), ("shop.thrashermagazine.com", "any"),
    ("us.princesspolly.com", "woman"), ("edikted.com", "woman"), ("meshki.us", "woman"),
    ("motelrocks.com", "woman"), ("withjean.com", "woman"), ("sportyandrich.com", "any"),
]
CACHE = os.path.join(os.path.dirname(__file__), ".shopcache.json")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
_cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}


def ask(host, q):
    key = f"{host}|{q}"
    if key in _cache:
        return _cache[key]
    u = f"https://{host}/search/suggest.json?q={urllib.parse.quote(q)}&resources%5Btype%5D=product&resources%5Blimit%5D=10"
    ps = None
    for wait in (0, 3, 10, 25):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA, "Accept": "application/json"}), timeout=12) as r:
                ps = json.load(r)["resources"]["results"]["products"]
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503, 430):
                ps = []
                break
        except Exception:
            pass
    if ps is None:  # still throttled: don't remember the failure
        return []
    out = [
        {
            "host": host,
            "vendor": p.get("vendor", ""),
            "title": p.get("title", ""),
            "type": p.get("type", ""),
            "image": (p.get("image") or "").replace("//", "https://", 1) if (p.get("image") or "").startswith("//") else (p.get("image") or ""),
            "link": f"https://{host}{(p.get('url') or '').split('?')[0]}",
            "price": p.get("price"),
            "body": re.sub(r"<[^>]+>", " ", p.get("body") or "")[:400],
        }
        for p in ps
        if p.get("image")
    ]
    _cache[key] = out
    return out


def search(q, sex=None, hosts=None):
    shops = [h for h, s in SHOPS if (hosts is None or h in hosts) and (not sex or s in ("any", sex))]
    with ThreadPoolExecutor(4) as ex:
        lists = list(ex.map(lambda h: ask(h, q), shops))
    words = [w for w in re.split(r"[^\w]+", q.lower()) if len(w) > 1]
    res = []
    for i in range(10):
        for l in lists:
            if i < len(l):
                p = l[i]
                toks = re.split(r"[^\w]+", f"{p['vendor']} {p['title']} {p['type']}".lower())
                p = {**p, "score": sum(any(t.startswith(w) for t in toks) for w in words) / max(1, len(words))}
                res.append(p)
    res.sort(key=lambda p: -p["score"])
    return res


def save():
    json.dump(_cache, open(CACHE, "w", encoding="utf-8"))


if __name__ == "__main__" and sys.argv[1] == "explore":
    sys.stdout.reconfigure(encoding="utf-8")
    sex = None
    for q in sys.argv[2:]:
        if q.startswith("sex="):
            sex = q[4:]
            continue
        r = search(q, sex)
        print(f"== {q}")
        for p in r[:6]:
            print(f"   {p['score']:.1f} {p['host'][:14]:14} | {p['vendor'][:16]:16} | {p['title'][:52]:52} | {p['type'][:14]} | {p['price']}")
    save()
