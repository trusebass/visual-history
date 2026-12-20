#!/usr/bin/env python3
"""Phase 3 test: ~2,000 synthetic items. Does the page stay small and smooth?

    python3 tests/perf.py [N]          (default 2000)

Makes a throw-away site with N fake items (tests/make_synthetic.py → tests/out/synthetic,
never data/items/), then on desktop and phone:
  - scrolls the gallery from top to bottom and prints how many tile elements are in the page
  - scrolls the timeline from start to end and prints how many card elements are in the page
  - measures frame times while scrolling (headless Chrome without GPU: a pessimistic number)
  - opens the map, moves the time window, prints the era-break labels and takes screenshots
Fails if the gallery or timeline ever has 150 or more tile elements.
"""
import asyncio, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from smoke import serve, ARGS, OUT
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
LIMIT = 150

FRAMES = """(() => { window.__ft = []; let last = performance.now(); window.__ftOn = true;
  const f = t => { window.__ft.push(t - last); last = t; if (window.__ftOn) requestAnimationFrame(f); }; requestAnimationFrame(f); })()"""
STOP = """(() => { window.__ftOn = false; const a = window.__ft.slice(2).sort((x, y) => x - y);
  if (!a.length) return null; const avg = a.reduce((s, x) => s + x, 0) / a.length;
  return { frames: a.length, avg: +avg.toFixed(1), p95: +a[Math.floor(a.length * .95)].toFixed(1), fps: +(1000 / avg).toFixed(0) }; })()"""

async def run(p, url, name, **ctx):
    ok = True; out = []
    b = await p.chromium.launch(args=ARGS); c = await b.new_context(**ctx); pg = await c.new_page()
    errors = []
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    await pg.goto(url); await pg.wait_for_selector(".tile")
    n = await pg.evaluate("__vh.items()")
    # ---- gallery: scroll top → bottom in 40 steps
    H = await pg.evaluate("document.documentElement.scrollHeight - innerHeight")
    counts = []
    await pg.evaluate(FRAMES)
    for k in range(41):
        await pg.mouse.wheel(0, 0)
        await pg.evaluate(f"scrollTo(0, {H * k / 40})"); await pg.wait_for_timeout(60)
        counts.append(await pg.evaluate("__vh.galleryTiles()"))
    g_ft = await pg.evaluate(STOP)
    # wheel-scroll a few screens for a realistic frame-time sample
    await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(200); await pg.mouse.move(200, 400)
    await pg.evaluate(FRAMES)
    for _ in range(60): await pg.mouse.wheel(0, 120); await pg.wait_for_timeout(16)
    g_wheel = await pg.evaluate(STOP)
    out.append(f"  gallery ({n} items, page height {H + 0:,.0f} px): tile elements while scrolling: "
               f"min {min(counts)}, max {max(counts)}, samples {counts[::5]}")
    out.append(f"  gallery frame times while wheel-scrolling: {g_wheel}")
    ok &= max(counts) < LIMIT
    # ---- timeline: scroll start → end in 40 steps
    await pg.keyboard.press("t") if not ctx.get("has_touch") else await pg.click("[data-v=timeline]")
    await pg.wait_for_timeout(500)
    Wt = await pg.evaluate("document.querySelector('#timeline').scrollWidth - innerWidth")
    tcounts = []
    await pg.evaluate(FRAMES)
    for k in range(41):
        await pg.evaluate(f"document.querySelector('#timeline').scrollLeft = {Wt * k / 40}"); await pg.wait_for_timeout(60)
        tcounts.append(await pg.evaluate("__vh.timelineTiles()"))
    t_ft = await pg.evaluate(STOP)
    out.append(f"  timeline (track width {Wt:,.0f} px): card elements while scrolling: min {min(tcounts)}, max {max(tcounts)}, samples {tcounts[::5]}")
    out.append(f"  timeline frame times while jumping through: {t_ft}")
    ok &= max(tcounts) < LIMIT
    # deep time: era labels on the overview strip and markers on the axis
    mini = await pg.evaluate("[...document.querySelectorAll('#miniLabels .ml')].map(e => e.textContent)")
    brk = await pg.evaluate("document.querySelectorAll('#miniLabels .brk').length")
    out.append(f"  overview strip labels: {mini}  (+{brk} '//' compressed-time markers)")
    await pg.evaluate("document.querySelector('#timeline').scrollLeft = 0"); await pg.wait_for_timeout(300)
    eras = await pg.evaluate("[...document.querySelectorAll('.era')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 8)")
    out.append(f"  axis era markers near the start: {eras}")
    await pg.screenshot(path=OUT / f"perf-{name}-timeline-deeptime.png")
    # ---- map: time window strip with era breaks
    await pg.keyboard.press("m") if not ctx.get("has_touch") else await pg.click("[data-v=map]")
    await pg.wait_for_function("__vh.map().then(d => d.ready)", timeout=30000); await pg.wait_for_timeout(1500)
    labels = await pg.evaluate("[...document.querySelectorAll('#mtLabels .ml')].map(e => e.textContent)")
    d0 = await pg.evaluate("__vh.map().then(d => d.shown)")
    hb = await pg.locator("#mtWin .h.l").bounding_box(); sb = await pg.locator("#mapTime").bounding_box()
    await pg.mouse.move(hb["x"] + 3, hb["y"] + 8); await pg.mouse.down()
    await pg.evaluate(FRAMES)
    await pg.mouse.move(sb["x"] + sb["width"] * 0.55, hb["y"] + 8, steps=30); await pg.mouse.up()
    m_ft = await pg.evaluate(STOP)
    await pg.wait_for_timeout(500)
    d1 = await pg.evaluate("__vh.map().then(d => d.shown)"); rng = await pg.text_content("#mtRange")
    out.append(f"  map strip labels: {labels}")
    out.append(f"  map time window: {d0} → {d1} points ({rng}); frame times while dragging: {m_ft}")
    ok &= d1 < d0
    await pg.screenshot(path=OUT / f"perf-{name}-map.png")
    types = await pg.evaluate("[...document.querySelectorAll('#type button')].map(b => b.textContent)")
    out.append(f"  type buttons: {types}")
    out.append(f"  console errors: {len(errors)}" + "".join(f"\n      {e}" for e in errors[:5]))
    ok &= not errors
    await b.close()
    return ok, out

async def main():
    subprocess.run([sys.executable, str(ROOT / "tests" / "make_synthetic.py"), str(N)], check=True)
    srv, url = serve(ROOT / "tests" / "out" / "synthetic")
    async with async_playwright() as p:
        res = [("desktop 1440×900", await run(p, url, "desktop", viewport={"width": 1440, "height": 900})),
               ("phone 390×844", await run(p, url, "phone", viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True))]
    srv.shutdown()
    for name, (ok, lines) in res:
        print(f"{name}: {'PASS' if ok else 'FAIL'}"); print("\n".join(lines))
    return 0 if all(ok for _, (ok, _) in res) else 1

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
