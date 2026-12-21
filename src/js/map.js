// MAP: every item where it happened or was found, with clustering and a time window.
//
// This file is only loaded when the map is opened for the first time, and it loads the
// map library (MapLibre GL, ~250 KB gzipped) and the base map (OpenFreeMap) only then,
// so the gallery stays light.
//
// Time window: a strip at the top shows every item as a tick on the piecewise time scale
// (see scale.js). Drag the window to move it, drag its edges to widen or narrow it, or
// tap anywhere on the strip to move the window there. Only items inside are on the map.
import { $, esc, state, app, isMouse } from "./state.js";
import { visible, imgURL, prefetch } from "./data.js";
import { makeScale, fmtYear } from "./scale.js";

const ML_VERSION = "5.24.2";
const ML_JS = `https://cdn.jsdelivr.net/npm/maplibre-gl@${ML_VERSION}/dist/maplibre-gl.js`;
const ML_CSS = `https://cdn.jsdelivr.net/npm/maplibre-gl@${ML_VERSION}/dist/maplibre-gl.css`;
const STYLE = "https://tiles.openfreemap.org/styles/positron";
// "Atlas" look: a globe with soft shaded relief, like a printed atlas.
// The relief is Natural Earth II (public domain), served by OpenFreeMap as images up to zoom 6.
// Those images are coarse and have a white sea, so the sharp vector water is drawn on top of them.
const RELIEF = "https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png";
const DEM = "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png";
const NAME = ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name"]];
const COLOUR = { art: "#111111", photo: "#ffffff", artefact: "#c0602b" };
const CLUSTER_MAX = 11;                       // above this zoom, points are never merged

let map = null, loading = null, ready = false;
let pending = null;                           // "show on the map" requested while still loading
let win = null;                               // time window [from, to] in years
let scale = null, pts = [];                   // items with a map point that pass type/topic filters
let shown = [];                               // …and are inside the time window

const view = $("#mapView"), strip = $("#mapTime"), winEl = $("#mtWin"), rangeEl = $("#mtRange"), card = $("#mapCard"), msg = $("#mapMsg");
const canvas = document.createElement("canvas"); $("#mtTicks").appendChild(canvas);

function loadLib() {
  if (window.maplibregl) return Promise.resolve();
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = ML_CSS; document.head.appendChild(css);
  return new Promise((ok, fail) => {
    const s = document.createElement("script"); s.src = ML_JS; s.async = true;
    s.onload = ok; s.onerror = () => fail(new Error("map library")); document.head.appendChild(s);
  });
}

