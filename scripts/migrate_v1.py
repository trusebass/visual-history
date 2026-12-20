#!/usr/bin/env python3
"""One-off: turn the 100 items of v1 into data/items/<id>.json.

Source of truth is v1's index.html (the DATA array), read from the Git tag
`v1-100-depictions`, so this script keeps working after the page moved to src/.
Places (coordinates + region) come from a Wikidata lookup, checked and corrected by
hand in the PLACES table below. Width/height are read from the full-resolution
originals in the folder above the repo, which are also linked into cache/originals/.

Run once:  python3 scripts/migrate_v1.py   (refuses to overwrite existing items)
"""
import json, os, re, shutil, subprocess, sys, unicodedata, urllib.parse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CACHE, DATA, ITEMS, ROOT, write_json

ORIGINALS = ROOT.parent                     # ~/Documents/Visual Inspiration/historical_images/
TAG = "v1-100-depictions"

# n: (place name, lat, lon, kind, region, wikidata of the event)   kind "space" = no point on the map
S = "space"
PLACES = {
    1: ("Athens, Greece", 37.9722, 23.7222, "event", "europe", None),
    2: ("Issus, near İskenderun, Turkey", 36.8379, 36.2111, "event", "west-asia", "Q201526"),
    3: ("Issus, near İskenderun, Turkey", 36.8379, 36.2111, "event", "west-asia", "Q201526"),
    4: ("Western Alps (exact pass uncertain)", 45.6803, 6.8839, "event", "europe", "Q1337302"),
    5: ("Alesia (Alise-Sainte-Reine), France", 47.5372, 4.5003, "event", "europe", "Q131386"),
    6: ("Theatre of Pompey, Rome, Italy", 41.8953, 12.4769, "event", "europe", "Q1025466"),
    7: ("Pompeii, Italy", 40.7486, 14.4847, "event", "europe", "Q2411998"),
    8: ("L'Anse aux Meadows, Newfoundland, Canada", 51.5958, -55.5331, "event", "north-america", None),
    9: ("Battle, East Sussex, England", 50.9144, 0.4878, "event", "europe", "Q83224"),
    10: ("Rütli meadow, Lake Lucerne, Switzerland", 46.9689, 8.5942, "event", "europe", None),
    11: ("Grunwald, Poland", 53.4861, 20.1247, "event", "europe", "Q33570"),
    12: ("Reims Cathedral, France", 49.2536, 4.0339, "event", "europe", None),
    13: ("Constantinople (Istanbul), Turkey", 41.0300, 28.9350, "event", "europe", "Q160077"),
    14: ("Guanahani (San Salvador Island), Bahamas", 24.0500, -74.5000, "event", "mesoamerica", None),
    15: ("Worms, Germany", 49.6319, 8.3653, "event", "europe", "Q536822"),
    16: ("Tower of London, England", 51.5081, -0.0759, "event", "europe", None),
    17: ("Gulf of Patras, off Nafpaktos, Greece", 38.2000, 21.3000, "event", "europe", "Q165425"),
    18: ("Breda, Netherlands", 51.5833, 4.7833, "event", "europe", "Q431488"),
    19: ("Münster, Germany", 51.9622, 7.6281, "event", "europe", None),
    20: ("Red Square, Moscow, Russia", 55.7539, 37.6208, "event", "europe", None),
    21: ("Monplaisir Palace, Peterhof, Russia", 59.8846, 29.9087, "event", "europe", None),
    22: ("Plains of Abraham, Quebec City, Canada", 46.8017, -71.2200, "event", "north-america", "Q311726"),
    23: ("Independence Hall, Philadelphia, USA", 39.9489, -75.1500, "event", "north-america", "Q127912"),
    24: ("Washington Crossing, Delaware River, USA", 40.3000, -74.8734, "event", "north-america", "Q7971587"),
    25: ("Yorktown, Virginia, USA", 37.2308, -76.5025, "event", "north-america", "Q459447"),
    26: ("Jeu de Paume, Versailles, France", 48.8010, 2.1239, "event", "europe", "Q60022"),
    27: ("Bastille, Paris, France", 48.8531, 2.3692, "event", "europe", "Q6539"),
    28: ("Paris, France", 48.8517, 2.3405, "event", "europe", None),
    29: ("Gotthard Pass, Switzerland", 46.5594, 8.5617, "event", "europe", None),
    30: ("Great St Bernard Pass, Switzerland/Italy", 45.8686, 7.1706, "event", "europe", None),
    31: ("Notre-Dame de Paris, France", 48.8530, 2.3498, "event", "europe", "Q973118"),
    32: ("Off Cape Trafalgar, Spain", 36.2500, -6.2000, "event", "europe", "Q171416"),
    33: ("Príncipe Pío hill, Madrid, Spain", 40.4213, -3.7206, "event", "europe", "Q181146"),
    34: ("Old Smolensk Road (Vyazma), Russia", 55.2100, 34.2900, "event", "europe", None),
    35: ("Waterloo, Belgium", 50.6781, 4.4122, "event", "europe", "Q48314"),
    36: ("Bank of Arguin, off Mauritania", 19.9000, -16.7500, "event", "west-africa", "Q1572828"),
    37: ("Saint-Loup-de-Varennes, France", 46.7269, 4.8572, "made", "europe", None),
    38: ("Paris, France", 48.8566, 2.3522, "event", "europe", None),
    39: ("River Thames, Rotherhithe, London", 51.5005, -0.0511, "event", "europe", None),
    40: ("Boulevard du Temple, Paris, France", 48.8656, 2.3653, "made", "europe", None),
    41: ("Balaklava, Crimea", 44.5718, 33.5731, "event", "europe", "Q464512"),
    42: ("Near Sevastopol, Crimea", 44.5560, 33.6500, "made", "europe", None),
    43: ("White House, Washington, D.C., USA", 38.8977, -77.0365, "event", "north-america", None),
    44: ("Cerro de las Campanas, Querétaro, Mexico", 20.5939, -100.4089, "event", "mesoamerica", None),
    45: ("Promontory Summit, Utah, USA", 41.6181, -112.5511, "event", "north-america", "Q1753108"),
    46: ("Hall of Mirrors, Versailles, France", 48.8049, 2.1204, "event", "europe", "Q10354157"),
    47: ("Rorke's Drift, KwaZulu-Natal, South Africa", -28.3580, 30.5366, "event", "southern-africa", "Q1123353"),
    48: ("Champ de Mars, Paris, France", 48.8583, 2.2945, "made", "europe", None),
    49: ("Würzburg, Germany", 49.7820, 9.9326, "made", "europe", None),
    50: ("Kill Devil Hills, North Carolina, USA", 36.0144, -75.6680, "event", "north-america", None),
    51: ("San Francisco, California, USA", 37.7749, -122.4194, "event", "north-america", "Q211386"),
    52: ("Southampton, England", 50.8998, -1.4043, "event", "europe", None),
    53: ("Weddell Sea, Antarctica", -68.6980, -52.4440, "event", "global", None),
    54: ("Château Wood, near Ypres, Belgium", 50.8460, 2.9440, "made", "europe", None),
    55: ("Nevsky Prospect, Petrograd (Saint Petersburg), Russia", 59.9343, 30.3351, "event", "europe", None),
    56: ("Sobral, Brazil", -3.6886, -40.3497, "made", "south-america", None),
    57: ("Wall Street, New York, USA", 40.7069, -74.0113, "event", "north-america", "Q201684"),
    58: ("Caltech, Pasadena, California, USA", 34.1377, -118.1253, "made", "north-america", None),
    59: ("Stratford, Texas, USA", 36.3364, -102.0716, "event", "north-america", None),
    60: ("Lakehurst, New Jersey, USA", 40.0304, -74.3257, "event", "north-america", "Q3182723"),
    61: ("Omaha Beach, Normandy, France", 49.3694, -0.8711, "event", "europe", "Q16470"),
    62: ("Trinity Site, New Mexico, USA", 33.6772, -106.4753, "event", "north-america", "Q207342"),
    63: ("Mount Suribachi, Iwo Jima, Japan", 24.7517, 141.2892, "event", "east-asia", "Q180182"),
    64: ("Nagasaki, Japan", 32.7737, 129.8636, "event", "east-asia", None),
    65: ("White Sands, New Mexico, USA (launch site)", 32.3800, -106.4800, "made", "north-america", None),
    66: ("Tempelhof Airport, Berlin, Germany", 52.4731, 13.4039, "event", "europe", "Q151349"),
    67: ("Baikonur Cosmodrome, Kazakhstan (launch site)", 45.9200, 63.3420, "event", "central-asia", None),
    68: ("Berlin, Germany", 52.5044, 13.4411, "event", "europe", "Q5086"),
    69: ("Lincoln Memorial, Washington, D.C., USA", 38.8893, -77.0502, "event", "north-america", "Q1128871"),
    70: ("Lunar orbit (Apollo 8)", None, None, S, "global", None),
    71: ("Sea of Tranquillity, Moon", None, None, S, "global", None),
    72: ("Space (Apollo 17)", None, None, S, "global", None),
    73: ("Space (Voyager 1 and 2)", None, None, S, "global", None),
    74: ("Mount St. Helens, Washington, USA", 46.1912, -122.1944, "event", "north-america", "Q778218"),
    75: ("Off Cape Canaveral, Florida, USA", 28.6400, -80.2800, "event", "north-america", "Q858145"),
    76: ("Chernobyl, Ukraine", 51.3894, 30.0992, "event", "europe", "Q486"),
    77: ("Brandenburg Gate, Berlin, Germany", 52.5163, 13.3777, "event", "europe", None),
    78: ("Space (Voyager 1, 6 billion km from Earth)", None, None, S, "global", None),
    79: ("CERN, Meyrin, Switzerland", 46.2333, 6.0556, "made", "europe", None),
    80: ("Space (Hubble Space Telescope)", None, None, S, "global", None),
    81: ("Space (Hubble Space Telescope)", None, None, S, "global", None),
    82: ("Lower Manhattan, New York, USA", 40.7115, -74.0134, "event", "north-america", None),
    83: ("IBM Almaden Research Center, San Jose, USA", 37.2109, -121.8079, "made", "north-america", None),
    84: ("Paranal Observatory (VLT), Chile", -24.6272, -70.4042, "made", "south-america", None),
    85: ("Tahrir Square, Cairo, Egypt", 30.0444, 31.2357, "event", "north-africa", "Q29198"),
    86: ("CERN, Meyrin, Switzerland", 46.2353, 6.0547, "made", "europe", None),
    87: ("Gale crater, Mars", None, None, S, "global", None),
    88: ("Space (Cassini, at Saturn)", None, None, S, "global", None),
    89: ("Space (New Horizons, at Pluto)", None, None, S, "global", None),
    90: ("Space (Event Horizon Telescope, worldwide)", None, None, S, "global", None),
    91: ("Wuhan, China (where the outbreak was first identified)", 30.5950, 114.2975, "event", "east-asia", None),
    92: ("Jezero crater, Mars", None, None, S, "global", None),
    93: ("Space (James Webb Space Telescope)", None, None, S, "global", None),
    94: ("Space (James Webb Space Telescope)", None, None, S, "global", None),
    95: ("Space (Event Horizon Telescope, worldwide)", None, None, S, "global", None),
    96: ("Dallas, Texas, USA", 32.7767, -96.7970, "made", "north-america", "Q2620078"),
    97: ("Starbase, Boca Chica, Texas, USA", 25.9971, -97.1554, "event", "north-america", None),
    98: ("Vera C. Rubin Observatory, Cerro Pachón, Chile", -30.2446, -70.7494, "made", "south-america", None),
    99: ("Kennedy Space Center, Florida, USA", 28.6272, -80.6208, "event", "north-america", None),
    100: ("Space (Artemis II, behind the Moon)", None, None, S, "global", None),
}

