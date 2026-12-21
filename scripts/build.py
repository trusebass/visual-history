#!/usr/bin/env python3
"""Build the website into public/.

    validate data/items  →  make image sizes (only for new/changed items)  →  write
    public/data/index.json + public/data/details/<id>.json  →  copy src/ to public/

Run:  python3 scripts/build.py              (normal build)
      python3 scripts/build.py --no-images  (skip image work; fast, for page edits)
      python3 scripts/build.py --preview data/proposed/batch-01
            (local preview: the site WITH a proposed batch, built into tests/out/preview/;
             public/ and data/ stay untouched. Then: cd tests/out/preview && python3 -m http.server)

Images: the source for item <id> is cache/originals/<id>.<ext>. If it is missing, the
build downloads it from Wikimedia Commons. Results are recorded in data/derived/images.json
(committed), so a fresh clone does not need the originals unless an image changes.
"""
import shutil, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CACHE, DATA, PUBLIC, ROOT, SRC, load_items, load_json, write_json, sort_key, keys

SIZES = (400, 900, 2000)          # longest side in pixels
QUALITY = {400: 72, 900: 76, 2000: 80}
DERIVED = DATA / "derived" / "images.json"
OUT = PUBLIC                      # where the site is written (tests/out/preview for --preview)

def run_validate(folder=None):
    r = subprocess.run([sys.executable, str(ROOT / "scripts" / "validate.py")] + ([str(folder)] if folder else []))
    if r.returncode:
        sys.exit("validate.py failed: fix the items above, then build again.")

def find_original(it):
    for p in sorted(CACHE.glob(it["id"] + ".*")):
        if not p.name.endswith(".part"):
            return p
    return None

def fetch_original(it):
    from fetch_commons import commons_info, download
    # Ask for Commons' ready-made 1920 px copy, not the original: Wikimedia keeps standard widths
    # (…, 960, 1280, 1920, 3840) pre-rendered and rate-limits downloads of full-size originals much
    # more strictly. Our largest image is 2000 px, so 1920 px loses almost nothing.
    info = commons_info(it["image"]["commons"], thumb_width=1920)
    if info["nonfree"]:
        raise SystemExit(f"{it['id']}: Commons marks this file as non-free")
    url = info.get("thumb") or info["url"]
    ext = Path(url.split("?")[0]).suffix.lower() or ".jpg"
    print(f"  downloading {it['id']} from Commons …", flush=True)
    time.sleep(3)                                # steady pace: Wikimedia throttles bursts of downloads
    try:
        return download(url, CACHE / (it["id"] + ext))
    except RuntimeError:
        # Narrower than 1920 px: Commons gave us the original, the most strictly limited kind of download.
        # Fall back to the largest pre-rendered standard width below it (https://w.wiki/GHai).
        smaller = [w for w in (1280, 960, 500) if w < info["width"]]
        if not smaller or "/thumb/" in url:
            raise
        info = commons_info(it["image"]["commons"], thumb_width=smaller[0])
        print(f"    original refused; trying the {smaller[0]} px copy", flush=True)
        return download(info["thumb"], CACHE / (it["id"] + Path(info["thumb"].split("?")[0]).suffix.lower()))

def make_images(it, src):
    from PIL import Image, ImageOps
    Image.MAX_IMAGE_PIXELS = None                     # some scans are > 500 megapixels
    out = OUT / "img" / it["id"]; out.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        if im.format == "JPEG":
            im.draft("RGB", (2600, 2600))                # decode huge JPEGs at a reduced size: much faster
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA"); bg = Image.new("RGB", im.size, (255, 255, 255))
            bg.paste(im, mask=im.split()[-1]); im = bg
        else:
            im = im.convert("RGB")
        w, h = im.size
        for L in sorted(SIZES, reverse=True):
            s = min(1, L / max(w, h))
            im = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS) if s < 1 else im
            im.save(out / f"{L}.webp", "WEBP", quality=QUALITY[L], method=5)
            w2, h2 = im.size; w, h = w2, h2
        small = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    ar = it["image"]["width"] / it["image"]["height"]
    return {"commons": it["image"]["commons"], "ar": round(ar, 4),
            "color": "%02x%02x%02x" % small, "src_bytes": src.stat().st_size}

FAILED = []                                   # images that could not be downloaded this time

def images(items, skip, derived_path):
    derived = load_json(derived_path) if derived_path.exists() else {}
    changed = False
    for it in items:
        meta = derived.get(it["id"])
        done = meta and meta["commons"] == it["image"]["commons"] and all(
            (OUT / "img" / it["id"] / f"{L}.webp").exists() for L in SIZES)
        if done or skip:
            if not done:
                print(f"  ! {it['id']}: images missing (skipped with --no-images)")
            continue
        try:
            src = find_original(it) or fetch_original(it)
        except RuntimeError as e:                    # one stubborn download must not stop the whole build
            print(f"  ! {it['id']}: {e}; skipped, run the build again later", flush=True)
            FAILED.append(it["id"]); continue
        t = time.time()
        derived[it["id"]] = make_images(it, src); changed = True
        print(f"  ✓ {it['id']}  ({time.time() - t:.1f}s)", flush=True)
    ids = {it["id"] for it in items}
    for k in [k for k in derived if k not in ids]:           # item removed → drop its images
        del derived[k]; shutil.rmtree(OUT / "img" / k, ignore_errors=True); changed = True
    for d in (OUT / "img").glob("*"):
        if d.is_dir() and d.name not in ids:
            shutil.rmtree(d)
    if changed:
        write_json(derived_path, dict(sorted(derived.items())))
    return derived

