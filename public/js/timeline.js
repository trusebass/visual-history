// TIMELINE: horizontal, two lanes alternating above and below an axis.
//
// Spacing between neighbours grows with log2(1 + years between them), so a gap of
// 1000 years is wider than a gap of 10, but not 100× wider. Where the timeline crosses
// an era break (3000 BC, AD 1, 1500, 1900, …) a labelled marker sits on the axis; a gap
// of many centuries also gets a "≈" break marker, because time is compressed there.
//
// Virtualised like the gallery: positions are computed for all items, DOM elements exist
// only for cards within ~1.5 screens left and right of the viewport.
import { $, esc, state, app, isMouse } from "./state.js";
import { visible, fitURL, prefetch } from "./data.js";
import { makeScale, fmtYear } from "./scale.js";

const tl = $("#timeline"), track = $("#track"), axis = $("#axis"), big = $("#bigyear");
const OFF = 72;                    // gap between card and axis, room for a 2-line title + credit
let L = [];                        // layout: { d, x, w, h, top, lane, ancX }
let marks = [];                    // era markers: { x, label, zz }
let byId = new Map();
const mountedCards = new Map(), mountedMarks = new Map();
let AX = 0, scale = makeScale([0, 1]);

export function layoutTimeline() {
  const list = visible(), H = tl.clientHeight || innerHeight, small = innerWidth < 620;
  scale = makeScale(list.map(d => d.y));
  const ax = AX = Math.round(H * 0.5);
  const avail = ax - OFF - (small ? 96 : 104);      // keep clear of the overview strip, legend and control bar
  const cardH = [Math.round(Math.min(avail, H * 0.27)), Math.round(Math.min(avail * .85, H * 0.22))];
  let cursor = Math.round(innerWidth * (small ? 0.06 : 0.12)), laneEnd = [-1e9, -1e9];
  L = []; marks = []; byId = new Map();
  const breaks = scale.breaks;
  list.forEach((d, i) => {
    const prev = list[i - 1];
    if (prev) {                                     // era breaks crossed between the previous item and this one
      const crossed = breaks.filter(b => prev.y < b.y && d.y >= b.y);
      const gap = d.y - prev.y, zz = gap >= 1000;
      if (crossed.length || zz) {
        // The marker's text sits on the axis line, to the left of the marker: the band around the
        // axis is the one place no card caption reaches. Leave room for it after the previous dot.
        const label = crossed.length ? crossed.map(b => b.label).join(" · ") : "";
        const gapT = zz ? "≈ " + Math.round(gap).toLocaleString("en") + " years" : "";
        const textW = (label.length + gapT.length) * 6.4 + (label && gapT ? 8 : 0) + 18;
        const prevDot = L.length ? L[L.length - 1].ancX : -1e9;
        const x = Math.max(cursor - 14, prevDot + 8 + textW);
        marks.push({ x, label, zz, gap: gapT });
        cursor = x + 14 + (crossed.length ? 34 : 18);
      }
    }
    const lane = i % 2, h = cardH[(i >> 1) % 2 ? 1 - lane : lane];
    const w = Math.min(Math.round(Math.min(2.6, d.ar) * h), Math.round(innerWidth * 0.86));
    const x = Math.max(cursor, laneEnd[lane] + 28);
    laneEnd[lane] = x + Math.max(w, 190);
    const top = lane === 0 ? ax - OFF - h : ax + OFF;
    const p = { d, x, w, h, top, lane, ancX: x + 14 };
    L.push(p); byId.set(d.id, p);
    const nxt = list[i + 1], dy = nxt ? Math.max(0, nxt.y - d.y) : 0;
    cursor = x + Math.min(w, 260) * 0.55 + 18 * Math.log2(1 + dy) + 30;
  });
  const end = Math.max(...laneEnd, cursor) + innerWidth * 0.3;
  track.style.width = end + "px";
  Object.assign(axis.style, { top: ax + "px", width: end + "px" });
  mountedCards.forEach(c => { c.el.remove(); c.dot.remove(); }); mountedCards.clear();   // dots too: stale ones kept the old width scrollable
  mountedMarks.forEach(m => m.remove()); mountedMarks.clear();
  renderTimeline();
  buildMini();
}

