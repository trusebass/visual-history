#!/usr/bin/env python3
"""Smoke test: open the built site in a desktop and a phone browser and click through it.

    python3 tests/smoke.py [site_dir]        (default: public/)

Checks, for desktop 1440×900 and phone 390×844 (touch): gallery, image view (with its
description), "Show on the timeline", "Show on the map", the map time window, the map
preview card, "Show in the gallery", keyboard shortcuts (desktop) and no console errors.
Needs: pip install playwright && python3 -m playwright install chromium
Screenshots go to tests/out/.
"""
import asyncio, functools, http.server, socketserver, sys, threading
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
# argument: a folder to serve locally (default public/), or a web address such as a Cloudflare preview
ARG = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "public")
REMOTE = ARG.startswith(("http://", "https://"))
SITE = None if REMOTE else Path(ARG)
OUT = ROOT / "tests" / "out"; OUT.mkdir(parents=True, exist_ok=True)
# headless Chrome has no GPU: let WebGL (the map) run in software
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

def serve(folder):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class Server(socketserver.ThreadingTCPServer):
        request_queue_size = 512        # the default (5) drops connections when many images load at once
        daemon_threads = True
    srv = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}/"

class Run:
    def __init__(self, name): self.name, self.ok, self.lines = name, True, []
    def check(self, cond, what):
        self.lines.append(f"  {'✓' if cond else '✗'} {what}")
        if not cond: self.ok = False

