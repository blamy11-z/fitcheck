"""Builds src/data/catalog.json from scripts/spec.py, looking each piece up in its shop.

  python scripts/build_catalog.py
Prints every piece it couldn't find, with what the shop offered instead.
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
import shops
from spec import P, STYLES

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(__file__))
OUT = os.path.join(ROOT, "src", "data", "catalog.json")
BRANDS = {"MESHKI US": "Meshki", "Drakes - UK/ROW": "Drake's", "Thrasher Magazine": "Thrasher", "What Goes Around Comes Around": "Chrome Hearts",
          "Comme Des Garcons": "Comme des Garçons", "Stussy": "Stüssy", "Arc'Teryx": "Arc'teryx", "Levis": "Levi's", "VANS": "Vans",
          "Mm6": "MM6 Maison Margiela", "Dsm Kei Ninomiya": "Kei Ninomiya", "Black CDG": "Black Comme des Garçons", "CDG Shirt Forever": "Comme des Garçons Shirt",
          "Play": "Comme des Garçons Play", "Adidas": "adidas", "Our Legacy Work Shop": "Our Legacy", "Todd Snyder + Alden": "Alden"}
SHOP_BRAND = {"edikted.com": "Edikted", "motelrocks.com": "Motel Rocks", "us.princesspolly.com": "Princess Polly", "meshki.us": "Meshki"}
KIND = {"top": "top", "mid": "top", "outer": "outer", "bottom": "bottom", "shoes": "shoes", "extra": "acc"}
SEX = {"m": "man", "w": "woman", "u": "unisex"}


def norm(s):
    return re.sub(r"\s+", " ", s.replace("’", "'").replace("“", '"').replace("”", '"')).strip().lower()


def brand_of(p):
    v = p["vendor"]
    if not v or re.search(r"\d{3}|_", v) or re.match(r"(?i)princess polly|pp ", v):
        return SHOP_BRAND.get(p["host"], v)
    return BRANDS.get(v, v)


def name_of(p, brand):
    t = p["title"].replace("’", "'")
    for pre in (p["vendor"], brand, "Rick Owens DRKSHDW", "WGACA Chrome Hearts", "Comme Des Garcons PLAY", "Comme des Garcons Homme Plus", "Black Comme des Garçons", "CDG Shirt Forever"):
        if pre and t.lower().startswith(pre.lower()):
            t = t[len(pre):]
    t = re.sub(r"^\s*[-:|]\s*", "", t)
    t = re.sub(r"^(Men's|Women's|Mens|Womens|WMNS)\s+", "", t, flags=re.I)
    t = re.sub(r"\s*-\s*\(([^)]+)\)\s*$", r", \1", t)       # "Shirt - (Black)" -> "Shirt, Black"
    t = re.sub(r"\s+-\s+([^-]+)$", r", \1", t)               # "Tee - White" -> "Tee, White"
    t = re.sub(r"\s*\(([^)]+)\)\s*$", r", \1", t)            # "Pant (Black)" -> "Pant, Black"
    t = re.sub(r"\s+", " ", t).strip(" ,-")
    return t or p["title"]


def find(spec):
    want = norm(spec["pick"])
    for q in (spec["q"], spec["pick"]):
        for r in shops.ask(spec["host"], q):
            if want in norm(r["title"]):
                return r, None
    return None, [r["title"] for r in shops.ask(spec["host"], spec["q"])][:6]


# hand-tidied names where the shop's title is shouty, nested or repeats the brand
FIX = {
    "thrasher-mag-tee": ("Thrasher", "Skate Mag T-Shirt, Black"),
    "thrasher-flame-hoodie": ("Thrasher", "Flame Hoodie, Black"),
    "cdg-play-tee": ("Comme des Garçons Play", "Red Emblem T-Shirt, White"),
    "arc-kragg-ls": ("Arc'teryx", "Kragg SL Cotton Long Sleeve, White"),
    "arc-beta": ("Arc'teryx", "Beta Jacket, Black"),
    "cw-nike-tee": ("Carhartt WIP × Nike", "T-Shirt, Brown"),
    "cdg-blazer": ("Comme des Garçons Homme Plus", "Blazer, Black"),
    "cdg-backpile": ("Comme des Garçons Homme Plus", "Gloss Finish Pants, Black"),
    "dickies-874": ("Dickies × Our Legacy", "874 Work Pants, Washed Brown"),
    "y3-pant": ("Y-3", "Soft Pant, Black"),
    "ald-denim": ("Aimé Leon Dore", "Relaxed Fit Denim"),
    "shushu-pleated": ("Shushu/Tong", "Pleated Mini Skirt, Navy"),
    "gg-pleated": ("Golden Goose", "Wool Pleated Mini Skirt, Brown"),
    "cw-double-knee": ("Carhartt WIP", "Double Knee Pant, Cozy Blue"),
    "ts-wallabee": ("Clarks × Todd Snyder", "Wallabee Boot"),
    "spezial-green": ("adidas × Sporty & Rich", "Handball Spezial, Dark Green"),
    "timex-marlin": ("Timex × Todd Snyder", "Marlin Mesh Watch"),
    "sacai-sherpa": ("Sacai × Levi's", "Sherpa Jacket, Rigid Indigo"),
    "sacai-wide": ("Sacai × Levi's", "Belted Wide Pants, Washed Indigo"),
    "ald-nb-991": ("New Balance × Aimé Leon Dore", "Made in UK 991"),
    "jordan-fty-jersey": ("Jordan × Free The Youth", "Football Jersey, White/Black"),
    "jordan-fty-track": ("Jordan × Free The Youth", "Track Jacket, Black"),
    "meshki-suede-bomber": ("Meshki", "Rudy Suede Bomber Jacket, Sand"),
    "nb-990-grey": ("New Balance", "990v4 Made in USA, Grey"),
    "nsb-dunk": ("Nike SB", "Dunk Low Pro, Mineral Slate"),
    "salomon-xt6": ("Salomon", "XT-6 GTX, Black"),
    "vans-old-skool": ("Vans", "Premium Old Skool 36, Black"),
    "miu-sunglasses": ("Miu Miu", "Logo Sunglasses, Black"),
}

items, missing = [], []
for s in P:
    r, alt = find(s)
    shops.save()
    if not r:
        missing.append((s["id"], s["host"], s["q"], s["pick"], alt))
        continue
    brand = brand_of(r)
    name = name_of(r, brand)
    brand, name = FIX.get(s["id"], (brand, name))
    items.append({
        "id": s["id"],
        "brand": brand,
        "name": name,
        "slot": s["slot"],
        "kind": KIND[s["slot"]],
        "fit": s["cut"],
        "sex": SEX[s["sex"]],
        "styles": s["styles"],
        "img": r["image"],
        "link": r["link"],
        "price": f"${round(float(r['price']))}" if r.get("price") else None,
        "desc": f"{brand} {name}",
    })

ids = {i["id"] for i in items}
by_id = {i["id"]: i for i in items}
styles = []
for st in STYLES:
    looks = {}
    for sex, look in st["looks"].items():
        gone = [i for i in look if i not in ids]
        wrong = [i for i in look if i in ids and by_id[i]["sex"] not in ("unisex", sex)]
        if gone or wrong:
            print(f"! {st['id']} {sex}: missing {gone} wrong sex {wrong}")
        looks[sex] = [i for i in look if i in ids]
    styles.append({**st, "looks": looks})

MANNEQUINS = []
for sex, labels in (("man", ["Slim", "Average", "Solid", "Heavy"]), ("woman", ["Slim", "Average", "Curvy", "Full"])):
    for build, label in zip(["slim", "average", "solid", "heavy"], labels):
        MANNEQUINS.append({"id": f"{sex}-{build}", "sex": sex, "build": build, "label": label, "top": 0.05, "bottom": 0.95})
# keep measured head/feet lines from the last build
if os.path.exists(OUT):
    old = {m["id"]: m for m in json.load(open(OUT, encoding="utf-8")).get("mannequins", [])}
    for m in MANNEQUINS:
        if m["id"] in old:
            m["top"], m["bottom"] = old[m["id"]]["top"], old[m["id"]]["bottom"]

json.dump({"mannequins": MANNEQUINS, "styles": styles, "items": items}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(items)} pieces, {len(missing)} missing")
for m in missing:
    print("  MISSING", m[0], "|", m[1], "|", m[2], "|", m[3])
    for a in m[4] or []:
        print("       ", a)
