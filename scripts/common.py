"""Shared helpers for the build scripts: paths, loading data, the licence allow-list."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
ITEMS = DATA / "items"
PUBLIC = ROOT / "public"
SRC = ROOT / "src"
CACHE = ROOT / "cache" / "originals"
UA = {"User-Agent": "visual-history-build/0.2 (static site generator; github.com/trusebass/visual-history)"}

def load_json(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def write_json(p, obj, compact=False):
    p = Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        if compact:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(obj, f, ensure_ascii=False, indent=2); f.write("\n")

def keys(name):
    return [x["key"] for x in load_json(DATA / f"{name}.json")]

def load_items(folder=ITEMS):
    """All items as a list of (path, dict), sorted by file name."""
    return [(p, load_json(p)) for p in sorted(Path(folder).glob("*.json"))]

# Free licences only. No fair use, no "NoDerivatives"/"NonCommercial".
LICENCE_OK = re.compile(r"^(Public domain|CC0( 1\.0)?|CC BY(-SA)? \d\.\d( [a-z]{2,3})?|Licence Ouverte( 2\.0)?)$")

def sort_key(it):
    d = it["date"]
    return (d.get("sort", d["start"]), d["end"], it.get("v1", 10**6), it["id"])
