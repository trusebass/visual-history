// CONTROLS: the floating bar (views, type, topics), scroll memory, keyboard, resizing.
import { $, state, app } from "./state.js";
import { ITEMS, TYPES, THEMES, TYPE, visible, broken } from "./data.js";
import { layoutGallery, renderGallery, galleryPlace, galleryTile } from "./gallery.js";
import { layoutTimeline, centreCard, centreItem, stepItem, timelineCard, timelineAnchor, centreNear, setTimelineScroll } from "./timeline.js";
import { openLB, closeLB, lbOpen, lbItem, stepLB, jump } from "./lightbox.js";

const KEYS = { art: "R", photo: "P", artefact: "F" };      // type shortcuts (A = all)
let themeKeys = [];                                        // themes that have items, in order: keys 1…n
let map = null;                                            // the map module, loaded on first use

export function initControls() {
  // type buttons: only types that exist in the data
  const present = TYPES.filter(t => ITEMS.some(d => d.ty === t.key));
  $("#type").innerHTML = `<button data-t="all" class="on" title="All (A)">All</button>` + present.map(t =>
    `<button data-t="${t.key}" title="${t.plural} (${KEYS[t.key] || ""})">${t.plural === t.short ? t.plural : `<span class="lg">${t.plural}</span><span class="sm">${t.short}</span>`}</button>`).join("");
  // legend for the timeline
  $("#legend").innerHTML = present.map(t => `<span><i class="dot ${t.key}"></i>${t.label}</span>`).join("");
  $("#mapLegend").innerHTML = present.map(t => `<span><i class="mdot ${t.key}"></i>${t.label}</span>`).join("");
  // topic chips: only topics that have items
  themeKeys = THEMES.filter(t => ITEMS.some(d => d.th.includes(t.key))).map(t => t.key);
  const themesEl = $("#themes");
  themeKeys.forEach((k, i) => {
    const t = THEMES.find(x => x.key === k);
    const b = document.createElement("button"); b.className = "chip"; b.textContent = t.label; b.dataset.k = k; b.title = `${t.label} (${i + 1})`;
    b.onclick = () => toggleTheme(k); themesEl.appendChild(b);
  });
  $("#helpTable").innerHTML = [
    ["<kbd>G</kbd> / <kbd>T</kbd> / <kbd>M</kbd>", "Gallery / Timeline / Map"],
    [`<kbd>A</kbd> ${present.map(t => `<kbd>${KEYS[t.key]}</kbd>`).join(" ")}`, `All / ${present.map(t => t.plural).join(" / ")}`],
    [`<kbd>1</kbd> – <kbd>${themeKeys.length}</kbd>`, "Toggle a topic &nbsp;·&nbsp; <kbd>0</kbd> clears topics"],
    ["<kbd>←</kbd> <kbd>→</kbd>", "Timeline: previous / next event<br>Open image: previous / next image"],
    ["<kbd>Enter</kbd>", "Timeline: open the event in the centre"],
    ["<kbd>V</kbd> &nbsp; <kbd>M</kbd>", "Open image: show it in the other view / on the map"],
    ["<kbd>Esc</kbd>", "Close"], ["<kbd>?</kbd>", "This help"],
  ].map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");

  $("#type").onclick = e => { const b = e.target.closest("button"); if (b) setType(b.dataset.t); };
  $("#view").onclick = e => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); };
  $("#topicsBtn").onclick = e => { e.stopPropagation(); themesEl.classList.toggle("open"); };
  $("#helpBtn").onclick = () => $("#help").classList.add("open");
  $("#help").onclick = () => $("#help").classList.remove("open");
  addEventListener("click", e => { if (!e.target.closest("#bar")) themesEl.classList.remove("open"); });
  Object.assign(app, { openLB, currentList, showIn, dropBroken, refresh, setView });
  fitBar(); addEventListener("resize", fitBar);
}

// collapse the topic chips into the "Topics ▾" popover when the bar would not fit on the screen
function fitBar() {
  const bar = $("#bar");
  bar.classList.remove("compact");
  if (bar.scrollWidth > innerWidth - 24) bar.classList.add("compact");
}

function toggleTheme(k) { saveScroll(); state.themes.has(k) ? state.themes.delete(k) : state.themes.add(k); syncButtons(); refresh(true, true); }
function clearThemes() { if (!state.themes.size) return; saveScroll(); state.themes.clear(); syncButtons(); refresh(true, true); }
function setType(t) { if (t === state.type) return; saveScroll(); state.type = t; syncButtons(); refresh(true, true); }

export async function setView(v, keep) {
  if (v === state.view) return;
  saveScroll(); state.view = v; syncButtons();
  document.body.classList.toggle("tl", v === "timeline");
  document.body.classList.toggle("mp", v === "map");
  if (v === "map") {
    map = map || await import("./map.js");
    map.showMap();
  } else if (map) map.hideMap();
  refresh(!keep);
}
function syncButtons() {
  [...$("#type").children].forEach(b => b.classList.toggle("on", b.dataset.t === state.type));
  [...$("#view").children].forEach(b => b.classList.toggle("on", b.dataset.v === state.view));
  [...$("#themes").children].forEach(b => b.classList.toggle("on", state.themes.has(b.dataset.k)));
}

/* scroll memory: in the gallery every filter remembers its own position; the timeline remembers
   a moment in time, so switching All/Art/Photographs/Artefacts or topics keeps you in the same era */
