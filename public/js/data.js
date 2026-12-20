// Loading the data: the small index (all items) and per-item details (on demand).
import { state } from "./state.js";

export let ITEMS = [];          // every item, in chronological order
export let TYPES = [], THEMES = [], REGIONS = [], SIZES = [400, 900, 2000];
export const byId = new Map();
export const TYPE = {}, THEME = {};       // key → label object
export const broken = new Set();          // ids whose images failed to load: left out of the layout

export async function loadIndex() {
  const r = await fetch("data/index.json");
  if (!r.ok) throw new Error("index.json: HTTP " + r.status);
  const j = await r.json();
  TYPES = j.types; THEMES = j.themes; REGIONS = j.regions; SIZES = j.sizes;
  TYPES.forEach(t => TYPE[t.key] = t); THEMES.forEach(t => THEME[t.key] = t);
  const F = Object.fromEntries(j.fields.map((f, i) => [f, i]));
  // the index is a list of arrays (shorter than objects); turn each row into an object once
  ITEMS = j.items.map((row, i) => {
    const s = row[F.s] || row[F.y], e = row[F.e] || s;          // 0 means "same as the year before it"
    return {
      i, id: row[F.id], t: row[F.t], ty: TYPES[row[F.ty]].key, th: row[F.th].map(k => THEMES[k].key),
      rg: REGIONS[row[F.rg]].key, y: row[F.y], s, e, yl: row[F.yl], la: row[F.la], lo: row[F.lo],
      ar: row[F.ar], col: "#" + row[F.col], c: row[F.c],
    };
  });
  ITEMS.forEach(d => byId.set(d.id, d));
  return ITEMS;
}

// Items that pass the current type + topic filter (the time window of the map is applied there).
export function visible() {
  return ITEMS.filter(d => !broken.has(d.id) && (state.type === "all" || d.ty === state.type) &&
    (state.themes.size === 0 || d.th.some(t => state.themes.has(t))));
}

/* ---------- images ---------- */
// Each image exists in three sizes; the number is the longest side in pixels.
export const imgURL = (d, L) => `img/${d.id}/${L}.webp`;
const widthOf = (d, L) => Math.round(d.ar >= 1 ? L : L * d.ar);
export const srcset = (d, upTo = 900) => SIZES.filter(L => L <= upTo).map(L => `${imgURL(d, L)} ${widthOf(d, L)}w`).join(", ");
// size for the image view: phones get the 900 px version unless their screen is really sharp and big
export function largeURL(d) {
  const need = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2);
  return imgURL(d, need > 1300 ? 2000 : 900);
}
// smallest size that is still sharp for a box of w × h CSS pixels
export function fitURL(d, w, h) {
  const rw = Math.max(w, h * d.ar);                      // object-fit: cover → rendered width
  const need = Math.max(rw, rw / d.ar) * (devicePixelRatio || 1);
  return imgURL(d, SIZES.find(L => L >= need * 0.9) || SIZES[SIZES.length - 1]);
}

const pre = new Map();
export function preload(src) {                // start downloading an image and keep it in memory
  let im = pre.get(src);
  if (!im) { im = new Image(); im.decoding = "async"; im.src = src; pre.set(src, im); }
  return im;
}

/* ---------- details (description, links, licence): loaded when an item is opened ---------- */
const det = new Map();
export function details(id) {
  let p = det.get(id);
  if (!p) {
    p = fetch(`data/details/${id}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    p.catch(() => det.delete(id));            // allow a retry later
    det.set(id, p);
  }
  return p;
}
// warm up everything the image view needs (called on pointerdown / hover)
export function prefetch(d) { preload(largeURL(d)); details(d.id).catch(() => {}); }
