# Visual History: rules for every session

Website **https://history.truijens.ch**: a gallery, a timeline and a map of historical
images (paintings, photographs, artefacts), each with a short description.
Owner: Seba (ETH electrical engineering student). The full background is in
`../PROJECT_BRIEF.md`; this file holds the parts that stay true.

## Working with Seba
- He wants to **learn**: for a non-obvious change, show the key lines and explain *why* in
  plain language. Explain unavoidable jargon in one clause. Diagrams and small examples help.
- Clear, direct, no marketing language.
- **Never rewrite Seba's own text** (the header intro in `src/js/main.js`, the `<h1>`).
  Point out typos instead of fixing them silently. Propose new wording, let him decide.
- **Stop and ask** before anything expensive to undo: deleting files, changing the Cloudflare
  configuration or DNS, rewriting Git history, adding paid services.
- **No long browser-cache headers** (no `_headers` with `max-age`). Keep the default caching.

## Git and deployment
- Work on branches, small meaningful commits. **Ask before pushing or merging to `main`**:
  `main` deploys automatically to the live site (Cloudflare Workers, Git integration).
- Pushing a feature branch is fine; Cloudflare builds a preview for it.
- `wrangler.jsonc` tells Cloudflare to serve `public/`. The Worker is called `visual-history`.
- v1 ("Human history in 100 depictions") is the tag `v1-100-depictions`; the branch `v1-live`
  can serve it on its own Worker (planned: `100.history.truijens.ch`).

## How the repo works
```
data/items/<id>.json     one file per item (the source of truth)   → schema: scripts/validate.py
data/themes|types|regions.json, v1-order.json, derived/images.json (made by the build)
scripts/build.py         validate → images (WebP 400/900/2000) → public/data/*.json → copy src/
scripts/validate.py      run before every commit that touches data/
scripts/draft_item.py    draft a new item from a Wikipedia article (image, licence, coordinates)
scripts/fetch_commons.py Commons metadata/download (slow on purpose: Wikimedia rate-limits)
src/                     page source: index.html, styles.css, js/*.js (plain ES modules, no framework)
public/                  BUILD OUTPUT, committed, served by Cloudflare. Never edit by hand.
cache/originals/         source images: Commons' 1920 px copies (git-ignored, re-fetchable)
tests/                   smoke.py (desktop + phone), perf.py (2,000 synthetic items)
```
- **Add an item:** create `data/items/<id>.json` (or start with `scripts/draft_item.py`),
  run `python3 scripts/build.py`, look at it with `cd public && python3 -m http.server`.
- **Change the page:** edit `src/`, then `python3 scripts/build.py --no-images`.
- The `id` is permanent: it is in shared links (`#/item/<id>`) and image paths.
- Synthetic/fake items never go into `data/items/`.

## Curation rules
- Images from **Wikimedia Commons** only. Public domain or free licences (CC0, CC BY, CC BY-SA,
  Licence Ouverte). **No fair use, no NoDerivatives/NonCommercial.** Always store credit,
  licence and Commons file name (shown in the image view, needed for attribution).
- No photos whose main subject is an identifiable famous person (portrait-style); events,
  places, objects and crowds instead. Paintings of historical figures are fine.
- No graphic violence or gore in photographs. **No human remains** (mummies, skulls).
  Be careful with sacred objects; contested objects (looted, restitution debates) get a `note`.
- Descriptions: 2–3 sentences, plain and neutral: what it is / what happened, and why it
  matters. No political opinions. Use "about"/"c." and date ranges when unsure.
- Place = where it **happened or was found**, not the museum. Space images: `"kind": "space"`.
- Goal of v2: less Eurocentric. Report the region × era balance after each batch.

## Testing
- `python3 scripts/validate.py` and `python3 scripts/build.py` must pass.
- `python3 tests/smoke.py` (needs Playwright + Chromium) must report zero console errors.
- `python3 tests/perf.py` for performance work (keeps tile elements < 150 with 2,000 items).
