#!/usr/bin/env python3
"""Look up a Wikimedia Commons file: licence, artist, size and download URL.

Run:  python3 scripts/fetch_commons.py "Benin bronze plaque.jpg"   → prints JSON
Used by build.py (to download missing images) and when adding new items.
"""
import html, json, re, sys, time
from pathlib import Path
import requests
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import UA

API = "https://commons.wikimedia.org/w/api.php"

def _pause(seconds, why):
    # Wikimedia sometimes asks for very long pauses; cap them and say so, so the build never looks frozen
    seconds = min(seconds, 300)
    if seconds >= 20:
        print(f"    (Wikimedia: {why}, waiting {seconds}s)", flush=True)
    time.sleep(seconds)

def _get(params, tries=8):
    # Wikimedia rate-limits busy clients (HTTP 429): go slowly and wait as long as it asks
    params = dict(params, format="json")
    for a in range(tries):
        time.sleep(1)
        try:
            r = requests.get(API, params=params, headers=UA, timeout=60)
            if r.ok and "json" in r.headers.get("content-type", ""):
                j = r.json()
                if "error" not in j:
                    return j
            wait = int(r.headers.get("retry-after", 0) or 0)
        except requests.RequestException:
            wait = 0
        _pause(wait + 8 * (a + 1), "busy")
    raise RuntimeError(f"Commons API failed for {params.get('titles')}")

def strip_html(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()

def normalise_licence(short):
    s = (short or "").strip()
    if re.match(r"(?i)^(public domain|pd|cc0)", s):
        return "CC0" if s.upper().startswith("CC0") else "Public domain"
    s = s.replace("CC-BY", "CC BY").replace("cc-by", "CC BY")
    return s

def commons_info(filename, thumb_width=None):
    """Metadata of one Commons file. thumb_width → also a scaled download URL (saves bandwidth)."""
    p = {"action": "query", "titles": "File:" + filename, "prop": "imageinfo",
         "iiprop": "url|size|extmetadata|mime"}
    if thumb_width:
        p["iiurlwidth"] = thumb_width
    j = _get(p)
    page = next(iter(j["query"]["pages"].values()))
    if "imageinfo" not in page:
        raise LookupError(f"Commons has no file named {filename!r}")
    ii = page["imageinfo"][0]; m = ii.get("extmetadata", {})
    val = lambda k: strip_html(m.get(k, {}).get("value", ""))
    return {
        "file": filename,
        "page": ii["descriptionurl"],
        "url": ii["url"],
        "thumb": ii.get("thumburl"),
        "width": ii["width"], "height": ii["height"], "mime": ii.get("mime"),
        "license": normalise_licence(val("LicenseShortName")),
        "artist": val("Artist"),
        "credit": val("Credit"),
        "date": val("DateTimeOriginal"),
        "restrictions": val("Restrictions"),
        "nonfree": val("NonFree").lower() == "true",
    }

def download(url, dest):
    dest = Path(dest); dest.parent.mkdir(parents=True, exist_ok=True)
    for a in range(5):
        try:
            with requests.get(url, headers=UA, timeout=(20, 60), stream=True) as r:
                if r.status_code == 429:
                    _pause(int(r.headers.get("retry-after", 0) or 0) + 10 * (a + 1), "rate limit"); continue
                r.raise_for_status()
                tmp = dest.with_suffix(dest.suffix + ".part")
                with open(tmp, "wb") as f:
                    for chunk in r.iter_content(1 << 16):
                        f.write(chunk)
                tmp.rename(dest); return dest
        except requests.RequestException as e:
            print(f"    (download error: {type(e).__name__}, retrying)", flush=True)
            time.sleep(3 * (a + 1))
    raise RuntimeError(f"download failed: {url}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    print(json.dumps(commons_info(sys.argv[1]), indent=2, ensure_ascii=False))
