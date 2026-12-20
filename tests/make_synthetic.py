#!/usr/bin/env python3
"""Make a throw-away copy of public/ with ~2,000 fake items, for performance tests.

    python3 tests/make_synthetic.py [N] [out_dir]      (default: 2000, tests/out/synthetic)

The fake items reuse the real images (via symbolic links), spread over 75,000 BC – 2026
with a deep-time tail, all three types, random places and topics. Nothing is written to
data/items/: the copy lives in tests/out/ (git-ignored).
"""
import json, os, random, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "tests" / "out" / "synthetic"

def main():
    pub = ROOT / "public"
    idx = json.loads((pub / "data" / "index.json").read_text())
    F = {f: i for i, f in enumerate(idx["fields"])}
    real = idx["items"]
    if OUT.exists(): shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for p in pub.iterdir():                       # page files are copied, images/details are linked
        if p.name in ("img", "data"): continue
        (shutil.copytree if p.is_dir() else shutil.copy2)(p, OUT / p.name)
    (OUT / "img").mkdir(); (OUT / "data" / "details").mkdir(parents=True)
    rnd = random.Random(42)
    # years: a few deep-time items, more and more towards the present
    def year():
        r = rnd.random()
        if r < 0.03: return -rnd.randint(10000, 75000)
        if r < 0.10: return -rnd.randint(3000, 10000)
        if r < 0.25: return -rnd.randint(1, 3000)
        if r < 0.45: return rnd.randint(1, 1500)
        if r < 0.75: return rnd.randint(1500, 1900)
        return rnd.randint(1900, 2026)
    def label(y): return f"{-y:,} BC" if y < 0 else (f"AD {y}" if y < 1000 else str(y))
    rows = []
    for k in range(N):
        src = real[k % len(real)]
        y = year(); y = y or 1
        row = list(src)
        sid = f"syn-{k:04d}"
        row[F["id"]] = sid; row[F["t"]] = f"Synthetic item {k} ({src[F['t']][:30]})"
        row[F["y"]] = y; row[F["s"]] = y; row[F["e"]] = y; row[F["yl"]] = label(y)
        row[F["ty"]] = rnd.choice([0, 0, 1, 1, 2])
        row[F["th"]] = sorted(rnd.sample(range(len(idx["themes"])), rnd.randint(1, 2)))
        if rnd.random() < 0.05: row[F["la"]] = row[F["lo"]] = None
        else: row[F["la"]] = round(rnd.uniform(-45, 65), 3); row[F["lo"]] = round(rnd.uniform(-170, 175), 3)
        rows.append(row)
        os.symlink(pub / "img" / src[F["id"]], OUT / "img" / sid)
        os.symlink(pub / "data" / "details" / f"{src[F['id']]}.json", OUT / "data" / "details" / f"{sid}.json")
    rows.sort(key=lambda r: (r[F["y"]], r[F["id"]]))
    idx["items"] = rows
    (OUT / "data" / "index.json").write_text(json.dumps(idx, separators=(",", ":"), ensure_ascii=False))
    print(f"{N} synthetic items in {OUT} ({(OUT / 'data' / 'index.json').stat().st_size / 1024:.0f} KB index)")

if __name__ == "__main__":
    main()
