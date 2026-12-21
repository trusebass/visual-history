# Map: switch to Mapbox, or restyle what we have?

> **Decision (21 Dec 2026):** atlas look, applied to the site on `v2-foundation`. Mapbox not adopted.

**Short answer:** We could use Mapbox, and at our traffic it would almost certainly cost nothing.
But most of what makes Mapbox maps look good is the *style*, and we can get a large part of that
for free with the library we already use (MapLibre). I suggest restyling first (pictures below),
and switching only if you want something only Mapbox has.

## What we use now
- **MapLibre GL JS**: the open-source map library. It was forked from Mapbox GL JS in 2020, when
  Mapbox made its library proprietary, so the two work almost the same way.
- **OpenFreeMap**: free map data (vector tiles, i.e. map data sent as small files that the browser
  draws itself, so colours and fonts are fully ours). No account, no key, no limits.
- The current look is deliberately minimal: grey land, pale water, borders, country names.

## Mapbox: what it would mean
| | |
|---|---|
| Free allowance | **50,000 map loads per month** (Mapbox GL JS on the web) |
| Above that | $5.00 per 1,000 loads (50k–100k), $4.00 (100k–200k), $3.00 (200k–1M), $2.50 (1M–5M) |
| What counts | One "map load" each time the map is created on a page. For us, that's when someone opens the map view: once per visit, and again after a reload. Map tiles are included. |
| Spending cap | **None.** Usage above the free tier is billed monthly. You can set e-mail alerts, but they don't stop anything. |
| Account | A Mapbox account and an access token (a key in the page's code, restricted to our domain). Without a credit card you get "demo access" with unpublished, lower limits; when a limit is reached, the map stops working until you upgrade. For a public site, Mapbox asks you to add a card. |
| Library licence | Mapbox GL JS v2+ is proprietary: it may only be used with a Mapbox account, and each map counts. |
| Switching effort | Small: a few hours. The code would change from `maplibregl` to `mapboxgl`, plus a few small API differences (cluster functions use callbacks instead of promises). |

**What it could cost us.** Only people who open the map count. Some guesses:
- normal month, a few thousand visitors → a few thousand loads → **$0**
- one viral day (say a Hacker News front page, 30–50k map opens) → probably still **$0**
- a really big month with 200,000 map opens → 50k free, plus 50k × $5/1,000 = $250, plus
  100k × $4/1,000 = $400 → **about $650**, with no cap to stop it.

So the realistic cost is zero, but the worst case is open-ended. That is the main risk for a
student project. CLAUDE.md says to ask before adding a paid service, and a Mapbox account with a
card on file is one.

**What Mapbox really adds**
- **Mapbox Studio**: a very good visual editor for map styles. This is probably what you
  remember: you click on "water" and pick a colour.
- **Mapbox Standard**: their default style, with 3D buildings, landmarks and light presets
  (dawn, day, dusk, night). It is impressive, but only at **city zoom**. Our map mostly lives at
  world and continent zoom (levels 1–6), where those extras don't show.
- High-quality satellite imagery and terrain.

## What we can do for free (tested tonight, screenshots below)
MapLibre 5 has a **globe** with an atmosphere glow, and OpenFreeMap also serves a
**shaded-relief** layer (Natural Earth: mountains, deserts and forests as soft colours). Natural
Earth is a public-domain dataset of world maps made for exactly this zoom range. I built two looks
in a test page with our real items (v1 plus batch-01). Nothing in the site is changed yet.

| Now | "Atlas": relief + globe | "Night": dark globe, glowing points |
|---|---|---|
| ![now](map/now-world.jpg) | ![atlas](map/atlas-globe.jpg) | ![night](map/night-globe.jpg) |

Zoomed in on the Nile with the atlas look (the relief fades out above zoom 6, where the
Natural Earth images run out of detail):

![atlas Nile](map/atlas-nile.jpg)

How the atlas look is built (the key lines):
```js
projection: { type: "globe" },                       // round Earth when zoomed out, flat when zoomed in
sources: { relief: { type: "raster", maxzoom: 6,     // Natural Earth shaded relief, served by OpenFreeMap
  tiles: ["https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png"] } },
layers: [ background, relief, water (vector, on top: sharp coastlines and one sea colour),
          dashed borders, country names in spaced capitals, sea names in italics ]
```
Why the water goes *on top* of the relief: the relief images are low-resolution and have a white
sea. The vector water outline is sharp at every zoom, so drawing it over the relief gives clean
coasts.

For editing styles by clicking, like Mapbox Studio, there is **Maputnik**, a free open-source editor
that works with OpenFreeMap styles. It is less polished than Studio, but it needs no account.

## Recommendation
1. **Now:** adopt the atlas look (or night: your taste). It costs nothing, needs no account or
   key, and fits a history site. About an hour of work, plus checking the time strip and legend
   colours against it.
2. **Switch to Mapbox only if** you want Mapbox Standard's 3D city views, its satellite imagery, or
   Studio for designing styles, and you accept a card on file with no spending cap. Because the code
   is so similar, that door stays open.

Sources: mapbox.com/pricing (page dated 14 Dec 2026, read 21 Dec 2026),
docs.mapbox.com/accounts/guides/demo-access, maplibre.org globe examples.
