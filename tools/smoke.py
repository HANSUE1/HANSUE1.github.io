"""Smoke test: opens the site in Chromium and checks what must never break. Takes about 45 seconds.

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


async def open_page(browser, url, **options):
    context = await browser.new_context(**({'viewport': {'width': 1440, 'height': 900}} | options))
    page = await context.new_page()
    page.crashes = []
    page.on('pageerror', lambda error: page.crashes.append(str(error)))
    await page.goto(url, wait_until='domcontentloaded')
    return page


async def jump(page, section):
    await page.evaluate("id => document.getElementById(id).scrollIntoView({ behavior: 'instant' })", section)
    await page.wait_for_timeout(700)


async def first_visit(browser, url):
    page = await open_page(browser, url)
    await page.wait_for_selector('.name-portal[data-gp-motion="on"]')
    greeting = await page.text_content('.portal-hello')
    check('opening greets by name', 'Hans Santos' in greeting, greeting)
    check('the title hides the menu', not await page.locator('.site-header').is_visible())
    await page.click('.skip-link')
    await page.wait_for_timeout(900)
    top = await page.evaluate("document.querySelector('#home').getBoundingClientRect().top")
    check('skip button lands on the portfolio', abs(top) < 5, top)
    check('first visit: no script errors', not page.crashes, page.crashes)


async def behaviour(browser, url):
    page = await open_page(browser, url + '#contact')
    await page.wait_for_timeout(4200)
    top = await page.evaluate("document.querySelector('#contact').getBoundingClientRect().top")
    check('a link to a section lands on it', -1 <= top < 200, top)
    await page.click('#contact-form button')
    check('empty contact form is not sent', await page.text_content('#form-feedback') == '')
    await jump(page, 'archive')
    check('nav follows the scroll', await page.text_content('.nav-link[aria-current]') == 'Archive')
    await page.click('.folder:nth-of-type(2) summary')
    open_folders = await page.evaluate("[...document.querySelectorAll('.folder[open] summary')].map(el => el.textContent)")
    check('one folder opens and the others close', open_folders == ['Labs'], open_folders)
    await jump(page, 'thoughts')
    await page.click('.thought-card')
    check('field note opens', await page.locator('#article-dialog').is_visible())
    await page.keyboard.press('Escape')
    check('field note closes', not await page.locator('#article-dialog').is_visible())
    await page.emulate_media(reduced_motion='reduce')
    await page.wait_for_timeout(300)
    await page.emulate_media(reduced_motion='no-preference')
    await page.wait_for_timeout(500)
    hidden = await page.evaluate("[...document.querySelectorAll('main .section-title, .skill, .project-meta, .folder, .experience-item, .contact-form')].filter(el => getComputedStyle(el).opacity !== '1').length")
    check('changing the motion setting keeps content visible', hidden == 0, hidden)
    check('behaviour: no script errors', not page.crashes, page.crashes)


async def room(browser, url):
    page = await open_page(browser, url + '#home')
    await page.wait_for_selector('html.room-on', timeout=25000, state='attached')
    await page.wait_for_timeout(1200)
    check('the page draws the room', await page.locator('#room canvas').count() == 1)
    visible = "getComputedStyle(document.querySelector('.hero-title')).opacity"
    check('the headline shows', await page.evaluate(visible) == '1')
    picture = await page.screenshot()
    await page.mouse.wheel(0, 700)
    await page.wait_for_timeout(1500)
    check('scrolling moves the camera', await page.screenshot() != picture)
    check('the headline gives way', await page.evaluate(visible) == '0')
    check('room: no script errors', not page.crashes, page.crashes)
    calm = await open_page(browser, url + '#home', reduced_motion='reduce')
    await calm.wait_for_timeout(2500)
    still = await calm.evaluate("[document.documentElement.classList.contains('room-on'), document.querySelector('.hero .shot-still').naturalWidth]")
    check('reduced motion: a still instead of the room', still == [False, 1600], still)


async def crime_scene(browser, url):
    page = await open_page(browser, url)
    await page.wait_for_selector('.name-portal[data-gp-motion="on"]')
    await page.evaluate("window.scrollTo({ top: document.querySelector('[data-gp-pin]').clientHeight * 1.32, behavior: 'instant' })")
    await page.wait_for_timeout(1000)
    await page.evaluate("document.getElementById('about-tab-investigate').click()")
    ready = await page.wait_for_selector('.crime[data-state="ready"]', timeout=20000)
    check('crime scene starts', ready is not None)
    # The USB stick lies lowest, closest to the dock. Until something is picked up, the words also uncover themselves after 10 seconds.
    await page.wait_for_timeout(1200)
    spot = await page.locator('.crime-spot').nth(3).bounding_box()
    await page.mouse.click(spot['x'] + spot['width'] / 2, spot['y'] + spot['height'] / 2)
    await page.wait_for_timeout(400)
    check('picking up evidence recovers its words', await page.locator('.crime [data-recovered]').count() == 1)
    check('the way back has the focus', await page.evaluate("document.activeElement.className") == 'crime-back')
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(1500)
    check('Escape returns to the evidence', 'evidence 4' in (await page.evaluate("document.activeElement.getAttribute('aria-label') ?? ''")))
    check('crime scene: no script errors', not page.crashes, page.crashes)


async def layout(browser, url, width, height):
    page = await open_page(browser, url, viewport={'width': width, 'height': height})
    await page.wait_for_timeout(1500)
    for section in SECTIONS:
        await jump(page, section)
    spill = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    check(f'{width}px: no sideways scroll', spill <= 0, spill)
    check(f'{width}px: the nav shows', await page.locator('.site-header').is_visible())
    rows = await page.evaluate("new Set([...document.querySelectorAll('.nav-link')].map(el => el.offsetTop)).size")
    check(f'{width}px: the nav is one row', rows == 1, rows)
    check(f'{width}px: no script errors', not page.crashes, page.crashes)


async def main():
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(args=['--enable-gpu', '--ignore-gpu-blocklist'])  # WebGL on the CPU is too slow to time
        await asyncio.gather(first_visit(browser, url), behaviour(browser, url), layout(browser, url, 320, 640))
        # One at a time, because these are the heaviest on the graphics card.
        await room(browser, url)
        await crime_scene(browser, url)
        await asyncio.gather(*(layout(browser, url, *size) for size in [(821, 700), (1200, 800)]))
        await browser.close()
    raise SystemExit(f'{len(failures)} failed' if failures else 0)


if __name__ == '__main__':
    asyncio.run(main())
