#!/usr/bin/env python3
"""Check every item in data/items/ (or a folder given as argument) against the schema.

Run:  python3 scripts/validate.py            → checks data/items/
      python3 scripts/validate.py data/proposed/batch-01
Exit code 0 = all good, 1 = at least one problem (each problem is printed).
"""
import re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ITEMS, ROOT, keys, load_items, LICENCE_OK

TYPES, THEMES, REGIONS = set(keys("types")), set(keys("themes")), set(keys("regions"))
ID_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
PLACE_KINDS = {"event", "found", "made", "space"}
PRECISIONS = {"day", "year", "circa", "decade", "century", "millennium", "range"}

def sentences(text):
    # count sentence ends; ignore "c.", "St.", initials like "J." and decimals
    t = re.sub(r"\b(c|ca|St|Dr|Mr|Mrs|vs|No|U\.S|e\.g|i\.e|[A-Z])\.", "X", text)
    return len([s for s in re.split(r"(?<=[.!?])\s+", t.strip()) if s])

def check(path, it, seen):
    err = []
    def need(cond, msg):
        if not cond: err.append(msg)
    for f in ("id", "title", "type", "themes", "region", "date", "place", "image", "links", "description"):
        need(f in it, f"missing field '{f}'")
    if err: return err
    need(ID_RE.match(it["id"]) is not None, f"id '{it['id']}' must be lowercase-words-with-dashes")
    need(path.stem == it["id"], f"file name '{path.name}' does not match id '{it['id']}'")
    need(it["id"] not in seen, f"duplicate id '{it['id']}' (also in {seen.get(it['id'])})")
    seen.setdefault(it["id"], path.name)
    need(isinstance(it["title"], str) and it["title"].strip() != "", "empty title")
    need(it["type"] in TYPES, f"unknown type '{it['type']}' (known: {sorted(TYPES)})")
    need(isinstance(it["themes"], list) and len(it["themes"]) >= 1, "themes must be a non-empty list")
    for t in it["themes"]:
        need(t in THEMES, f"unknown theme '{t}' (known: {sorted(THEMES)})")
    need(it["region"] in REGIONS, f"unknown region '{it['region']}'")
    d = it["date"]
    for f in ("start", "end", "label"):
        need(f in d, f"date.{f} missing")
    if all(f in d for f in ("start", "end")):
        need(isinstance(d["start"], int) and isinstance(d["end"], int), "date.start/end must be whole years (negative = BC)")
        need(d["start"] <= d["end"], f"date.start {d['start']} is after date.end {d['end']}")
        need(d["start"] != 0 and d["end"] != 0, "there is no year 0: use -1 (1 BC) or 1 (AD 1)")
        need(-3_000_000 <= d["start"] and d["end"] <= 2100, "date out of range")
        if "sort" in d:
            need(d["start"] <= d["sort"] <= d["end"], "date.sort must lie between start and end")
    if "precision" in d:
        need(d["precision"] in PRECISIONS, f"unknown date.precision '{d['precision']}'")
    p = it["place"]
    need(p.get("kind") in PLACE_KINDS, f"place.kind must be one of {sorted(PLACE_KINDS)}")
    need(bool(p.get("name")), "place.name missing")
    if p.get("kind") == "space":
        need(it["region"] == "global", "space items (no map point) must have region 'global'")
    else:
        lat, lon = p.get("lat"), p.get("lon")
        need(isinstance(lat, (int, float)) and -90 <= lat <= 90, f"place.lat {lat!r} out of range")
        need(isinstance(lon, (int, float)) and -180 <= lon <= 180, f"place.lon {lon!r} out of range")
    im = it["image"]
    need(bool(im.get("commons")), "image.commons (Wikimedia Commons file name) missing: every image needs a Commons page")
    need(not str(im.get("commons", "")).startswith(("http", "File:")), "image.commons is the bare file name, without 'File:' or a URL")
    need(bool(im.get("credit")), "image.credit missing")
    need(bool(LICENCE_OK.match(im.get("license", ""))), f"licence '{im.get('license')}' is not in the allow-list")
    for k in ("width", "height"):
        need(isinstance(im.get(k), int) and im.get(k) > 0, f"image.{k} must be a positive integer")
    L = it["links"]
    need(isinstance(L, dict) and bool(L.get("event") or L.get("more")), "links needs at least 'event' or 'more'")
    for k, u in L.items():
        need(isinstance(u, str) and u.startswith("https://"), f"links.{k} must be an https URL")
    for label, v in (("description", it["description"]), ("place.name", p.get("name", "")), ("title", it["title"])):
        need("TODO" not in v, f"{label} still says TODO")
    if p.get("kind") != "space":
        need(not (p.get("lat") == 0 and p.get("lon") == 0), "place is 0,0: coordinates missing")
    n = sentences(it["description"])
    need(1 <= n <= 4, f"description has {n} sentences (allowed 1–4)")
    need(len(it["description"]) <= 700, "description longer than 700 characters")
    if "wikidata" in it:
        need(re.match(r"^Q\d+$", it["wikidata"]) is not None, "wikidata must look like Q12345")
    if "v1" in it:
        need(isinstance(it["v1"], int) and 1 <= it["v1"] <= 100, "v1 must be 1–100")
    return err

def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else ITEMS
    items = load_items(folder)
    seen, bad = {}, 0
    for path, it in items:
        problems = check(path, it, seen)
        if problems:
            bad += 1
            print(f"✗ {path.relative_to(ROOT) if path.is_relative_to(ROOT) else path}")
            for p in problems: print(f"    - {p}")
    if not items:
        print(f"No items found in {folder}"); return 1
    print(f"{len(items) - bad}/{len(items)} items valid" + ("" if bad else " ✓"))
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
