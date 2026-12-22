"""Prints the 3D still lifes (src/desk/desk.ts) as pictures into images/desk/. Takes about 15 seconds.

They are what phones, reduced motion and the first moment on a computer show. Run it after `npm run build` when a scene
or a project's screenshot changed:  python tools/desk-posters.py [scene ...]
Needs playwright, like tools/smoke.py.
"""
import base64
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCREENS = {'hero': 'images/profile.webp', 'hero-tall': 'images/profile.webp', 'barangay': 'images/project-barangay.webp',
           'scraper': 'images/project-scraper.webp', 'portfolio': 'images/project-portfolio.webp'}
PRINT = """async ([shot, screen]) => {
  const { createDesk, SHOTS } = await import('/js/react/scenes.js');
  window.desk ??= createDesk(() => {});
  const [width, height] = SHOTS[shot].size;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  await desk.prepare(shot, screen);
  desk.draw(canvas, { shot, screen, x: 0, y: 0, scroll: 0, zoom: 0, aspect: width / height, crop: [.5, .5] });
  return canvas.toDataURL('image/webp', .86).split(',')[1];
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-gpu', '--ignore-gpu-blocklist'])
    page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/files/')  # any address on the site; the page itself is not needed
    page.evaluate("document.head.append(Object.assign(document.createElement('base'), { href: '/' }))")
    shots = sys.argv[1:] or page.evaluate("import('/js/react/scenes.js').then(({ SHOTS }) => Object.keys(SHOTS))")
    for shot in shots:
        picture = base64.b64decode(page.evaluate(PRINT, [shot, SCREENS.get(shot)]))
        (ROOT / 'images/desk' / f'{shot}.webp').write_bytes(picture)
        print(f'{shot}.webp', len(picture) // 1024, 'KB')
    browser.close()
