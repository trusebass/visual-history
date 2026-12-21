# Night report: v2 foundation (night of 20–21 December 2026)

Everything is on the branch **`v2-foundation`** (pushed). Nothing was pushed or merged to
`main`, no tag was pushed, nothing was changed in Cloudflare or DNS.

## 1. What was done

### Phase 0: safety net
- Tag **`v1-100-depictions`** on the old `main` (local only, not pushed: `git push origin v1-100-depictions` when you're happy).
- `_og_compare.jpg` removed (on `v2-foundation`).
- Branch **`v1-live`** (local, not pushed): v1 exactly as it is, plus a `wrangler.jsonc` naming a
  *second* Worker `visual-history-v1`. This is the way to keep v1 online at `100.history.truijens.ch`
  (steps in §4).

### Phase 1: new structure, v1 migrated (no visible change)
```
data/items/<id>.json   100 files, one per item     scripts/build.py      validate → images → JSON → page
data/*.json            themes, types, regions      scripts/validate.py   schema + sanity checks
src/                   page source (modules)       scripts/migrate_v1.py the one-off migration
public/                built site (committed)      scripts/draft_item.py new item from a Wikipedia article
wrangler.jsonc         serve ./public              scripts/balance.py    region × era table
CLAUDE.md              rules for future sessions   tests/                smoke + performance tests
```
- **Migration:** the 100 items were read from v1's `index.html` (the source of truth), not from the
  old `build/` files. Each got a region, a place with coordinates, a date range and its image size.
  Coordinates came from Wikidata, then I checked every one by hand (Wikidata often gives the museum,
  or the centre of a whole country; e.g. Nagasaki came back as Hiroshima).
- **Images:** WebP in three sizes (400 / 900 / 2000 px, longest side), 35 MB in total. The gallery uses
  `srcset`, so a phone loads the 400 or 900 version. Each tile shows the image's average colour while loading.
- **Data in the browser:** `data/index.json` holds what all views need (15 KB for 100 items,
  ~154 bytes per item). Description, links and licence load from `data/details/<id>.json` when an
  image is opened, prefetched on hover/press like the images.
- **Page:** v1's single file was split into `src/js/*.js` modules (state, data, gallery, timeline,
  lightbox, controls, map, scale, main). Same look, same features, same keyboard shortcuts.
  Your header text is unchanged (it lives in `src/js/main.js`).
- **Adding an item now =** one JSON file in `data/items/` + `python3 scripts/build.py`.