async function init() {
  msg.hidden = false; msg.textContent = "Loading the map …";
  await loadLib();
  const style = atlas(await (await fetch(STYLE)).json());
  const ml = window.maplibregl;
  map = new ml.Map({
    container: "map", style, center: [20, 25], zoom: globeZoom(), minZoom: 0, maxZoom: 15,
    attributionControl: false, dragRotate: false, pitchWithRotate: false, renderWorldCopies: true,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new ml.AttributionControl({ compact: true }), "bottom-left");   // credits come from the style
  await new Promise(r => map.on("load", r));
  map.addSource("items", { type: "geojson", data: geo([]), cluster: true, clusterRadius: 42, clusterMaxZoom: CLUSTER_MAX });
  map.addSource("hl", { type: "geojson", data: geo([]) });
  map.addLayer({ id: "clusters", type: "circle", source: "items", filter: ["has", "point_count"], paint: {
    "circle-color": "#2b2118", "circle-opacity": 0.85, "circle-stroke-color": "#fff", "circle-stroke-width": 2,
    "circle-radius": ["step", ["get", "point_count"], 13, 10, 17, 50, 22, 200, 28] } });
  map.addLayer({ id: "cluster-count", type: "symbol", source: "items", filter: ["has", "point_count"],
    layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-allow-overlap": true },
    paint: { "text-color": "#fff" } });
  map.addLayer({ id: "points", type: "circle", source: "items", filter: ["!", ["has", "point_count"]], paint: {
    "circle-color": ["match", ["get", "ty"], "art", COLOUR.art, "photo", COLOUR.photo, "artefact", COLOUR.artefact, "#111"],
    "circle-stroke-color": ["match", ["get", "ty"], "artefact", "#fff", "#111"], "circle-stroke-width": ["match", ["get", "ty"], "photo", 2, 1.5],
    "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 5, 8, 7] } });
  map.addLayer({ id: "hl", type: "circle", source: "hl", paint: {
    "circle-radius": 17, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#f5b400", "circle-stroke-width": 4 } });

  map.on("click", "clusters", async e => {
    const f = e.features[0], src = map.getSource("items"), id = f.properties.cluster_id;
    const z = await src.getClusterExpansionZoom(id);
    if (z > CLUSTER_MAX || map.getZoom() >= CLUSTER_MAX) {     // several items at (almost) the same spot: list them
      const leaves = await src.getClusterLeaves(id, 200, 0);
      listCard(leaves.map(l => byIdx(l.properties.i)).filter(Boolean));
    } else map.easeTo({ center: f.geometry.coordinates, zoom: z + 0.2 });
  });
  map.on("click", "points", e => {
    const ds = e.features.map(f => byIdx(f.properties.i)).filter(Boolean);
    ds.length > 1 ? listCard(ds) : itemCard(ds[0]);
  });
  map.on("click", e => {
    if (!map.queryRenderedFeatures(e.point, { layers: ["clusters", "points"] }).length) closeCard();
  });
  for (const l of ["clusters", "points"]) {
    map.on("mouseenter", l, () => map.getCanvas().style.cursor = "pointer");
    map.on("mouseleave", l, () => map.getCanvas().style.cursor = "");
  }
  ready = true; msg.hidden = true;
  updateMap();
  if (pending) { const d = pending; pending = null; showOnMap(d); }
}

// Build the atlas style from OpenFreeMap's "positron": keep its data sources and a few layers, restyled.
function atlas(base) {
  const L = Object.fromEntries(base.layers.map(l => [l.id, l]));
  const OMT = { source: "openmaptiles" };
  const zoom = (...stops) => ["interpolate", ["linear"], ["zoom"], ...stops];
  const halo = "rgba(246,241,230,0.85)";
  const label = (id, colour, halo, extra) => ({ ...L[id],
    layout: { ...L[id].layout, "text-field": NAME, ...extra },
    paint: { ...L[id].paint, "text-color": colour, "text-halo-color": halo, "text-halo-width": 1.2 } });
  const country = id => label(id, "#4a3f33", halo,
    { "text-transform": "uppercase", "text-letter-spacing": 0.12, "text-size": 10.5, "text-font": ["Noto Sans Regular"] });
  // Places appear step by step as you zoom in: capitals, then big cities, then all cities, then towns.
  // Symbols never overlap (MapLibre drops the less important one), so the map stays readable.
  const place = (id, minzoom, filter, size, font = "Noto Sans Regular") => ({ id, type: "symbol", ...OMT, "source-layer": "place",
    minzoom, filter: ["all", ...filter],
    layout: { "text-field": NAME, "text-font": [font], "text-size": size, "text-max-width": 8,
              "symbol-sort-key": ["coalesce", ["get", "rank"], 99] },          // lower rank = more important, placed first
    paint: { "text-color": "#3a3129", "text-halo-color": halo, "text-halo-width": 1.4 } });
  const road = (id, minzoom, classes, width, colour) => ({ id, type: "line", ...OMT, "source-layer": "transportation", minzoom,
    filter: ["all", ["match", ["get", "class"], classes, true, false], ["!=", ["get", "brunnel"], "tunnel"]],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": colour, "line-width": width, "line-opacity": zoom(minzoom, 0, minzoom + 1, 1) } });
  return { ...base,
    projection: { type: "globe" },              // round Earth when zoomed out, flat when zoomed in
    sky: { "sky-color": "#dfe7ec", "horizon-color": "#f3efe6", "fog-color": "#f3efe6",
           "atmosphere-blend": zoom(0, 1, 5, 1, 7, 0) },
    sources: { ...base.sources,
      relief: { type: "raster", tiles: [RELIEF], tileSize: 256, maxzoom: 6,
        attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>' },
      // elevation (AWS open data, "Terrain Tiles" by Mapzen): lets the browser draw hill shading at any zoom
      dem: { type: "raster-dem", encoding: "terrarium", tiles: [DEM], tileSize: 256, maxzoom: 12,
        attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain: Mapzen</a>' } },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#ece6d8" } },
      { id: "relief", type: "raster", source: "relief", paint: { "raster-saturation": -0.25, "raster-contrast": 0.05,
        "raster-brightness-min": 0.08, "raster-opacity": zoom(5, 1, 7, 0) } },   // fades out where the images run out of detail
      // …and hill shading and forests take over, so zoomed-in land never looks empty
      { id: "hills", type: "hillshade", source: "dem", minzoom: 5, paint: { "hillshade-exaggeration": zoom(5, 0, 7, 0.45, 12, 0.3),
        "hillshade-shadow-color": "#6b5a45", "hillshade-highlight-color": "#fbf8f1", "hillshade-accent-color": "#8a7a66" } },
      { id: "forest", type: "fill", ...OMT, "source-layer": "landcover", minzoom: 6, filter: ["==", ["get", "class"], "wood"],
        paint: { "fill-color": "#b9c7a0", "fill-opacity": zoom(6, 0, 7.5, 0.45) } },
      { ...L.landuse_residential, minzoom: 9, paint: { "fill-color": "#ddd1bd", "fill-opacity": zoom(9, 0, 10, 0.6) } },   // towns as soft patches
      { ...L.water, paint: { "fill-color": "#b7ccd4" } },
      { id: "rivers", type: "line", ...OMT, "source-layer": "waterway", minzoom: 3, filter: ["==", ["get", "class"], "river"],
        layout: { "line-cap": "round" }, paint: { "line-color": "#9dbcc8", "line-width": zoom(3, 0.4, 8, 1, 12, 1.6), "line-opacity": zoom(3, 0, 4, 1) } },
      { ...L.boundary_3, minzoom: 5, paint: { "line-color": "#8a7a66", "line-opacity": 0.3, "line-width": 0.5, "line-dasharray": [1, 2] } },
      road("roads-major", 9, ["trunk", "primary"], zoom(9, 0.4, 13, 1.6), "#e0d2bb"),
      road("roads-motorway", 7, ["motorway"], zoom(7, 0.5, 13, 2.2), "#d9c4a2"),
      { ...L.boundary_2, paint: { ...L.boundary_2.paint, "line-color": "#8a7a66", "line-opacity": 0.55, "line-width": 0.7, "line-dasharray": [3, 2] } },
      label("water_name_point_label", "#4d6f7f", "rgba(255,255,255,0.4)", { "text-font": ["Noto Sans Italic"] }),
      { id: "river-names", type: "symbol", ...OMT, "source-layer": "waterway", minzoom: 6.5,
        filter: ["all", ["==", ["get", "class"], "river"], ["has", "name:en"]],   // only rivers with an English name: the big, known ones
        layout: { "text-field": NAME, "text-font": ["Noto Sans Italic"], "text-size": zoom(6.5, 10, 12, 12), "symbol-placement": "line",
                  "text-letter-spacing": 0.1, "symbol-spacing": 400 },
        paint: { "text-color": "#4d6f7f", "text-halo-color": "rgba(246,241,230,0.7)", "text-halo-width": 1.2 } },
      place("towns", 8.5, [["==", ["get", "class"], "town"]], zoom(8.5, 10, 12, 12)),
      place("cities", 5, [["==", ["get", "class"], "city"], ["!=", ["get", "capital"], 2],
        ["<=", ["coalesce", ["get", "rank"], 99], 7]], zoom(5, 10.5, 10, 13)),
      place("capitals", 3.5, [["==", ["get", "class"], "city"], ["==", ["get", "capital"], 2]], zoom(3.5, 10.5, 10, 14), "Noto Sans Bold"),
      country("label_country_1"), country("label_country_2"), country("label_country_3"),
    ] };
}

// zoom at which the globe fills most of the screen (globe diameter ≈ 512·2^z / π px):
// 95% of the free height on wide screens, the full width on phones
function globeZoom() {
  const side = Math.min(innerWidth, innerHeight - 120), fill = innerWidth < 620 ? 1.0 : 0.95;
  return Math.max(0, Math.log2(fill * side * Math.PI / 512));
}

const geo = list => ({ type: "FeatureCollection", features: list.map(d => ({
  type: "Feature", geometry: { type: "Point", coordinates: [d.lo, d.la] }, properties: { i: d.i, ty: d.ty } })) });
let index = new Map();
const byIdx = i => index.get(i);

export function showMap() {
  view.classList.add("on");
  if (!loading) loading = init().catch(err => {
    console.warn("map failed to load:", err);
    msg.hidden = false; msg.textContent = "The map could not be loaded. Check the connection and try again.";
    loading = null;
  });
  else if (map) requestAnimationFrame(() => map.resize());
  updateMap();
}
export function hideMap() { view.classList.remove("on"); closeCard(); }

// rebuild the list of points and the strip (after a type/topic change)
export function updateMap() {
  if (state.view !== "map") return;
  const all = visible();
  pts = all.filter(d => d.la != null);
  index = new Map(pts.map(d => [d.i, d]));
  scale = makeScale(pts.map(d => d.y));
  if (!win || win[0] < scale.lo || win[1] > scale.hi || win[0] >= win[1]) win = [scale.lo, scale.hi];
  const space = all.length - pts.length;
  const sb = $("#spaceBtn"); sb.hidden = !space; sb.textContent = `In space · ${space}`;
  sb.onclick = () => listCard(all.filter(d => d.la == null), "In space: these images have no place on the map");
  drawStrip(); applyWindow();
}

export function mapList() { return shown; }
export const mapPointCount = () => shown.length;

let raf = 0;
function applyWindow() {                         // filter by time window, throttled to one update per frame
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const [a, b] = win;
    shown = pts.filter(d => d.e >= a && d.s <= b);
    rangeEl.textContent = `${fmtYear(Math.round(a))} – ${fmtYear(Math.round(b))} · ${shown.length} ${shown.length === 1 ? "image" : "images"}`;
    placeWindow();
    if (ready) map.getSource("items").setData(geo(shown));
  });
}

/* ---------- the time-window strip ---------- */
let W = 0;
function drawStrip() {
  W = strip.clientWidth || innerWidth - 32;
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(20 * dpr);
  canvas.style.width = W + "px"; canvas.style.height = "20px";
  const g = canvas.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, W, 20);
  const tw = pts.length > 400 ? 1 : 2;
  for (const d of pts) {
    g.globalAlpha = d.ty === "photo" ? .3 : .8; g.fillStyle = d.ty === "artefact" ? COLOUR.artefact : "#111";
    g.fillRect(scale.x(d.y) * W - tw / 2, 0, tw, 13);
  }
  g.globalAlpha = 1;
  // era break labels; a double slash marks where time is strongly compressed
  const labels = [{ x: 0, t: fmtYear(scale.lo), cls: "first" }, ...scale.breaks.map(b => ({ x: b.t * W, t: b.label, cls: "era", zz: b.compressed })), { x: W, t: fmtYear(scale.hi), cls: "last" }];
  const minGap = W < 500 ? 50 : 64, kept = [];
  labels.forEach(l => {
    if (kept.length && l.x - kept[kept.length - 1].x < minGap) { if (l.cls === "last") kept.pop(); else return; }
    kept.push(l);
  });
  $("#mtLabels").innerHTML = kept.map(l => `<span class="ml ${l.cls}" style="left:${l.x.toFixed(1)}px">${esc(l.t)}</span>`).join("")
    + scale.breaks.filter(b => b.compressed).map(b => `<i class="brk" style="left:${(b.t * W).toFixed(1)}px"></i>`).join("");
}
function placeWindow() {
  const a = scale.x(win[0]) * W, b = scale.x(win[1]) * W;
  winEl.style.left = a + "px"; winEl.style.width = Math.max(10, b - a) + "px";
}
const stripT = e => { const r = strip.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
let drag = null;
strip.addEventListener("pointerdown", e => {
  e.preventDefault(); strip.setPointerCapture(e.pointerId);
  const t = stripT(e), ta = scale.x(win[0]), tb = scale.x(win[1]);
  const grab = 14 / W;                        // handles are easier to hit than they look
  if (e.target.dataset.h === "l" || Math.abs(t - ta) < grab) drag = { mode: "l" };
  else if (e.target.dataset.h === "r" || Math.abs(t - tb) < grab) drag = { mode: "r" };
  else if (t > ta && t < tb) drag = { mode: "move", t0: t, ta, tb };
  else {                                      // tap outside the window: centre the window there
    const half = (tb - ta) / 2, c = Math.min(1 - half, Math.max(half, t));
    win = [scale.year(c - half), scale.year(c + half)]; drag = { mode: "move", t0: t, ta: c - half, tb: c + half }; applyWindow();
  }
});
strip.addEventListener("pointermove", e => {
  if (!drag) return;
  const t = stripT(e), minT = 8 / W;
  if (drag.mode === "l") win[0] = scale.year(Math.min(t, scale.x(win[1]) - minT));
  else if (drag.mode === "r") win[1] = scale.year(Math.max(t, scale.x(win[0]) + minT));
  else {
    const dt = Math.min(1 - drag.tb, Math.max(-drag.ta, t - drag.t0));
    win = [scale.year(drag.ta + dt), scale.year(drag.tb + dt)];
  }
  applyWindow();
});
const end = () => { drag = null; };
strip.addEventListener("pointerup", end); strip.addEventListener("pointercancel", end);

/* ---------- preview cards ---------- */
function itemCard(d) {
  card.hidden = false; card.className = "one";
  card.innerHTML = `<button class="x" aria-label="Close">×</button><div class="it" data-i="${d.i}"><img src="${imgURL(d, 400)}" alt="" style="background:${d.col}">
    <div><i>${esc(d.yl)}</i><b>${esc(d.t)}</b><span>${esc(d.c)}</span></div></div>`;
  wireCard([d]);
}
function listCard(ds, title) {
  card.hidden = false; card.className = "list";
  card.innerHTML = `<button class="x" aria-label="Close">×</button><div class="lt">${esc(title || `${ds.length} images at this place`)}</div><div class="rows">`
    + ds.map(d => `<div class="it" data-i="${d.i}"><img loading="lazy" src="${imgURL(d, 400)}" alt="" style="background:${d.col}"><div><i>${esc(d.yl)}</i><b>${esc(d.t)}</b></div></div>`).join("") + `</div>`;
  wireCard(ds);
}
function wireCard(ds) {
  const m = new Map(ds.map(d => [String(d.i), d]));
  card.querySelector(".x").onclick = closeCard;
  card.querySelectorAll(".it").forEach(el => {
    const d = m.get(el.dataset.i);
    el.onclick = () => app.openLB(d, ds.length > 1 ? ds : shown);
    el.addEventListener("pointerdown", () => prefetch(d), { passive: true });
    el.addEventListener("pointerenter", e => { if (isMouse(e)) prefetch(d); });
  });
}
export function closeCard() { card.hidden = true; card.innerHTML = ""; }

/* ---------- "Show on the map" from the image view ---------- */
export function showOnMap(d) {
  if (!ready) { pending = d; return; }
  updateMap();
  if (d.e < win[0] || d.s > win[1]) {         // make sure the time window contains the item
    const ta = scale.x(win[0]), tb = scale.x(win[1]), half = (tb - ta) / 2, c = Math.min(1 - half, Math.max(half, scale.x(d.y)));
    win = [scale.year(c - half), scale.year(c + half)];
    if (d.y < win[0]) win[0] = d.s; if (d.y > win[1]) win[1] = d.e;
    applyWindow();
  }
  map.flyTo({ center: [d.lo, d.la], zoom: Math.max(map.getZoom(), 5.5), speed: 1.6 });
  map.getSource("hl").setData(geo([d]));
  let n = 0; const blink = setInterval(() => {   // blink the highlight a few times, then remove it
    if (!map.getLayer("hl")) return clearInterval(blink);
    map.setPaintProperty("hl", "circle-stroke-opacity", n % 2 ? 1 : 0.25);
    if (++n > 7) { clearInterval(blink); map.getSource("hl").setData(geo([])); map.setPaintProperty("hl", "circle-stroke-opacity", 1); }
  }, 350);
  itemCard(d);
}

// for tests: the map object and the current window
export const _debug = () => ({ map, win, shown: shown.length, ready });
window.addEventListener("resize", () => { if (state.view === "map" && scale) { drawStrip(); placeWindow(); } });