export function renderTimeline() {
  if (state.view !== "timeline") return;
  const W = innerWidth, lo = tl.scrollLeft - W * 1.5, hi = tl.scrollLeft + W * 2.5;
  const want = new Set();
  for (const p of L) if (p.x + Math.max(p.w, 190) >= lo && p.x <= hi) want.add(p.d.id);
  mountedCards.forEach((c, id) => { if (!want.has(id)) { c.el.remove(); c.dot.remove(); mountedCards.delete(id); } });
  for (const id of want) if (!mountedCards.has(id)) mountedCards.set(id, makeCard(byId.get(id)));
  marks.forEach((m, i) => {
    const near = m.x >= lo && m.x <= hi, el = mountedMarks.get(i);
    if (near && !el) {
      const e = document.createElement("div"); e.className = "era" + (m.zz ? " zz" : "");
      e.style.left = m.x + "px"; e.style.top = AX + "px";
      e.innerHTML = `<span class="t">${m.gap ? `<span>${esc(m.gap)}</span>` : ""}${m.label ? `<b>${esc(m.label)}</b>` : ""}</span>`;
      track.appendChild(e); mountedMarks.set(i, e);
    } else if (!near && el) { el.remove(); mountedMarks.delete(i); }
  });
}

function makeCard(p) {
  const { d } = p;
  const c = document.createElement("div"); c.className = "card " + (p.lane === 0 ? "up" : "down"); c.dataset.id = d.id;
  Object.assign(c.style, { left: p.x + "px", top: p.top + "px", width: p.w + "px", height: p.h + "px" });
  const fr = document.createElement("div"); fr.className = "frame";
  const img = document.createElement("img"); img.alt = d.t; img.decoding = "async"; img.style.backgroundColor = d.col;
  img.onerror = () => app.dropBroken(d.id);
  img.src = fitURL(d, p.w, p.h); fr.appendChild(img);
  const cap = document.createElement("div"); cap.className = "cap";
  cap.innerHTML = `<b><i>${esc(d.yl)}</i>${esc(d.t)}</b><span>${esc(d.c)}</span>`;
  c.append(fr, cap);
  const dot = document.createElement("div"); dot.className = "dot " + d.ty;
  Object.assign(dot.style, { left: p.ancX + "px", top: AX + "px" });
  track.append(c, dot);
  return { el: c, dot, p };
}

export const timelineTileCount = () => track.querySelectorAll(".card").length;
export const timelineCard = id => mountedCards.get(id);

export function centreIndex() {                    // the item nearest to the middle of the screen
  const mid = tl.scrollLeft + innerWidth / 2;
  let a = 0, b = L.length - 1;
  if (b < 0) return -1;
  while (a < b) { const m = (a + b) >> 1; if (L[m].x + L[m].w / 2 < mid) a = m + 1; else b = m; }
  let best = a;
  for (const j of [a - 2, a - 1, a + 1, a + 2]) if (L[j] && Math.abs(L[j].x + L[j].w / 2 - mid) < Math.abs(L[best].x + L[best].w / 2 - mid)) best = j;
  return best;
}
export const centreItem = () => { const i = centreIndex(); return i >= 0 ? L[i].d : null; };
export function stepItem(k) { const i = centreIndex(), j = Math.min(L.length - 1, Math.max(0, i + k)); if (L[j]) centreCard(L[j].d.id, true); }
function updateBig() {                             // the year of the item we jumped to, else of the one in the middle
  const d = pinned && pinned.left === tl.scrollLeft && byId.has(pinned.a.id) ? byId.get(pinned.a.id).d : centreItem();
  // only short text: a plain year label ("1871", "c. 1541", "AD 476", "500 BC") as written, anything
  // longer ("completed 1734", "at least 45,500 years ago") as the item's year ("1734", "43,500 BC")
  const t = !d ? "" : /^(c\. )?(AD )?[\d,]+( BC)?$/.test(d.yl) ? d.yl : fmtYear(d.y);
  if (big.textContent !== t) big.textContent = t;
  big.style.setProperty("--s", Math.min(1, innerWidth * 0.94 / (big.offsetWidth || 1)));   // shrink if it would not fit
}
export function centreCard(id, smooth) {
  const p = byId.get(id); if (!p) return false;
  tl.scrollTo({ left: Math.max(0, p.x + p.w / 2 - innerWidth / 2), behavior: smooth ? "smooth" : "instant" });
  renderTimeline(); return true;
}