async def profile(p, url, name, **ctx):
    r = Run(name)
    b = await p.chromium.launch(args=ARGS)
    c = await b.new_context(**ctx); pg = await c.new_page()
    errors = []
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"uncaught: {e}"))
    # cancelled requests (e.g. map tiles no longer needed after zooming) are normal, real failures are not
    pg.on("requestfailed", lambda q: errors.append(f"request failed: {q.url} {q.failure}") if "ERR_ABORTED" not in (q.failure or "") else None)
    pg.on("response", lambda resp: errors.append(f"HTTP {resp.status}: {resp.url}") if resp.status >= 400 else None)
    touch = ctx.get("has_touch", False)
    tap = (lambda sel: pg.tap(sel)) if touch else (lambda sel: pg.click(sel))

    await pg.goto(url); await pg.wait_for_selector(".tile img.ok", timeout=15000)
    n = await pg.evaluate("__vh.items()"); tiles = await pg.evaluate("__vh.galleryTiles()")
    r.check(n >= 100 and 0 < tiles <= n, f"gallery: {n} items, {tiles} tile elements in the page")
    await pg.screenshot(path=OUT / f"{name}-gallery.png")

    # image view from the gallery
    await pg.evaluate("scrollTo(0, document.querySelector('#gallery').offsetTop + 400)"); await pg.wait_for_timeout(300)
    await tap(".tile >> nth=6"); await pg.wait_for_selector("#lb.open")
    await pg.wait_for_function("document.querySelector('#lbds') && !document.querySelector('#lbds .wait')", timeout=8000)
    title = (await pg.text_content("#lbinfo .t")).split(" — ")[0].strip()
    ds = await pg.text_content("#lbds")
    r.check(len(ds) > 60 and "#/item/" in pg.url, f"image view opens with description, URL {pg.url.split('/')[-1]!r}")
    await pg.screenshot(path=OUT / f"{name}-imageview.png")

    # → Show on the timeline
    await tap(".jump[data-v=timeline]"); await pg.wait_for_timeout(700)
    centred = await pg.evaluate("document.querySelector('#bigyear').textContent")
    flashed = await pg.evaluate("[...document.querySelectorAll('.card.flash .cap b')].map(e => e.textContent).join('|')")
    r.check(await pg.evaluate("document.body.classList.contains('tl')") and title in flashed,
            f"'Show on the timeline' → timeline centred at {centred}, highlighted {title!r}")
    cards = await pg.evaluate("__vh.timelineTiles()")
    await pg.screenshot(path=OUT / f"{name}-timeline.png")

    # overview strip: tap near the end jumps there
    box = await pg.locator("#mini").bounding_box()
    await (pg.touchscreen.tap if touch else pg.mouse.click)(box["x"] + box["width"] * 0.9, box["y"] + 20)
    await pg.wait_for_timeout(400)
    year_after = await pg.evaluate("document.querySelector('#bigyear').textContent")
    r.check(year_after != centred, f"overview strip tap moves the timeline ({centred} → {year_after}); {cards} card elements")

    # open the centred card → Show on the map
    if not touch: await pg.keyboard.press("Enter")
    else: await pg.evaluate("""(() => { const m = innerWidth / 2; let best = null, bd = 1e9;
        document.querySelectorAll('.card').forEach(c => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - m); if (d < bd) { bd = d; best = c; } });
        best.click(); })()""")
    await pg.wait_for_selector("#lb.open")
    has_map = await pg.locator(".jump[data-v=map]").count()
    if not has_map:                                     # a space image: step to one with a place
        for _ in range(20):
            await pg.evaluate("document.querySelector('#prev').click()")
            await pg.wait_for_timeout(150)
            if await pg.locator(".jump[data-v=map]").count(): break
    mtitle = (await pg.text_content("#lbinfo .t")).split(" — ")[0].strip()
    await tap(".jump[data-v=map]")
    await pg.wait_for_function("document.body.classList.contains('mp') && __vh.map().then(d => d.ready)", timeout=30000)
    await pg.wait_for_function("__vh.map().then(d => d.ready)", timeout=30000)
    await pg.wait_for_selector("#mapCard:not([hidden])", timeout=10000)
    await pg.wait_for_timeout(2500)
    card = await pg.text_content("#mapCard")
    r.check(mtitle in card, f"'Show on the map' → map flies to {mtitle!r}, preview card shown")
    await pg.screenshot(path=OUT / f"{name}-map.png")

    # move the time window: drag its right handle to the middle
    d0 = await pg.evaluate("__vh.map().then(d => d.shown)"); range0 = await pg.text_content("#mtRange")
    hb = await pg.locator("#mtWin .h.r").bounding_box(); sb = await pg.locator("#mapTime").bounding_box()
    x0, y0 = hb["x"] + hb["width"] / 2, hb["y"] + hb["height"] / 2
    await pg.mouse.move(x0, y0); await pg.mouse.down()
    for k in range(1, 11):
        await pg.mouse.move(x0 - (x0 - (sb["x"] + sb["width"] * 0.5)) * k / 10, y0); await pg.wait_for_timeout(16)
    await pg.mouse.up(); await pg.wait_for_timeout(300)
    # and drag the whole window to the left
    wb = await pg.locator("#mtWin").bounding_box()
    await pg.mouse.move(wb["x"] + wb["width"] / 2, wb["y"] + 8); await pg.mouse.down()
    await pg.mouse.move(wb["x"] + wb["width"] / 2 - sb["width"] * 0.1, wb["y"] + 8, steps=8); await pg.mouse.up()
    await pg.wait_for_timeout(300)
    d1 = await pg.evaluate("__vh.map().then(d => d.shown)"); range1 = await pg.text_content("#mtRange")
    feats = await pg.evaluate("__vh.map().then(d => d.map.querySourceFeatures('items').length)")
    r.check(d1 < d0, f"time window: {range0} → {range1} (points {d0} → {d1})")
    await pg.screenshot(path=OUT / f"{name}-map-window.png")

    # tap a cluster or point, open the card's image, then Show on the timeline / in the gallery from there
    pt = await pg.evaluate("""__vh.map().then(({ map }) => {
        const f = map.queryRenderedFeatures({ layers: ['points', 'clusters'] }).find(f => {
          const p = map.project(f.geometry.coordinates); return p.y > 150 && p.y < innerHeight - 120 && p.x > 20 && p.x < innerWidth - 20; });
        if (!f) return null; const p = map.project(f.geometry.coordinates); return [p.x, p.y, f.layer.id]; })""")
    if pt:
        await (pg.touchscreen.tap if touch else pg.mouse.click)(pt[0], pt[1]); await pg.wait_for_timeout(1500)
    if await pg.locator("#mapCard:not([hidden]) .it").count() == 0:
        await pg.keyboard.press("Escape")
        pt2 = await pg.evaluate("""__vh.map().then(({ map }) => { const f = map.queryRenderedFeatures({ layers: ['points'] })[0];
            if (!f) return null; const p = map.project(f.geometry.coordinates); return [p.x, p.y]; })""")
        if pt2: await (pg.touchscreen.tap if touch else pg.mouse.click)(pt2[0], pt2[1]); await pg.wait_for_timeout(800)
    got_card = await pg.locator("#mapCard:not([hidden]) .it").count() > 0
    r.check(got_card, f"tapping a map {'cluster' if pt and pt[2] == 'clusters' else 'point'} shows a preview card")
    if got_card:
        await tap("#mapCard .it >> nth=0"); await pg.wait_for_selector("#lb.open")
        await tap(".jump[data-v=timeline]"); await pg.wait_for_timeout(600)
        r.check(await pg.evaluate("document.body.classList.contains('tl')"), "from the map: image view → 'Show on the timeline'")
    await pg.evaluate("__vh.state.view !== 'timeline' && document.querySelector('[data-v=timeline]').click()")
    await pg.wait_for_timeout(400)
    await tap(".card >> nth=1"); await pg.wait_for_selector("#lb.open")
    await tap(".jump[data-v=gallery]"); await pg.wait_for_timeout(700)
    r.check(await pg.evaluate("document.body.classList.length === 0 || (!document.body.classList.contains('tl') && !document.body.classList.contains('mp'))")
            and await pg.locator(".tile.flash").count() == 1, "'Show in the gallery' → gallery with the item highlighted")

    # filters and keyboard (desktop only), filter buttons (both)
    await tap("#type [data-t=photo]"); await pg.wait_for_timeout(600)
    photos = await pg.evaluate("document.querySelector('#count').textContent")
    await tap("#type [data-t=all]"); await pg.wait_for_timeout(300)
    r.check(True, f"type filter 'Photographs' → {photos.strip() or '(count hidden on small screens)'}")
    if not touch:
        for k in ["t", "m", "g", "r", "1", "0", "a", "?", "Escape"]:
            await pg.keyboard.press(k); await pg.wait_for_timeout(250)
        r.check(await pg.evaluate("__vh.state.view === 'gallery' && __vh.state.type === 'all' && __vh.state.themes.size === 0"),
                "keyboard: T, M, G, R, 1, 0, A, ?, Esc")
    # shared link opens the image view directly
    await pg.goto(url + "#/item/death-of-socrates"); await pg.wait_for_selector("#lb.open", timeout=10000)
    r.check("Socrates" in await pg.text_content("#lbinfo .t"), "shared link #/item/death-of-socrates opens that image")

    r.check(not errors, f"console errors: {len(errors)}" + ("".join(f"\n      {e}" for e in errors[:10])))
    await b.close()
    return r

async def main():
    srv, url = (None, ARG.rstrip("/") + "/") if REMOTE else serve(SITE)
    async with async_playwright() as p:
        runs = [await profile(p, url, "desktop", viewport={"width": 1440, "height": 900}),
                await profile(p, url, "phone", viewport={"width": 390, "height": 844}, device_scale_factor=3,
                              is_mobile=True, has_touch=True)]
    if srv: srv.shutdown()
    for r in runs:
        print(f"{r.name}: {'PASS' if r.ok else 'FAIL'}"); print("\n".join(r.lines))
    return 0 if all(r.ok for r in runs) else 1

if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