# Q-ids of each item's "event" Wikipedia article, looked up once via the Wikipedia API
WIKIDATA = json.loads((Path(__file__).parent / "v1_wikidata.json").read_text())

def slug(s):
    s = unicodedata.normalize("NFKD", s.replace("'", "").replace("’", "")).encode("ascii", "ignore").decode()
    s = re.sub(r"\(.*?\)", "", s) if len(s) > 40 else s
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return re.sub(r"^the-", "", s)

def wiki_title(u):
    return urllib.parse.unquote(u.rsplit("/wiki/", 1)[1]).replace("_", " ")

def main():
    if any(ITEMS.glob("*.json")) and "--force" not in sys.argv:
        sys.exit("data/items/ already has items. Use --force to overwrite.")
    html = subprocess.run(["git", "show", f"{TAG}:index.html"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    D = json.loads(re.search(r"^const DATA = (\[.*\]);$", html, re.M).group(1))
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    originals = {int(p.name[:3]): p for p in ORIGINALS.iterdir() if re.match(r"^\d{3} - ", p.name)}
    CACHE.mkdir(parents=True, exist_ok=True)
    ids, order = set(), []
    for d in D:
        n = d["n"]; name, lat, lon, kind, region, qid = PLACES[n]
        iid = slug(d["t"])
        if iid in ids: iid = f"{iid}-{d['d'].lower().replace(' ', '')}"
        assert iid not in ids, iid
        ids.add(iid); order.append(iid)
        orig = originals[n]
        with Image.open(orig) as im:
            w, h = im.size
        if abs(w / h - d["ar"]) > 0.01:
            print(f"  note: {iid} aspect {w / h:.4f} differs from v1 {d['ar']}")
        dst = CACHE / (iid + orig.suffix.lower())
        if not dst.exists():
            try: os.link(orig, dst)
            except OSError: shutil.copy2(orig, dst)
        place = {"name": name, "kind": kind}
        if kind != S: place.update(lat=lat, lon=lon)
        item = {
            "id": iid, "title": d["t"], "type": d["ty"], "themes": d["th"], "region": region,
            "date": {"start": d["y"], "end": d["y"], "label": d["yl"],
                     "precision": "circa" if d["yl"].startswith("c.") else "year"},
            "place": place,
            "image": {"commons": wiki_title(d["src"]).removeprefix("File:"), "credit": d["c"], "date": d["d"],
                      "license": d["lic"], "width": w, "height": h},
            "links": {"event": d["ev"], "more": d["mo"]},
            "description": d["ds"],
            "v1": n,
        }
        qid = WIKIDATA.get(str(n)) or qid
        if qid: item["wikidata"] = qid
        write_json(ITEMS / f"{iid}.json", item)
    write_json(DATA / "v1-order.json", order)
    print(f"wrote {len(order)} items to data/items/ and data/v1-order.json")

if __name__ == "__main__":
    main()
