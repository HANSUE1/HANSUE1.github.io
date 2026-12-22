"""Smoke test: opens the site in Chromium and checks what must never break. Takes about 50 seconds.

Run it from the project root before you push:  python tools/smoke.py
Needs playwright, like tools/resume/build.py. Exits with an error if any check fails.
"""
import asyncio

from local_site import open_site

SECTIONS = ['home', 'skills', 'projects', 'investigate', 'tools', 'archive', 'experience', 'thoughts', 'contact']
failures = []


def check(name, passed, detail=''):
    print('ok  ' if passed else 'FAIL', name, '' if passed else detail)
    if not passed:
        failures.append(name)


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
    context = await browser.new_context(viewport={'width': 1440, 'height': 900})
    page = await context.new_page()
    asked, page.crashes = [], []
    page.on('request', lambda request: asked.append(request.url))
    page.on('pageerror', lambda error: page.crashes.append(str(error)))
    await page.goto(url)
    await page.wait_for_timeout(1500)
    title = await page.inner_text('h1')
    check('the first screen names Hans', title.split() == ['Hans', 'Santos'], title)
    broken = await page.evaluate("[...document.querySelectorAll('.town img')].filter(el => !el.naturalWidth).map(el => el.src)")
    count = await page.locator('.town-tiles img').count()
    check('the town is drawn', count > 5 and not broken, [count, broken])
    check('the 3D crime scene waits until somebody goes in', not any('room-worker' in one or '/models/' in one for one in asked))
    await page.keyboard.press('Tab')
    check('the skip link comes first', await page.evaluate("document.activeElement.className") == 'skip-link')
    check('first visit: no script errors', not page.crashes, page.crashes)


# Where the jeepney stands in the window, which of its pictures shows, and whether Hans is still at his desk.
RIDE = """() => {
  const jeep = document.querySelector('.town-jeep').getBoundingClientRect();
  return { x: jeep.x, y: jeep.y, map: getComputedStyle(document.querySelector('.town-map')).transform, frame: document.querySelector('.town-jeep').style.backgroundPosition, away: document.querySelector('.town-hans')?.classList.contains('is-away') ?? true };
}"""


async def ride(browser, url):
    page = await open_page(browser, url)
    await page.wait_for_timeout(1000)
    parked = await page.evaluate(RIDE)
    check('Hans starts at his desk', not parked['away'])
    await jump(page, 'projects')
    await page.wait_for_timeout(1500)
    riding = await page.evaluate(RIDE)
    check('scrolling drives the jeepney', riding['map'] != parked['map'] and riding['away'], riding)
    check('the jeepney stays in the window', 0 < riding['x'] < 1240 and 0 < riding['y'] < 700, riding)
    await page.wait_for_timeout(400)
    check('it stands still at a stop', await page.evaluate(RIDE) == riding)
    await page.evaluate("document.querySelector('[data-stop=scraper]').scrollIntoView({ behavior: 'instant', block: 'center' })")
    await page.wait_for_timeout(1800)
    check('it turns the corner', (await page.evaluate(RIDE))['frame'] != riding['frame'])
    count = await page.locator('.town img').count()
    check('pictures out of view are let go', count < 70, count)
    check('the ride: no script errors', not page.crashes, page.crashes)
    older = await open_page(browser, 'about:blank')
    await older.add_init_script('delete window.ScrollTimeline')
    await older.goto(url)
    await jump(older, 'projects')
    await older.wait_for_timeout(2500)
    check('no ScrollTimeline: the ride goes to the same place', (await older.evaluate(RIDE))['map'] == riding['map'] and not older.crashes, older.crashes)
    calm = await open_page(browser, url, reduced_motion='reduce')
    await jump(calm, 'contact')
    check('reduced motion: it is simply at the next stop', (await calm.evaluate(RIDE))['map'] != parked['map'])


