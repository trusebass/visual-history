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
Batch-01 preview (the site **with** the 49 proposed items, built into `tests/out/preview/`,
nothing committed): see §5.

**Cloudflare preview: the build fails** (see "Decisions to confirm" 1). So there is no preview URL yet.

## 3. Test results
BATCH_AND_TESTS_PLACEHOLDER

## 4. Decisions to confirm
DECISIONS_PLACEHOLDER

## 5. What's next
NEXT_PLACEHOLDER
