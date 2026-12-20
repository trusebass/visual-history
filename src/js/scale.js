// Piecewise time scale: maps a year to a position 0…1 and back.
//
// History is very uneven: tens of thousands of years of prehistory, few items, then
// hundreds of items in the last two centuries. A straight line would squeeze the 20th
// century into a sliver. So time is cut at era breaks, and each era gets a share of
// the width that depends on how many items it holds and (less) on how long it is.
//
//   75,000 BC ─/ /─ 3000 BC ──── AD 1 ────── 1500 ──── 1900 ──── 2026
//            (compressed)
export const ERA_BREAKS = [-100000, -10000, -3000, 1, 1500, 1900];

export function fmtYear(y) {
  if (y < 0) return (-y).toLocaleString("en") + " BC";
  if (y < 1000) return "AD " + y;
  return String(y);
}

export function makeScale(years) {
  if (!years.length) years = [0, 1];
  let lo = Infinity, hi = -Infinity;
  for (const y of years) { if (y < lo) lo = y; if (y > hi) hi = y; }
  if (hi - lo < 1) hi = lo + 1;
  const b = [lo, ...ERA_BREAKS.filter(x => x > lo && x < hi), hi];
  const n = b.length - 1, counts = new Array(n).fill(0);
  for (const y of years) {
    let i = 0; while (i < n - 1 && y >= b[i + 1]) i++;
    counts[i]++;
  }
  // share = mostly "how many items", partly "how long" (square root, so deep time stays small)
  const lens = b.slice(1).map((x, i) => Math.sqrt(x - b[i]));
  const sumL = lens.reduce((a, c) => a + c, 0), sumC = years.length;
  const w = counts.map((c, i) => 0.6 * c / sumC + 0.4 * lens[i] / sumL);
  const sumW = w.reduce((a, c) => a + c, 0);
  const pos = [0]; w.forEach(v => pos.push(pos[pos.length - 1] + v / sumW));
  pos[n] = 1;
  const yearsPerUnit = b.slice(1).map((x, i) => (x - b[i]) / Math.max(1e-9, pos[i + 1] - pos[i]));
  return {
    lo, hi,
    x(y) {                                   // year → 0…1
      if (y <= lo) return 0; if (y >= hi) return 1;
      let i = 0; while (i < n - 1 && y >= b[i + 1]) i++;
      return pos[i] + (y - b[i]) / (b[i + 1] - b[i]) * (pos[i + 1] - pos[i]);
    },
    year(t) {                                // 0…1 → year
      if (t <= 0) return lo; if (t >= 1) return hi;
      let i = 0; while (i < n - 1 && t >= pos[i + 1]) i++;
      return b[i] + (t - pos[i]) / Math.max(1e-9, pos[i + 1] - pos[i]) * (b[i + 1] - b[i]);
    },
    // inner era breaks with labels; "compressed" where time runs much faster on the left side
    breaks: b.slice(1, -1).map((y, i) => ({ y, t: pos[i + 1], label: fmtYear(y),
      compressed: yearsPerUnit[i] > 4 * yearsPerUnit[i + 1] })),
  };
}
