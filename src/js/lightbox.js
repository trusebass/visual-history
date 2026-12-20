// IMAGE VIEW (lightbox): big image, description, links, and jumps to the other views.
//
// Opens instantly: the preview that the gallery/timeline already loaded is shown at once,
// and the large image replaces it when it has arrived. Title, year and credit come from
// the index; the description and links load from data/details/<id>.json (usually already
// prefetched on pointerdown/hover).
import { $, esc, state, app } from "./state.js";
import { TYPE, THEME, largeURL, imgURL, preload, details } from "./data.js";

const lb = $("#lb"), img = $("#lbimg"), info = $("#lbinfo");
let list = [], idx = 0;
export const lbOpen = () => lb.classList.contains("open");
export const lbItem = () => list[idx];

export function openLB(d, from) {
  list = from || app.currentList(); idx = list.findIndex(x => x.id === d.id);
  if (idx < 0) { list = [d, ...list]; idx = 0; }
  show(); lb.classList.add("open"); document.body.classList.add("lbo"); lb.scrollTop = 0;
}
export function closeLB() {
  if (!lbOpen()) return;
  lb.classList.remove("open"); document.body.classList.remove("lbo");
  if (location.hash.startsWith("#/item/")) history.replaceState(null, "", location.pathname + location.search);
}
const wikiTitle = u => decodeURIComponent(u.split("/wiki/")[1] || u).replace(/_/g, " ");

function show() {
  const d = list[idx]; img.alt = d.t;
  const big = largeURL(d), hi = preload(big);
  if (hi.complete && hi.naturalWidth) img.src = big;          // large version already cached
  else {
    // show the best version we already have (the 400/900 preview is cached from the gallery), then swap
    const tile = document.querySelector(`.tile[data-id="${CSS.escape(d.id)}"] img, .card[data-id="${CSS.escape(d.id)}"] img`);
    img.src = tile && tile.currentSrc ? tile.currentSrc : imgURL(d, 400);
    hi.onload = () => { if (list[idx] === d) img.src = big; };
  }
  [idx - 1, idx + 1].forEach(j => { const n = list[(j + list.length) % list.length]; if (n) { preload(imgURL(n, 400)); preload(largeURL(n)); details(n.id).catch(() => {}); } });
  history.replaceState(null, "", "#/item/" + d.id);
  const tags = [TYPE[d.ty].label, ...d.th.map(t => THEME[t].label)].join(" · ");
  const jumps = [];
  if (state.view !== "gallery") jumps.push(["gallery", "Show in the gallery", state.view === "timeline" ? "V" : "G"]);
  if (state.view !== "timeline") jumps.push(["timeline", "Show on the timeline", state.view === "gallery" ? "V" : "T"]);
  if (state.view !== "map" && d.la != null) jumps.push(["map", "Show on the map", "M"]);
  info.innerHTML = `<div class="t">${esc(d.t)} <span>— ${esc(d.yl)}</span></div>
    <div class="m"><span id="lbcredit">${esc(d.c)}</span> &nbsp;·&nbsp; ${esc(tags)}</div>
    <p class="ds" id="lbds"><span class="wait">…</span></p><div id="lblinks"></div>
    <div class="jumps">${jumps.map(([v, label, key]) => `<button class="jump" data-v="${v}">${label} &nbsp;<span style="opacity:.5">${key}</span></button>`).join("")}</div>
    ${d.la == null ? `<div class="nomap">In space: not on the map</div>` : ""}`;
  info.querySelectorAll(".jump").forEach(b => b.onclick = e => { e.stopPropagation(); jump(b.dataset.v); });
  details(d.id).then(x => {
    if (list[idx] !== d) return;
    if (x.d) $("#lbcredit").textContent = `${d.c}, ${x.d}`;
    $("#lbds").textContent = x.ds;
    const links = [];
    if (x.event) links.push(`<a href="${esc(x.event)}" target="_blank" rel="noopener">Event: ${esc(wikiTitle(x.event))}</a>`);
    if (x.more) links.push(`<a href="${esc(x.more)}" target="_blank" rel="noopener">More: ${esc(wikiTitle(x.more))}</a>`);
    links.push(`<a href="${esc(x.src)}" target="_blank" rel="noopener">Image source (${esc(x.lic)})</a>`);
    $("#lblinks").innerHTML = links.join("") + (x.note ? `<p class="note">${esc(x.note)}</p>` : "");
  }).catch(() => { if (list[idx] === d) $("#lbds").textContent = "The description could not be loaded. Check the connection and open the image again."; });
}
export function stepLB(k) { idx = (idx + k + list.length) % list.length; show(); lb.scrollTop = 0; }

// V = the "other" view: gallery ↔ timeline (from the map: the timeline)
export function jump(v) {
  const d = list[idx]; if (!d) return;
  if (!v) v = state.view === "timeline" ? "gallery" : "timeline";
  if (v === "map" && d.la == null) return;
  closeLB(); app.showIn(v, d);
}

$("#prev").onclick = e => { e.stopPropagation(); stepLB(-1); };
$("#next").onclick = e => { e.stopPropagation(); stepLB(1); };
$("#close").onclick = e => { e.stopPropagation(); closeLB(); };
lb.onclick = e => { if (e.target === lb) closeLB(); };
let tx = null;                                   // swipe left/right on touch screens
lb.addEventListener("touchstart", e => { tx = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
lb.addEventListener("touchend", e => {
  if (!tx) return; const t = e.changedTouches[0], dx = t.clientX - tx.x, dy = t.clientY - tx.y; tx = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) stepLB(dx < 0 ? 1 : -1);
});
