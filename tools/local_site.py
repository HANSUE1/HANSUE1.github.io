"""Serves the site on this computer for the other tools, and opens it in a browser that draws 3D on the real graphics card."""
import contextlib
import functools
import http.server
import pathlib
import threading

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # several pages load at once; the default of 5 refuses some of their files


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextlib.asynccontextmanager
async def open_site():
    """Gives a browser and the address of the site."""
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(args=['--enable-gpu', '--ignore-gpu-blocklist'])  # WebGL on the CPU is too slow to time
        try:
            yield browser, f'http://127.0.0.1:{server.server_port}/'
        finally:
            await browser.close()
            server.shutdown()