const scrollMem = { gallery: {}, timeline: null };
const fkey = () => state.type + "|" + [...state.themes].sort().join(",");
function saveScroll() {
  if (state.view === "gallery") scrollMem.gallery[fkey()] = scrollY;
  else if (state.view === "timeline") scrollMem.timeline = timelineAnchor();
}
function restoreScroll() {
  const gal = $("#gallery");
  if (state.view === "gallery") {
    const p = scrollMem.gallery[fkey()] ?? (scrollY > gal.offsetTop ? gal.offsetTop - 12 : 0);   // a new filter jumps to the first results
    scrollTo({ top: p, behavior: "instant" }); renderGallery(false);
  } else if (state.view === "timeline") centreNear(scrollMem.timeline);
}

export function refresh(restore, animate) {
  const n = visible().length;
  $("#count").textContent = n + " / " + ITEMS.length;
  $("#tcount").textContent = state.themes.size ? " · " + state.themes.size : "";
  $("#topicsBtn").classList.toggle("has", state.themes.size > 0);
  if (state.view === "gallery") layoutGallery(animate);
  else if (state.view === "timeline") layoutTimeline();
  else if (map) map.updateMap();
  if (restore) restoreScroll();
}

function currentList() { return state.view === "map" && map ? map.mapList() : visible(); }

let brokenTimer;
function dropBroken(id) {                       // an image failed to load: leave the item out instead of showing a hole
  if (broken.has(id)) return;
  broken.add(id); clearTimeout(brokenTimer); brokenTimer = setTimeout(() => refresh(false), 150);
}

function flash(el) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); }

// switch to view v and bring item d into focus there
async function showIn(v, d) {
  // the item must pass the filters of the target view; if not, clear them so it can be shown
  if (!visible().some(x => x.id === d.id)) { state.type = "all"; state.themes.clear(); syncButtons(); refresh(false); }
  await setView(v, true);
  if (v === "timeline") {
    requestAnimationFrame(() => { centreCard(d.id, false); const c = timelineCard(d.id); if (c) flash(c.el); });
  } else if (v === "gallery") {
    const p = galleryPlace(d.id); if (!p) return;
    const gal = $("#gallery");
    requestAnimationFrame(() => {
      scrollTo({ top: Math.max(0, gal.offsetTop + p.y + p.h / 2 - innerHeight / 2), behavior: "instant" });
      renderGallery(false);
      setTimeout(() => { const t = galleryTile(d.id); if (t) flash(t.el); }, 120);
    });
  } else if (v === "map") map.showOnMap(d);
}

/* ---------- keyboard ---------- */
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest("input, textarea")) return;
  const k = e.key, lower = k.toLowerCase();
  if ($("#help").classList.contains("open")) { $("#help").classList.remove("open"); e.preventDefault(); return; }
  if (lbOpen()) {
    if (k === "Escape") closeLB();
    else if (k === "ArrowRight") stepLB(1);
    else if (k === "ArrowLeft") stepLB(-1);
    else if (lower === "v") jump();
    else if (lower === "m") jump("map");
    else return;
    e.preventDefault(); return;
  }
  const typeKey = Object.entries(KEYS).find(([, v]) => v.toLowerCase() === lower);
  if (lower === "g") setView("gallery");
  else if (lower === "t") setView("timeline");
  else if (lower === "m") setView("map");
  else if (lower === "a") setType("all");
  else if (typeKey && ITEMS.some(d => d.ty === typeKey[0])) setType(typeKey[0]);
  else if (k >= "1" && k <= "9" && +k <= themeKeys.length) toggleTheme(themeKeys[+k - 1]);
  else if (k === "0") clearThemes();
  else if (k === "?") $("#help").classList.add("open");
  else if (k === "Escape") { $("#themes").classList.remove("open"); if (map) map.closeCard(); }
  else if (state.view === "timeline" && (k === "ArrowRight" || k === "ArrowLeft")) stepItem(k === "ArrowRight" ? 1 : -1);
  else if (state.view === "timeline" && k === "Enter") { const d = centreItem(); if (d) openLB(d); }
  else if (state.view === "timeline" && k === "Home") setTimelineScroll(0);
  else if (state.view === "timeline" && k === "End") setTimelineScroll(1e9);
  else return;
  e.preventDefault();
});

/* ---------- resizing ---------- */
let idle; addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return; $("#bar").classList.add("awake"); clearTimeout(idle);
  idle = setTimeout(() => $("#bar").classList.remove("awake"), 1800);
});
let galW = 0;
new ResizeObserver(() => { const w = $("#gallery").clientWidth; if (w && w !== galW) { galW = w; if (state.view === "gallery") layoutGallery(false); } }).observe($("#gallery"));
let rz, lastW = innerWidth, lastH = innerHeight;
addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => {
  const sameW = innerWidth === lastW, dH = Math.abs(innerHeight - lastH);
  if (sameW && (state.view !== "timeline" || dH < 2)) return;     // mobile URL-bar show/hide changes only the height
  lastW = innerWidth; lastH = innerHeight;
  if (state.view === "timeline") {
    // the timeline sizes its images from the screen height, so a new height moves every image;
    // keep the image that was in the centre in the centre
    const d = centreItem();
    refresh(false);
    if (d) centreCard(d.id, false);
  } else refresh(false);
}, 150); });