tl.addEventListener("wheel", e => {                // vertical mouse wheel scrolls sideways
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tl.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
let sraf = 0;
tl.addEventListener("scroll", () => {
  if (!sraf) sraf = requestAnimationFrame(() => { sraf = 0; renderTimeline(); updateBig(); updateMini(); });
}, { passive: true });

const cardOf = e => { const el = e.target.closest(".card"); return el && mountedCards.get(el.dataset.id); };
track.addEventListener("click", e => { const c = cardOf(e); if (c) app.openLB(c.p.d); });
track.addEventListener("pointerdown", e => { const c = cardOf(e); if (c) prefetch(c.p.d); }, { passive: true });

/* ---------- overview strip: every event is a tick at the same relative position as on the timeline ---------- */
const mini = $("#mini"), miniWin = $("#miniWin"), miniTip = $("#miniTip");
let miniPts = [];
const miniCanvas = document.createElement("canvas"); miniCanvas.id = "miniCanvas";
$("#miniTicks").appendChild(miniCanvas);
export const TYPE_COLOUR = { art: "#111", photo: "#111", artefact: "#c0602b" };

function buildMini() {
  const tw = track.scrollWidth || 1, W = mini.clientWidth || innerWidth - 32;
  miniPts = L.map(p => ({ x: (p.x + p.w / 2) / tw * W, d: p.d }));
  // ticks on a canvas: thousands of items would otherwise mean thousands of elements
  const dpr = devicePixelRatio || 1;
  miniCanvas.width = Math.round(W * dpr); miniCanvas.height = Math.round(20 * dpr);
  miniCanvas.style.width = W + "px"; miniCanvas.style.height = "20px";
  const g = miniCanvas.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, W, 20);
  const tickW = miniPts.length > 400 ? 1 : 2;
  for (const p of miniPts) {
    g.globalAlpha = p.d.ty === "photo" ? .3 : .8; g.fillStyle = TYPE_COLOUR[p.d.ty] || "#111";
    g.fillRect(p.x - tickW / 2, 0, tickW, 13);
  }
  g.globalAlpha = 1;
  // year labels: first, the era breaks, a few round years, last; skip any that would crowd a neighbour
  const labels = [];
  if (miniPts.length) {
    const first = miniPts[0].d, last = miniPts[miniPts.length - 1].d;
    labels.push({ x: 0, t: first.yl, cls: "first" });
    const marksY = [...new Set([...scale.breaks.map(b => b.y), 1000, 1800, 1950, 2000])].sort((a, b) => a - b);
    for (const Y of marksY) {
      if (Y <= first.y || Y > last.y) continue;
      const p = miniPts.find(p => p.d.y >= Y);
      const br = scale.breaks.find(b => b.y === Y);
      if (p) labels.push({ x: p.x, t: br ? br.label : String(Y), cls: br ? "era" : "", zz: br && br.compressed });
    }
    labels.push({ x: W, t: last.yl, cls: "last" });
  }
  // a label's box: text width estimated at 6 px per character (10 px font); first/last are aligned to the ends
  const box = l => { const w = l.t.length * 6 + 4;
    return l.cls === "first" ? [l.x, l.x + w] : l.cls === "last" ? [l.x - w, l.x] : [l.x - w / 2, l.x + w / 2]; };
  const rank = l => l.cls === "first" || l.cls === "last" ? 2 : l.cls === "era" ? 1 : 0;
  const kept = [];
  labels.sort((a, b) => a.x - b.x).forEach(l => {
    while (kept.length && box(kept[kept.length - 1])[1] + 10 > box(l)[0]) {   // overlaps the previous label
      if (rank(l) > rank(kept[kept.length - 1])) kept.pop(); else return;     // keep the more important one
    }
    kept.push(l);
  });
  $("#miniLabels").innerHTML = kept.map(l => `<span class="ml ${l.cls || ""}" style="left:${l.x.toFixed(1)}px">${esc(l.t)}</span>`).join("")
    + labels.filter(l => l.zz).map(l => `<i class="brk" style="left:${l.x.toFixed(1)}px" title="time compressed"></i>`).join("");
  updateMini(); updateBig();
}
function updateMini() {
  const tw = track.scrollWidth || 1, W = mini.clientWidth;
  miniWin.style.left = (tl.scrollLeft / tw * W) + "px";
  miniWin.style.width = (Math.min(1, innerWidth / tw) * W) + "px";
}
function miniX(e) { const r = mini.getBoundingClientRect(); return Math.min(r.width, Math.max(0, e.clientX - r.left)); }
function miniSeek(e) { tl.scrollLeft = miniX(e) / mini.clientWidth * track.scrollWidth - innerWidth / 2; }
function miniHover(e) {                            // desktop: name the event under the cursor
  if (!miniPts.length) return;
  const x = miniX(e);
  let a = 0, b = miniPts.length - 1;
  while (a < b) { const m = (a + b) >> 1; if (miniPts[m].x < x) a = m + 1; else b = m; }
  const best = a > 0 && Math.abs(miniPts[a - 1].x - x) < Math.abs(miniPts[a].x - x) ? miniPts[a - 1] : miniPts[a];
  miniTip.textContent = `${best.d.yl} · ${best.d.t}`;
  const half = Math.min(miniTip.offsetWidth / 2, 160), W = mini.clientWidth;
  miniTip.style.left = Math.min(W - half, Math.max(half, best.x)) + "px";
  mini.classList.add("tip");
}
let miniDrag = false;
mini.addEventListener("pointerdown", e => { miniDrag = true; mini.setPointerCapture(e.pointerId); miniSeek(e); e.preventDefault(); });
mini.addEventListener("pointermove", e => { if (miniDrag) miniSeek(e); if (isMouse(e)) miniHover(e); });
const miniEnd = () => { miniDrag = false; };
mini.addEventListener("pointerup", miniEnd); mini.addEventListener("pointercancel", miniEnd);
mini.addEventListener("pointerleave", () => mini.classList.remove("tip"));

let drag = null;                                   // drag-to-scroll with the mouse (touch scrolls natively)
tl.addEventListener("pointerdown", e => { if (isMouse(e) && e.button === 0) drag = { x: e.clientX, s: tl.scrollLeft, moved: false }; });
addEventListener("pointermove", e => { if (drag) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; tl.scrollLeft = drag.s - dx; } });
addEventListener("pointerup", () => setTimeout(() => drag = null, 0));
tl.addEventListener("click", e => { if (drag && drag.moved) { e.stopPropagation(); e.preventDefault(); } }, true);

export const timelineScroll = () => tl.scrollLeft;
// Where we are in time, to come back to after a filter change: the item in the middle of the screen.
// If we just jumped to an item and the user hasn't scrolled since, that item is the anchor (near the
// start or end the timeline can't put it in the middle, so the middle would name a different one).
let pinned = null;
export function timelineAnchor() {
  if (pinned && pinned.left === tl.scrollLeft) return pinned.a;
  const d = centreItem(); return d ? { id: d.id, y: d.y } : null;
}
const pin = p => { pinned = { a: { id: p.d.id, y: p.d.y }, left: tl.scrollLeft }; };
// Centre the item nearest in time to the anchor (the same item, if it is still shown).
export function centreNear(a) {
  if (!a || !L.length) return setTimelineScroll(0);
  let best = byId.get(a.id);
  if (!best) { best = L[0]; for (const p of L) if (Math.abs(p.d.y - a.y) < Math.abs(best.d.y - a.y)) best = p; }
  centreCard(best.d.id); updateBig(); updateMini(); pin(best);
}
export function setTimelineScroll(x) { tl.scrollLeft = x; renderTimeline(); updateBig(); updateMini(); }
export { fmtYear };
