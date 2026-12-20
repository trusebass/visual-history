#!/usr/bin/env python3
"""Draft a new item from a Wikipedia article: image, licence, credit, coordinates, links.

    python3 scripts/draft_item.py "Rosetta Stone" --type artefact --region north-africa \\
        --theme culture --start -196 --label "196 BC" [--file "Rosetta Stone.JPG"] [--out data/proposed/batch-01]

What it does:
  1. asks Wikipedia for the article's Wikidata id and its free lead image
     (or uses --file, a Commons file name you picked yourself)
  2. asks Commons for that file's licence, artist and size, and REFUSES non-free,
     fair-use or no-derivatives files
  3. asks Wikidata for coordinates: P189 (where it was found) for artefacts, else P625
     (coordinate location), else the location (P276) of the event
  4. writes <out>/<id>.json with "description": "TODO", for you to write by hand
Afterwards: write the description, check the place and date, run scripts/validate.py.
"""
import argparse, re, sys, time, unicodedata
from pathlib import Path
import requests
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ROOT, UA, LICENCE_OK, write_json, keys
from fetch_commons import commons_info

def api(url, params, tries=8):
    for a in range(tries):
        time.sleep(1)
        try:
            r = requests.get(url, params=dict(params, format="json"), headers=UA, timeout=60)
            if r.ok and "json" in r.headers.get("content-type", ""):
                j = r.json()
                if "error" not in j: return j
            wait = int(r.headers.get("retry-after", 0) or 0)
        except requests.RequestException:
            wait = 0
        time.sleep(wait + 8 * (a + 1))
    raise RuntimeError(f"API failed: {url} {params}")

def wiki(title):
    j = api("https://en.wikipedia.org/w/api.php", {"action": "query", "titles": title, "redirects": 1,
            "prop": "pageprops|info", "inprop": "url"})
    page = next(iter(j["query"]["pages"].values()))
    if "missing" in page: raise LookupError(f"no Wikipedia article {title!r}")
    pp = page.get("pageprops", {})
    return {"title": page["title"], "url": page["fullurl"], "qid": pp.get("wikibase_item"),
            "image": pp.get("page_image_free")}

def claim_coord(ent, prop):
    for s in ent.get("claims", {}).get(prop, []):
        v = s["mainsnak"].get("datavalue", {}).get("value")
        if v and "latitude" in v: return round(v["latitude"], 4), round(v["longitude"], 4)
    return None

def entity(qid):
    j = api("https://www.wikidata.org/w/api.php", {"action": "wbgetentities", "ids": qid, "props": "claims|labels", "languages": "en"})
    return j["entities"][qid]

def coords(qid, artefact):
    ent = entity(qid)
    for prop in (["P189", "P625"] if artefact else ["P625"]):
        c = claim_coord(ent, prop)
        if c: return c, prop
    for prop in ("P189", "P276", "P131"):            # follow "location" to the place's coordinates
        for s in ent.get("claims", {}).get(prop, []):
            v = s["mainsnak"].get("datavalue", {}).get("value")
            if v and "id" in v:
                c = claim_coord(entity(v["id"]), "P625")
                if c: return c, f"{prop}→P625"
    return None, None

def slug(s):
    s = unicodedata.normalize("NFKD", s.replace("'", "").replace("’", "")).encode("ascii", "ignore").decode()
    return re.sub(r"^the-", "", re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower())

def draft(a):
    w = wiki(a.article)
    fname = a.file or w["image"]
    if not fname: raise LookupError(f"{a.article}: the article has no free lead image; pick one with --file")
    info = commons_info(fname)
    lic = info["license"]
    problems = []
    if info["nonfree"]: problems.append("Commons marks the file as non-free")
    if not LICENCE_OK.match(lic): problems.append(f"licence {lic!r} not in the allow-list")
    if re.search(r"(?i)\bND\b|NoDeriv|NonCommercial|\bNC\b", lic + info["restrictions"]): problems.append("no-derivatives / non-commercial")
    (lat_lon, how) = coords(w["qid"], a.type == "artefact") if w["qid"] else (None, None)
    artist = a.credit or re.sub(r"\s+", " ", info["artist"])[:120] or "Unknown"
    item = {
        "id": a.id or slug(a.title or w["title"]), "title": a.title or w["title"], "type": a.type,
        "themes": a.theme, "region": a.region,
        "date": {"start": a.start, "end": a.end if a.end is not None else a.start, "label": a.label,
                 "precision": a.precision},
        "place": {"name": a.place or "TODO", "kind": "found" if a.type == "artefact" else "event",
                  "lat": lat_lon[0] if lat_lon else 0.0, "lon": lat_lon[1] if lat_lon else 0.0},
        "image": {"commons": info["file"], "credit": artist, "date": a.made or "", "license": lic,
                  "width": info["width"], "height": info["height"]},
        "links": {"event": w["url"]},
        "description": "TODO",
    }
    if w["qid"]: item["wikidata"] = w["qid"]
    out = Path(a.out); write_json(out / f"{item['id']}.json", item)
    return item, problems, how

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("article"); p.add_argument("--file"); p.add_argument("--id"); p.add_argument("--title")
    p.add_argument("--type", choices=keys("types"), required=True)
    p.add_argument("--region", choices=keys("regions"), required=True)
    p.add_argument("--theme", choices=keys("themes"), action="append", required=True)
    p.add_argument("--start", type=int, required=True); p.add_argument("--end", type=int)
    p.add_argument("--label", required=True); p.add_argument("--precision", default="year")
    p.add_argument("--place"); p.add_argument("--credit"); p.add_argument("--made", help="date of the object/work, shown after the credit")
    p.add_argument("--out", default=str(ROOT / "data" / "proposed" / "drafts"))
    a = p.parse_args()
    item, problems, how = draft(a)
    print(f"wrote {item['id']}.json  image={item['image']['commons']!r} ({item['image']['license']}), coords via {how}")
    for x in problems: print("  ✗", x)
    return 1 if problems else 0

if __name__ == "__main__":
    sys.exit(main())