### Phase 2: artefacts and the map
- New type **Artefact** (key `F` for "finds", terracotta colour). Type buttons and topic chips are
  built from the data: "Artefacts" appears as soon as the first artefact is in `data/items/`
  (none of the v1 items is one, so on the live data you won't see it yet; the synthetic test shows it).
- New topics **Culture & Religion** and **Trade & Daily Life** (keys 7 and 8, shown once used).
- **Map view** (key `M`): MapLibre GL 5.24.2 from jsDelivr, OpenFreeMap "positron" base reduced to
  land, water, borders and English country names. Both load only when the map is first opened.
  - clustering (tap a cluster to zoom in; items at the same spot open a list card)
  - tap a point → preview card → tap → image view
  - **time window strip** at the top: drag the window, drag its edges, or tap to move it there
  - 16 space images have no map point; a button "In space · 16" lists them.
- Image view: **"Show on the map"** next to "Show on the timeline"/"Show in the gallery"
  (keys `V` and `M`). Every item has a shareable link: `#/item/<id>`, e.g. `#/item/rosetta-stone`.

### Phase 3: scale
- **Virtualisation:** gallery and timeline compute positions for all items, but create elements only
  for those within ~1.5 screens. With 2,000 items: at most 68–75 tile elements in the page.
- **Deep time:** `src/js/scale.js` is a piecewise scale with era breaks
  (100,000 BC · 10,000 BC · 3000 BC · AD 1 · 1500 · 1900). Each era gets a share of the width from
  how many items it holds (60%) and how long it is (40%, square root).
  - map time window: ticks and window positions use this scale, era labels underneath, `//` where
    time is strongly compressed
  - timeline: keeps v1's log-gap spacing between neighbours (as the brief asked), and marks era
    breaks on the axis with a label, plus a `//` marker with "≈ 6,637 years" over long gaps
  - overview strip: ticks stay at their timeline positions (as in v1), labels are the era breaks.

## 2. How to look at it
```bash
cd ~/Documents/Visual\ Inspiration/historical_images/website
git switch v2-foundation
cd public && python3 -m http.server 8000      # then open http://localhost:8000
```
Batch-01 preview (the site **with** the 48 proposed items, built into `tests/out/preview/`,
nothing committed): see `review/batch-01.md`.

**Cloudflare preview (works since 21 Dec):** https://v2-foundation-visual-history.sebastian-truijens.workers.dev
Every push to `v2-foundation` updates it in about a minute. `python3 tests/smoke.py <URL>` tests it.

## 3. Test results
All run at the end of the night on `v2-foundation`.

**Data and build**
```
$ python3 scripts/validate.py
100/100 items valid ✓
$ python3 scripts/validate.py data/proposed/batch-01
48/48 items valid ✓
$ python3 scripts/build.py
1/4 validate · 2/4 images (100 items) · 3/4 data · 4/4 page
done: 100 items, index.json 15.1 KB (154 B/item)
```
(A build from scratch, with all images, takes about 25 s and makes 35 MB of WebP.)

**Smoke test** (`python3 tests/smoke.py`, Chromium, desktop 1440×900 and phone 390×844 with touch):
```
desktop: PASS
  ✓ gallery: 100 items, 33 tile elements in the page
  ✓ image view opens with description, URL 'last-day-of-pompeii'
  ✓ 'Show on the timeline' → timeline centred at 79 AD, highlighted 'The Last Day of Pompeii'
  ✓ overview strip tap moves the timeline (79 AD → 2020); 18 card elements
  ✓ 'Show on the map' → map flies to 'SARS-CoV-2 under the Microscope', preview card shown
  ✓ time window: 399 BC – 2026 · 84 images → 399 BC – 1664 · 19 images (points 84 → 19)
  ✓ tapping a map point shows a preview card
  ✓ from the map: image view → 'Show on the timeline'
  ✓ 'Show in the gallery' → gallery with the item highlighted
  ✓ type filter 'Photographs' → 57 / 100
  ✓ keyboard: T, M, G, R, 1, 0, A, ?, Esc
  ✓ shared link #/item/death-of-socrates opens that image
  ✓ console errors: 0
phone: PASS
  ✓ gallery: 100 items, 32 tile elements in the page
  ✓ image view opens with description, URL 'last-day-of-pompeii'
  ✓ 'Show on the timeline' → timeline centred at 79 AD, highlighted 'The Last Day of Pompeii'
  ✓ overview strip tap moves the timeline (79 AD → 2015); 6 card elements
  ✓ 'Show on the map' → map flies to 'The ATLAS Detector at the LHC', preview card shown
  ✓ time window: 399 BC – 2026 · 84 images → 399 BC – 1664 · 19 images (points 84 → 19)
  ✓ tapping a map points shows a preview card
  ✓ from the map: image view → 'Show on the timeline'
  ✓ 'Show in the gallery' → gallery with the item highlighted
  ✓ type filter 'Photographs' → 57 / 100
  ✓ shared link #/item/death-of-socrates opens that image
  ✓ console errors: 0
```

**Phase 3 test with 2,000 synthetic items** (`python3 tests/perf.py`; the fake items live only in
`tests/out/`, which git ignores):
```
2000 synthetic items in /Users/peque/Documents/Visual Inspiration/historical_images/website/tests/out/synthetic (287 KB index)
desktop 1440×900: PASS
  gallery (2000 items, page height 126,876 px): tile elements while scrolling: min 29, max 68, samples [29, 60, 52, 62, 65, 59, 61, 55, 34]
  gallery frame times while wheel-scrolling: {'frames': 155, 'avg': 26, 'p95': 52, 'fps': 38}
  timeline (track width 403,959 px): card elements while scrolling: min 11, max 36, samples [11, 28, 28, 28, 32, 34, 33, 33, 17]
  timeline frame times while jumping through: {'frames': 52, 'avg': 48.4, 'p95': 66, 'fps': 21}
  overview strip labels: ['74,504 BC', '3,000 BC', 'AD 1', '1000', '1500', '1800', '1900', '1950', '2026']  (+2 '//' compressed-time markers)
  axis era markers near the start: ['≈ 6,637 years', '≈ 2,815 years', '≈ 3,236 years', '3,000 BC', 'AD 1', '1500', '1900']
  map strip labels: ['74,504 BC', '10,000 BC', '3,000 BC', 'AD 1', '1500', '1900', '2026']
  map time window: 1912 → 1297 points (AD 608 – 2026 · 1297 images); frame times while dragging: {'frames': 28, 'avg': 32.1, 'p95': 35.3, 'fps': 31}
  type buttons: ['All', 'Art', 'PhotographsPhotos', 'ArtefactsFinds']
  console errors: 0
phone 390×844: PASS
  gallery (2000 items, page height 108,856 px): tile elements while scrolling: min 31, max 75, samples [31, 66, 67, 64, 62, 65, 68, 63, 36]
  gallery frame times while wheel-scrolling: {'frames': 174, 'avg': 16.9, 'p95': 18.6, 'fps': 59}
  timeline (track width 378,598 px): card elements while scrolling: min 3, max 12, samples [3, 8, 9, 9, 9, 10, 11, 11, 5]
  timeline frame times while jumping through: {'frames': 147, 'avg': 17.8, 'p95': 18.6, 'fps': 56}
  overview strip labels: ['74,504 BC', 'AD 1', '1500', '1900', '2026']  (+2 '//' compressed-time markers)
  axis era markers near the start: ['≈ 6,637 years', 'AD 1', '1500', '1900']
  map strip labels: ['74,504 BC', '10,000 BC', 'AD 1', '1500', '1900', '2026']
  map time window: 1912 → 1297 points (AD 608 – 2026 · 1297 images); frame times while dragging: {'frames': 30, 'avg': 36.1, 'p95': 83.3, 'fps': 28}
  type buttons: ['All', 'Art', 'PhotographsPhotos', 'ArtefactsFinds']
  console errors: 0
```
Tile elements stay far below 150 (max 75). Frame rates are from headless Chromium with
software rendering on this Mac, so they are lower bounds; the phone profile reaches ~60 fps.

**Deep-time screenshot** (`tests/out/perf-phone-timeline-deeptime.png`): the overview strip on top
runs from "74,504 BC" to "2026"; the bold era labels "AD 1", "1500" and "1900" sit on it, and two
slanted `//` marks show where the scale squeezes deep time (just after 74,504 BC and at 1500). Below,
the first card is dated 74,504 BC, a faint large "74,504 BC" watermark runs behind the axis, and the
next card (73,8… BC) peeks in from the right. The legend shows Artwork, Photograph and the new
Artefact (terracotta). On desktop the strip also shows "3,000 BC", "1000", "1800" and "1950", and the
axis has `//` markers labelled "≈ 6,637 years" and "≈ 2,815 years" between cards.
The map screenshot shows clusters on all continents, the time strip with
"74,504 BC · 10,000 BC · AD 1 · 1500 · 1900 · 2026", the window set to "AD 608 – 2026 · 1297 images",
and the button "In space · 88".

**Batch-01:** 48 items in `data/proposed/batch-01/`, review list in `review/batch-01.md`.
With it, Europe drops from 46% to 31% of all items; Africa goes from 3 to 26 items, the Americas
before 1500 from 2 to 23. Still empty: South Asia, Southeast Asia, Oceania, Australia (next batches).

	
## 4. Decisions to confirm
Each is a choice I made so I could keep going. All are easy to change.

1. **Cloudflare preview: fixed (21 Dec).** Your build log showed that branch builds run
   `npx wrangler preview`, which needs a `previews` block in `wrangler.jsonc`. An empty `"previews": {}`
   fixed it. Preview: https://v2-foundation-visual-history.sebastian-truijens.workers.dev (public but marked `noindex`). The smoke test passes there on desktop and
   phone with 0 console errors. Still worth doing: delete the leftover Route `history.truijens.ch/`.
2. **Repo layout (§3.1) as proposed, `public/` committed** (Cloudflare needs no build step).
3. **v1 online at `100.history.truijens.ch`:** branch `v1-live` is ready (local). Steps for you:
   (a) `git push origin v1-live v1-100-depictions`; (b) Workers & Pages → Create → Import a
   repository → `trusebass/visual-history`, **production branch `v1-live`**, Worker name
   `visual-history-v1`, no build command, deploy command `npx wrangler deploy`;
   (c) in that Worker: Settings → Domains & Routes → Add → Custom domain → `100.history.truijens.ch`.
   Open question: v1's link-preview tags still say `https://history.truijens.ch/`. Keep them,
   or point them to `100.`?
4. **Places of the v1 items** (Wikidata, checked by hand). The judgement calls:
   - Leif Erikson → L'Anse aux Meadows (Newfoundland), not Greenland
   - Constantinople 1453 → region *Europe* (the city's historic core is on the European side)
   - Raft of the Medusa → the wreck site off Mauritania (*West Africa*)
   - Eclipse plate 1919 → Sobral, Brazil (I believe the famous plate is from Sobral, not Príncipe: please check)
   - SARS-CoV-2 → Wuhan (outbreak first identified), not the NIAID lab in Montana
   - First exoplanet → Paranal (VLT), Chile; Rubin first look → Cerro Pachón; 2024 eclipse → Dallas (where NASA's photographer was)
   - Sputnik → Baikonur; first photo from space → White Sands launch site
   - Titanic → Southampton (the photo shows the departure, not the sinking)
   - Endurance → Weddell Sea, region *Global* (there is no Antarctica region)
   - **16 space images** (Earthrise, Moon landing, Hubble, Webb, Mars rovers, black holes …) have
     no map point; the map shows a button "In space · 16" listing them.
5. **Item ids** are made from the titles (e.g. `a-man-on-the-moon-apollo-11`). They become
   permanent once shared links exist: rename now if you want shorter ones.
6. **Header text unchanged.** Note: it counts "43 paintings and 57 photographs"; once artefacts
   arrive, that sentence no longer covers everything. New wording is your call (§2.6). The stats
   line already shows an "artefacts" count when there are any.
7. **Map:** "atlas" look, chosen by you on 21 Dec after the Mapbox comparison (`review/map-options.md`):
   a globe with Natural Earth shaded relief, sharp vector water on top, dashed borders, English country
   names. MapLibre and the base map come from jsDelivr / OpenFreeMap (free, no key). Clusters stop
   merging above zoom 11; beyond that a tap lists the items at that spot.
8. **Topics:** *Culture & Religion* and *Trade & Daily Life* added (keys 7, 8). Topic chips and type
   buttons only appear when at least one item uses them. When the bar is too wide (now possible on a
   1440 px screen), the topics collapse into "Topics ▾", as v1 did below 1180 px.
9. **Artefacts:** key `F`, label "Finds" on phones, terracotta colour (#c0602b) on the timeline,
   overview strip and map.
10. **Deep time on the timeline:** I kept v1's log-gap spacing (the brief asked for it) and added
    labelled era markers plus `//` markers over gaps ≥ 1,000 years. A stricter alternative: put the
    timeline itself on the piecewise scale. Say if you prefer that.
11. **Details as one small file per item** (`data/details/<id>.json`). Cloudflare's free plan allows
    20,000 files per deployment; with 4 files per item that's ~4,900 items. Before that, details
    should be bundled (e.g. 50 per file). No action needed now.
12. **Image quality:** WebP quality 72 / 76 / 80 for 400 / 900 / 2000 px; v1 used JPEG 78 / 82.
    I looked at several and saw no difference; tell me if anything looks soft.
13. **Batch-01:** monuments (pyramids, Machu Picchu, Cahokia …) are typed *artefact*, since they are
    physical remains, as the brief's examples (Lalibela, Nazca, Moai) suggest. The two colonial-era
    manuscripts painted by Indigenous artists (Codex Mendoza, Lienzo de Tlaxcala) are typed *art*.
    Contested objects have a `note` (Rosetta Stone, Benin Bronzes, Nok). No human remains: the
    Tutankhamun mask is the object, not the mummy.


## 5. What's next (updated 21 Dec, evening)
Done since the afternoon: batch-02 approved and merged; the header reads "Human history in N depictions"
(N counted by the build) with your new intro; the link preview describes artworks, photographs and artefacts;
the timeline fixes (gap labels on the axis, no overlapping overview labels, switching type keeps your
place, no empty scrolling at the end, the background year only shows short dates).
You asked for the remaining batches without review, so they went straight into `data/items/`:

| Batch | Items | Record | Total after | Europe share |
|---|---|---|---|---|
| 03 Oceania, Australia, Central Africa | 26 | `review/batch-03.md` | 222 | 21% |
| 04 Art beyond Europe | 25 | `review/batch-04.md` | 247 | 19% |
| 05 Photographs beyond Europe and the US | 17 | `review/batch-05.md` | 264 | 17% |

Each record lists what was left out and why, plus the balance before and after.
1. **You:** skim the three records when you have time; strike an item by deleting its JSON file and rebuilding.
   The judgement calls are at the top of each record (e.g. Gandhi and Sukarno appear in two event photos of batch 05).
2. **You:** skim decisions 2–13 above. Delete the leftover Route `history.truijens.ch/` in Cloudflare.
3. Merge `v2-foundation` into `main` only when you say so. Push the tag `v1-100-depictions` and set up
   `100.history.truijens.ch` (decision 3).
4. Still thin: Central Africa (3 items), East Africa (6), Southern Africa (6), Australia (7); photographs
   from Africa (2) and from before 1945 outside Europe/North America. The Iranian Revolution, Ghana 1957,
   Brasília and the 1923 Kantō earthquake failed under Wikimedia rate limits and are worth another try.
5. Optional: the link-preview image is still v1's Leif Erikson picture; the Akbarnama and Hejaz Railway images are 500 px copies
   (Commons refused the larger one) and could be re-fetched later.
6. Later / optional: a "play" button that slides the map time window through history; per-item
   link previews; hosting the map tiles ourselves (PMTiles on R2) to have no third party at runtime.
