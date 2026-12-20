// Shared state and tiny helpers used by every module.
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// What the visitor has chosen. Every view reads this; controls.js changes it.
export const state = {
  view: "gallery",          // "gallery" | "timeline" | "map"
  type: "all",              // "all" or a type key ("art", "photo", "artefact")
  themes: new Set(),        // theme keys; empty = all topics
};

// Modules register their public functions here, so they can call each other
// without import cycles (e.g. the lightbox asks the timeline to centre an item).
export const app = {};

export const isMouse = e => e.pointerType === "mouse";