async def behaviour(browser, url):
    page = await open_page(browser, url + '#contact')
    await page.wait_for_timeout(2500)
    top = await page.evaluate("document.querySelector('#contact .panel').getBoundingClientRect().top")
    check('a link to a section lands on its panel', 0 <= top < 200, top)
    await page.click('#contact-form button')
    check('empty contact form is not sent', await page.text_content('#form-feedback') == '')
    await jump(page, 'archive')
    check('the route follows the scroll', await page.text_content('.route [aria-current]') == 'Archive')
    await page.click('.folder:nth-of-type(2) summary')
    open_folders = await page.evaluate("[...document.querySelectorAll('.folder[open] summary')].map(el => el.textContent)")
    check('one folder opens and the others close', open_folders == ['Labs'], open_folders)
    await jump(page, 'thoughts')
    await page.click('.thought-card')
    check('note opens', await page.locator('#article-dialog').is_visible())
    await page.keyboard.press('Escape')
    check('note closes', not await page.locator('#article-dialog').is_visible())
    await page.evaluate("document.querySelector('#build-city').scrollIntoView({ behavior: 'instant', block: 'center' })")
    await page.wait_for_selector('.city-scene button', timeout=8000, state='attached')
    await page.wait_for_timeout(1000)
    lot = "[...document.querySelectorAll('.city-scene button')].map(el => el.ariaLabel)"
    check('the city of repositories is built', len(await page.evaluate(lot)) > 3)
    await page.locator('.city-scene button').first.focus()
    check('a building opens for the keyboard', 'e-Barangay' in await page.inner_text('.city-readout'))
    await page.emulate_media(reduced_motion='reduce')
    await page.wait_for_timeout(300)
    await page.emulate_media(reduced_motion='no-preference')
    await page.wait_for_timeout(500)
    hidden = await page.evaluate("[...document.querySelectorAll('.panel > *, .skill, .project > *, .folder, .thought-card')].filter(el => getComputedStyle(el).opacity !== '1').length")
    check('changing the motion setting keeps content visible', hidden == 0, hidden)
    check('behaviour: no script errors', not page.crashes, page.crashes)


async def crime_scene(browser, url):
    page = await open_page(browser, url)
    await page.click('#enter-scene')
    await page.wait_for_selector('.crime[data-state="ready"]', timeout=25000)
    check('the crime scene starts, on its own thread', len(page.workers) == 1, len(page.workers))
    # Until something is picked up, the words also uncover themselves after 10 seconds.
    await page.wait_for_timeout(1200)
    spot = await page.locator('.crime-spot').nth(3).bounding_box()
    await page.mouse.click(spot['x'] + spot['width'] / 2, spot['y'] + spot['height'] / 2)
    await page.wait_for_timeout(400)
    check('picking up evidence recovers its words', await page.locator('.crime [data-recovered]').count() == 1)
    check('the way back has the focus', await page.evaluate("document.activeElement.className") == 'crime-back')
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(1500)
    check('Escape returns to the evidence', 'evidence 4' in (await page.evaluate("document.activeElement.getAttribute('aria-label') ?? ''")))
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(300)
    check('Escape again leaves the room', not await page.locator('#scene-dialog').is_visible() and await page.evaluate("document.activeElement.id") == 'enter-scene')
    await page.click('#enter-scene')
    await page.wait_for_timeout(500)
    check('it can be entered again', await page.locator('.crime-room canvas').is_visible())
    check('crime scene: no script errors', not page.crashes, page.crashes)
    await page.context.close()
    older = await open_page(browser, 'about:blank')
    await older.add_init_script('delete window.OffscreenCanvas')
    await older.goto(url)
    await older.click('#enter-scene')
    await older.wait_for_selector('.crime[data-state="ready"]', timeout=25000)
    check('no OffscreenCanvas: the scene runs on the page', len(older.workers) == 0 and not older.crashes, older.crashes)


async def layout(browser, url, width, height):
    page = await open_page(browser, url, viewport={'width': width, 'height': height})
    await page.wait_for_timeout(1500)
    for section in SECTIONS:
        await jump(page, section)
    spill = await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    check(f'{width}px: no sideways scroll', spill <= 0, spill)
    check(f'{width}px: the nav shows', await page.locator('.route').is_visible())
    rows = await page.evaluate("new Set([...document.querySelectorAll('.route a')].map(el => el.offsetTop)).size")
    check(f'{width}px: the nav is one row', rows == 1, rows)
    check(f'{width}px: no script errors', not page.crashes, page.crashes)


async def main():
    async with open_site() as (browser, url):
        await asyncio.gather(first_visit(browser, url), behaviour(browser, url), layout(browser, url, 320, 640), layout(browser, url, 821, 700))
        # Apart from the rest, because these are timed or heavy on the graphics card.
        await asyncio.gather(ride(browser, url), layout(browser, url, 1200, 800))
        await crime_scene(browser, url)
    raise SystemExit(f'{len(failures)} failed' if failures else 0)


if __name__ == '__main__':
    asyncio.run(main())
