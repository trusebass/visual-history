// Entry point: load the index, write the header, start the views, open a shared item link.
import { $, state } from "./state.js";
import { ITEMS, byId, loadIndex } from "./data.js";
import { initControls, refresh, setView } from "./controls.js";
import { openLB } from "./lightbox.js";
import { galleryTileCount } from "./gallery.js";
import { timelineTileCount } from "./timeline.js";

// small hooks for the automated tests (tests/smoke.py); harmless for visitors
window.__vh = { state, items: () => ITEMS.length, galleryTiles: galleryTileCount, timelineTiles: timelineTileCount,
  map: async () => (await import("./map.js"))._debug() };

function header() {
  const n = t => ITEMS.filter(d => d.ty === t).length;
  const art = n("art"), photo = n("photo"), artefact = n("artefact");
  const first = ITEMS[0], last = ITEMS[ITEMS.length - 1];
  // Seba's own text (wording updated by Seba for v2, 21 Dec 2026)
  $("#lede").textContent = `Artworks, photographs and artefacts from moments in history.\n`
    + `\n${art} artworks, ${photo} photographs and ${artefact} artefacts from moments that have led up to us: Wars and revolutions, voyages and discoveries, `
    + `disasters, and our first looks at atoms, black holes and the early universe.`;
  const span = last.y - first.y - (first.y < 0 && last.y > 0 ? 1 : 0);   // there is no year 0
  $("#stats").innerHTML = `<span><b>${span.toLocaleString("en")}</b> years</span><span><b>${art}</b> artworks</span><span><b>${photo}</b> photographs</span>`
    + (artefact ? `<span><b>${artefact}</b> artefacts</span>` : "") + `<span class="kb">Press <b>T</b> for the timeline</span>`;
}

function fromHash() {                            // #/item/<id> opens that image (shareable links)
  const m = location.hash.match(/^#\/item\/([a-z0-9-]+)/);
  if (m && byId.has(m[1])) openLB(byId.get(m[1]));
}

async function start() {
  try { await loadIndex(); }
  catch (e) { $("#gallery").innerHTML = `<p class="err">The collection could not be loaded (${e.message}). Please reload the page.</p>`; return; }
  header(); initControls(); refresh(false);
  if (/^#\/(map|timeline)$/.test(location.hash)) setView(location.hash.slice(2));
  fromHash();
  addEventListener("hashchange", fromHash);
}
start();