INDEX_FIELDS = ["id", "t", "ty", "th", "rg", "y", "s", "e", "yl", "la", "lo", "ar", "col", "c"]

def index_record(it, meta, T, R, TY):
    d, p = it["date"], it["place"]
    space = p.get("kind") == "space"
    return [it["id"], it.get("short", it["title"]), TY.index(it["type"]), [T.index(t) for t in it["themes"]],
            R.index(it["region"]), d.get("sort", d["start"]),
            0 if d["start"] == d.get("sort", d["start"]) else d["start"],   # 0 = same as the sort year (there is no year 0)
            0 if d["end"] == d["start"] else d["end"], d["label"],          # 0 = same as start
            None if space else round(p["lat"], 3), None if space else round(p["lon"], 3),
            meta["ar"] if meta else round(it["image"]["width"] / it["image"]["height"], 4),
            meta["color"] if meta else "dddddd", it["image"]["credit"]]

def details_record(it):
    im, L = it["image"], it["links"]
    out = {"title": it["title"], "ds": it["description"], "d": im.get("date", ""), "lic": im["license"],
           "src": "https://commons.wikimedia.org/wiki/File:" + im["commons"].replace(" ", "_"),
           "place": it["place"]["name"]}
    for k in ("event", "more"):
        if L.get(k): out[k] = L[k]
    for k in ("culture", "note"):
        if it.get(k): out[k] = it[k]
    return out

def copy_src():
    for p in SRC.rglob("*"):
        if p.is_file() and p.name != ".DS_Store":
            dst = OUT / p.relative_to(SRC); dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, dst)

def main():
    global OUT
    skip = "--no-images" in sys.argv
    t0 = time.time()
    print("1/4 validate"); run_validate()
    items = [it for _, it in load_items()]
    derived_path = DERIVED
    if "--preview" in sys.argv:                                 # add a proposed batch, build elsewhere
        extra = Path(sys.argv[sys.argv.index("--preview") + 1])
        run_validate(extra)
        items += [it for _, it in load_items(extra)]
        OUT = ROOT / "tests" / "out" / "preview"; OUT.mkdir(parents=True, exist_ok=True)
        derived_path = OUT / "derived-images.json"
        if not derived_path.exists() and DERIVED.exists(): shutil.copy2(DERIVED, derived_path)
        for p in (PUBLIC / "img").glob("*"):                    # reuse the images already made
            if not (OUT / "img" / p.name).exists():
                (OUT / "img").mkdir(exist_ok=True); shutil.copytree(p, OUT / "img" / p.name)
    items = sorted(items, key=sort_key)
    print(f"2/4 images ({len(items)} items)"); derived = images(items, skip, derived_path)
    print("3/4 data")
    missing = [it["id"] for it in items if not derived.get(it["id"])]
    if missing:                               # publish only items whose images exist: no empty tiles, no 404s
        print(f"  left out until their images exist: {', '.join(missing)}")
        items = [it for it in items if derived.get(it["id"])]
    T, R, TY = keys("themes"), keys("regions"), keys("types")
    used_t = sorted({t for it in items for t in it["themes"]}, key=T.index)
    index = {"fields": INDEX_FIELDS, "types": load_json(DATA / "types.json"), "themes": load_json(DATA / "themes.json"),
             "regions": load_json(DATA / "regions.json"), "sizes": list(SIZES),
             "items": [index_record(it, derived.get(it["id"]), T, R, TY) for it in items]}
    write_json(OUT / "data" / "index.json", index, compact=True)
    det = OUT / "data" / "details"
    shutil.rmtree(det, ignore_errors=True)
    for it in items:
        write_json(det / f"{it['id']}.json", details_record(it), compact=True)
    print("4/4 page")
    for p in OUT.glob("*"):                                 # clear old page files, keep img/ and data/
        if p.name not in ("img", "data", "derived-images.json"):
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    copy_src()
    page = OUT / "index.html"                 # the title counts the published items: "Human history in 189 depictions"
    page.write_text(page.read_text().replace("{{COUNT}}", str(len(items))))
    size = (OUT / "data" / "index.json").stat().st_size
    print(f"done in {time.time() - t0:.1f}s: {len(items)} items, index.json {size / 1024:.1f} KB "
          f"({size / max(1, len(items)):.0f} B/item), themes in use: {', '.join(used_t)}")
    if FAILED:                                # the site is built, but say clearly what is missing
        sys.exit(f"{len(FAILED)} image(s) could not be downloaded: {', '.join(FAILED)}. Run the build again later.")

if __name__ == "__main__":
    main()
