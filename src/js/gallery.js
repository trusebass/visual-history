// GALLERY: justified rows of varying height, in chronological order.
//
// Virtualised: the layout (x, y, w, h of every tile) is plain arithmetic for all items,
// but DOM elements exist only for tiles within ~1.5 screens of the viewport. Scrolling
// adds the tiles that come near and removes the ones that move away, so a collection of
// thousands of items costs no more than a hundred tiles in the page.
import { $, state, app, isMouse } from "./state.js";
import { visible, srcset, prefetch } from "./data.js";

const GAP = 3;
const ROWF = [1.25, 0.85, 1.05, 1.45, 0.9, 1.15];   // rhythm of row heights
const gal = $("#gallery");
let rows = [];                                       // { y, h, tiles: [{ d, x, y, w, h }] }
const place = new Map();                             // id → { d, x, y, w, h }
const mounted = new Map();                           // id → tile record with its element

export function layoutGallery(animate) {
  const list = visible(), W = gal.clientWidth || innerWidth;
  const base = Math.max(150, Math.min(340, W / 5.2));
  const groups = []; let cur = [], sum = 0, r = 0;
  for (const d of list) {
    cur.push(d); sum += d.ar;
    const tH = base * ROWF[r % ROWF.length];
    if (sum * tH + GAP * (cur.length - 1) >= W) { groups.push(cur); cur = []; sum = 0; r++; }
  }
  if (cur.length) {                                  // a short last row joins the row before it
    const tH = base * ROWF[r % ROWF.length];
    if ((sum * tH) / W < 0.55 && groups.length) groups[groups.length - 1].push(...cur); else groups.push(cur);
  }
  rows = []; place.clear();
  let y = 0;
  for (const g of groups) {
    const s = g.reduce((a, d) => a + d.ar, 0), h = Math.round((W - GAP * (g.length - 1)) / s);
    let x = 0; const tiles = [];
    g.forEach((d, i) => {
      const w = i === g.length - 1 ? W - x : Math.round(d.ar * h);
      const p = { d, x, y, w, h }; tiles.push(p); place.set(d.id, p); x += w + GAP;
    });
    rows.push({ y, h, tiles }); y += h + GAP;
  }
  gal.style.height = Math.max(0, y - GAP) + "px";
  renderGallery(animate);
}

// which rows are near the screen? (binary search, rows are sorted by y)
function rowRange() {
  const top = scrollY - gal.offsetTop, vh = innerHeight;
  const lo = top - vh * 1.5, hi = top + vh * 2.5;
  let a = 0, b = rows.length;
  while (a < b) { const m = (a + b) >> 1; if (rows[m].y + rows[m].h < lo) a = m + 1; else b = m; }
  let e = a; while (e < rows.length && rows[e].y <= hi) e++;
  return [a, e];
}

export function renderGallery(animate) {
  if (state.view !== "gallery") return;
  const [a, e] = rowRange(), want = new Set();
  for (let i = a; i < e; i++) for (const p of rows[i].tiles) want.add(p.d.id);
  mounted.forEach((t, id) => {
    if (want.has(id)) return;
    mounted.delete(id);
    if (animate && place.has(id) === false) {          // filtered out: fade, then remove
      t.el.classList.add("gone"); setTimeout(() => t.el.remove(), 400);
    } else t.el.remove();
  });
  for (const id of want) {
    const p = place.get(id); let t = mounted.get(id);
    if (!t) { t = makeTile(p.d); mounted.set(id, t); }
    if (t.x !== p.x || t.y !== p.y || t.w !== p.w || t.h !== p.h) {
      Object.assign(t, { x: p.x, y: p.y, w: p.w, h: p.h });
      const st = t.el.style;
      st.left = p.x + "px"; st.top = p.y + "px"; st.width = p.w + "px"; st.height = p.h + "px";
      t.img.sizes = p.w + "px";
    }
    if (!t.el.isConnected) gal.appendChild(t.el);
  }
}

