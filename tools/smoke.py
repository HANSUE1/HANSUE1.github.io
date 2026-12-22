"""Smoke test: opens the site in Chromium and checks what must never break. Takes about 15 seconds.

Run it from the project root before you push:  python tools/smoke.py
Needs playwright, like tools/resume/build.py. Exits with an error if any check fails.
"""
import asyncio
import functools
import http.server
import pathlib
import threading

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
SECTIONS = ['home', 'skills', 'projects', 'archive', 'tools', 'experience', 'thoughts', 'contact']
failures = []


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # several pages load at once; the default of 5 refuses some of their files


def check(name, passed, detail=''):
    print('ok  ' if passed else 'FAIL', name, '' if passed else detail)
    if not passed:
        failures.append(name)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


async def open_page(browser, url, seen_intro=True, **options):
    context = await browser.new_context(**({'viewport': {'width': 1440, 'height': 900}} | options))
    if seen_intro:
        await context.add_init_script("sessionStorage.setItem('introSeen', '1')")
    page = await context.new_page()
    page.crashes = []
    page.on('pageerror', lambda error: page.crashes.append(str(error)))
    await page.goto(url, wait_until='domcontentloaded')
    return page


async def jump(page, section):
    await page.evaluate("id => document.getElementById(id).scrollIntoView({ behavior: 'instant' })", section)
    await page.wait_for_timeout(700)


async def first_visit(browser, url):
    page = await open_page(browser, url, seen_intro=False)
    await page.wait_for_timeout(4500)
    check('splash leaves by itself', await page.locator('#splash').count() == 0)
    await page.click('.skip-link')
    await page.wait_for_timeout(900)
    top = await page.evaluate("document.querySelector('#home').getBoundingClientRect().top")
    check('skip button lands on the portfolio', abs(top) < 5, top)
    check('first visit: no script errors', not page.crashes, page.crashes)


async def behaviour(browser, url):
    page = await open_page(browser, url + '#contact')
    await page.wait_for_timeout(4200)
    top = await page.evaluate("document.querySelector('#contact').getBoundingClientRect().top")
    check('a link to a section lands on it', 0 <= top < 200, top)
    await page.click('#contact-form button')
    check('empty contact form is not sent', await page.text_content('#form-feedback') == '')
    await jump(page, 'archive')
    check('side menu follows the scroll', 'Archive' in await page.evaluate("document.querySelector('#side-menu [aria-current]')?.textContent ?? ''"))
    check('archive has its three folders', await page.locator('#archive-desk .gf-root').count() == 3)
    await jump(page, 'thoughts')
    await page.click('.thought-card')
    check('field note opens', await page.locator('#article-dialog').is_visible())
    await page.keyboard.press('Escape')
    check('field note closes', not await page.locator('#article-dialog').is_visible())
    await page.emulate_media(reduced_motion='reduce')
    await page.wait_for_timeout(300)
    await page.emulate_media(reduced_motion='no-preference')
    await page.wait_for_timeout(500)
    hidden = await page.evaluate("[...document.querySelectorAll('.stats, .hero-intro, .project-card, .experience-item')].filter(el => getComputedStyle(el).opacity !== '1').length")
    check('changing the motion setting keeps content visible', hidden == 0, hidden)
    check('behaviour: no script errors', not page.crashes, page.crashes)


async def layout(browser, url, width, height):
    page = await open_page(browser, url, viewport={'width': width, 'height': height})
    await page.wait_for_timeout(1500)
    for section in SECTIONS:
        await jump(page, section)
    spill = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    check(f'{width}px: no sideways scroll', spill <= 0, spill)
    menus = await page.locator('.site-header:visible, #side-menu:visible').count()
    check(f'{width}px: exactly one menu', menus == 1, menus)
    check(f'{width}px: no script errors', not page.crashes, page.crashes)


async def main():
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(args=['--enable-gpu', '--ignore-gpu-blocklist'])  # WebGL on the CPU is too slow to time
        await asyncio.gather(first_visit(browser, url), behaviour(browser, url))
        await asyncio.gather(*(layout(browser, url, *size) for size in [(320, 640), (821, 700), (1200, 800)]))
        await browser.close()
    raise SystemExit(f'{len(failures)} failed' if failures else 0)


if __name__ == '__main__':
    asyncio.run(main())
