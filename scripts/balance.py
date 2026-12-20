#!/usr/bin/env python3
"""Print the balance table: how many items per region and era (and per type).

    python3 scripts/balance.py                          → data/items/
    python3 scripts/balance.py data/proposed/batch-01   → data/items/ + that batch
    add --md for a Markdown table (for review files and reports)
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, load_items, load_json

ERAS = [("Prehistory", -10**7, -3000), ("Ancient", -3000, 500), ("Medieval", 500, 1500),
        ("Early modern", 1500, 1800), ("Modern", 1800, 1945), ("Since 1945", 1945, 10**4)]

def era(y):
    return next(name for name, a, b in ERAS if a <= y < b)

def main():
    md = "--md" in sys.argv
    folders = [a for a in sys.argv[1:] if not a.startswith("--")]
    items = [it for _, it in load_items()] + [it for f in folders for _, it in load_items(f)]
    regions = load_json(DATA / "regions.json")
    cols = [e[0] for e in ERAS] + ["Total", "Art", "Photo", "Artefact"]
    rows = []
    for r in regions:
        its = [it for it in items if it["region"] == r["key"]]
        c = [sum(1 for it in its if era(it["date"].get("sort", it["date"]["start"])) == e[0]) for e in ERAS]
        t = [sum(1 for it in its if it["type"] == k) for k in ("art", "photo", "artefact")]
        rows.append((r["label"], c + [len(its)] + t))
    tot = [sum(r[1][i] for r in rows) for i in range(len(cols))]
    if md:
        print("| Region | " + " | ".join(cols) + " |"); print("|---" * (len(cols) + 1) + "|")
        for name, v in rows + [("**All**", tot)]:
            print(f"| {name} | " + " | ".join(str(x) if x else "·" for x in v) + " |")
    else:
        w = max(len(r[0]) for r in rows)
        print(" " * w + "  " + " ".join(f"{c[:9]:>9}" for c in cols))
        for name, v in rows + [("All", tot)]:
            print(f"{name:<{w}}  " + " ".join(f"{(x or '·'):>9}" for x in v))
    n = len(items); eu = tot and sum(v[len(ERAS)] for nm, v in rows if nm == "Europe")
    print(f"\n{n} items; Europe {eu / n:.0%}" if n else "")

if __name__ == "__main__":
    main()