function makeTile(d) {
  const el = document.createElement("div"); el.className = "tile"; el.dataset.id = d.id;
  el.style.backgroundColor = d.col;                  // average colour while the image loads
  const img = document.createElement("img"); img.alt = d.t; img.decoding = "async";
  img.onload = () => img.classList.add("ok");
  img.onerror = () => app.dropBroken(d.id);
  img.sizes = "300px"; img.srcset = srcset(d, 900);
  const gl = document.createElement("div"); gl.className = "glare";
  el.append(img, gl);
  return { el, img, d, s: 1, rx: 0, ry: 0, mx: .5, my: .5, x: -1, y: -1, w: 0, h: 0 };
}

export const galleryTileCount = () => gal.querySelectorAll(".tile").length;
export function galleryPlace(id) { return place.get(id); }
export function galleryTile(id) { return mounted.get(id); }

let scrollRaf = 0;
addEventListener("scroll", () => {
  if (!scrollRaf) scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; renderGallery(false); });
}, { passive: true });

/* clicks and preloading, delegated: one listener for all tiles */
const tileOf = e => { const el = e.target.closest(".tile"); return el && mounted.get(el.dataset.id); };
gal.addEventListener("click", e => { const t = tileOf(e); if (t) app.openLB(t.d); });
gal.addEventListener("pointerdown", e => { const t = tileOf(e); if (t) prefetch(t.d); }, { passive: true });
let hoverTimer;
gal.addEventListener("pointerover", e => {
  if (!isMouse(e)) return; const t = tileOf(e); clearTimeout(hoverTimer);
  if (t) hoverTimer = setTimeout(() => { if (t.el.matches(":hover")) prefetch(t.d); }, 120);
});

/* hover (mouse only): the image under the cursor lifts, tilts towards it, and a light sheen follows the pointer */
let mouse = null, raf = 0, hot = null;
gal.addEventListener("pointermove", e => {
  if (!isMouse(e)) return;
  const r = gal.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  hot = tileOf(e) || null; kick();
});
gal.addEventListener("pointerleave", () => { mouse = null; hot = null; kick(); });
function kick() { if (!raf) raf = requestAnimationFrame(step); }
function step() {
  raf = 0; let moving = false;
  mounted.forEach(t => {
    const on = t === hot && mouse;
    let ts = 1, trx = 0, tr_y = 0, tmx = .5, tmy = .5;
    if (on) {
      tmx = Math.min(1, Math.max(0, (mouse.x - t.x) / t.w)); tmy = Math.min(1, Math.max(0, (mouse.y - t.y) / t.h));
      ts = 1 + Math.min(0.07, 26 / Math.sqrt(t.w * t.h)); trx = (0.5 - tmy) * 9; tr_y = (tmx - 0.5) * 11;
    }
    const k = 0.17;
    t.s += (ts - t.s) * k; t.rx += (trx - t.rx) * k; t.ry += (tr_y - t.ry) * k; t.mx += (tmx - t.mx) * k; t.my += (tmy - t.my) * k;
    if (Math.abs(ts - t.s) + Math.abs(trx - t.rx) + Math.abs(tr_y - t.ry) + Math.abs(tmx - t.mx) + Math.abs(tmy - t.my) > 0.002) moving = true;
    const active = t.s > 1.001 || Math.abs(t.rx) > .05 || Math.abs(t.ry) > .05;
    if (!active && !t.el.style.transform && !on) return;
    t.el.style.transform = active ? `perspective(1100px) rotateX(${t.rx.toFixed(2)}deg) rotateY(${t.ry.toFixed(2)}deg) scale(${t.s.toFixed(4)})` : "";
    t.el.style.zIndex = on ? 20 : active ? 10 : "";
    t.el.classList.toggle("lift", !!on);
    t.img.style.transform = active ? `scale(1.06) translate(${((.5 - t.mx) * 2.4).toFixed(2)}%, ${((.5 - t.my) * 2.4).toFixed(2)}%)` : "";
    t.el.style.setProperty("--gx", (t.mx * 100).toFixed(1) + "%"); t.el.style.setProperty("--gy", (t.my * 100).toFixed(1) + "%");
  });
  if (moving) kick();
}
