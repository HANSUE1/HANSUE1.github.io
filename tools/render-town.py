"""Turns the 3D town in tools/town/ into the pictures the site shows: images/town/ and js/town-map.js.

    python tools/render-town.py                      # everything (a few minutes)
    python tools/render-town.py look.jpg tools        # only a quick look at some of the stops

Needs playwright and Pillow, `npm install`, and a real graphics card.
"""
import asyncio
import base64
import io
import json
import sys

from PIL import Image

from local_site import ROOT, open_site

SCALE = 66  # pixels for one unit of the town, on a window of about 1440
TILE = 512  # pixels of the map in one tile
SHARP = 1.75  # the larger set, for dense or very wide screens
SAMPLES = 80
# How far from the jeepney a window can see: left and right, up, down. js/ride.js zooms so that no window sees more.
VIEWS = [(1080, 560, 400), (300, 960, 760)]  # wide screens; phones
JEEP = {'box': [430, 330, 205, 235], 'columns': 5, 'step': 5}  # one frame: width, height, and where the jeepney stands in it
OUT = ROOT / 'images/town'
PAGE = '''<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&family=Geist+Mono:wght@600&display=block" rel="stylesheet">
<script type="module" src="/tools/town/render.js"></script>'''


async def studio(browser, url):
    page = await browser.new_page()
    page.on('pageerror', lambda error: print('page error:', error))
    page.on('console', lambda message: print(message.text[:400]) if message.type == 'error' else None)
    await page.route('**/town.html', lambda route: route.fulfill(content_type='text/html', body=PAGE))
    await page.goto(url + 'town.html')
    await page.wait_for_function('window.studio', timeout=60000)
    page.set_default_timeout(0)
    return page


def picture(data):
    return Image.open(io.BytesIO(base64.b64decode(data)))


async def look(page, name, stops):
    """The stops as the page frames them, two in a row."""
    sheet = Image.new('RGB', (1920, 600 * ((len(stops) + 1) // 2)))
    for i, stop in enumerate(stops):
        left, top = await page.evaluate('''([name, s]) => {
          const { at: [x, z], look } = studio.STOPS[name], north = (x > 41 && x < 42) || (x > 89 && x < 90)
          studio.park(x, z, north ? 90 : 0)
          const [px, py] = studio.flat(x, 0, z, s)
          return [px + look[0] * s, py - look[1] * s]
        }''', [stop, SCALE])
        shot = picture(await page.evaluate('([r, s]) => studio.picture(r, s, 14)', [[round(left - 960), round(top - 520), 1440, 900], SCALE]))
        sheet.paste(shot.convert('RGB').resize((960, 600)), (i % 2 * 960, i // 2 * 600))
    sheet.save(name, quality=85)


def save(folder, name, data):
    (OUT / folder).mkdir(parents=True, exist_ok=True)
    (OUT / folder / name).write_bytes(base64.b64decode(data))


def needed(plan):
    """The tiles that any window can see anywhere along the way."""
    seen = set()
    slides, lifts = ([stop['look'][k] for stop in plan['stops'].values()] for k in (0, 1))
    for _, x, y, _ in plan['way']:
        for side, up, down in VIEWS:
            seen |= {(i, j) for i in range(int((x - side) // TILE), int((x + side + max(slides)) // TILE) + 1)
                     for j in range(int((y - up + min(lifts)) // TILE), int((y + down + max(lifts)) // TILE) + 1)}
    return seen


async def draw_map(page, wanted, part, parts, found):
    """Two by two, because every rectangle has to be lit again. `part` shares the work between pages."""
    blocks = sorted({(i // 2, j // 2) for i, j in wanted})[part::parts]
    side = round(TILE * SHARP)
    for i, j in blocks:
        rect = [i * 2 * side, j * 2 * side, side * 2, side * 2]
        cut = await page.evaluate('([r, s, n, side, sides]) => studio.tiles(r, s, n, side, sides, 0.8)', [rect, SCALE * SHARP, SAMPLES, side, [side, TILE]])
        for k, tile in enumerate(cut):
            at = (i * 2 + k % 2, j * 2 + k // 2)
            if at in wanted:
                found[at] = tile


async def draw_rest(page, plan, box):
    """The jeepney, what lies on top of it, the small map behind the tiles, and the whole town in one picture."""
    width, height, x, y = JEEP['box']
    headings = list(range(0, 91, JEEP['step']))
    frame = [round(value * SHARP) for value in JEEP['box']]
    ride = 'async ([h, s, n, f, driver]) => studio.rides(h, s, n, f, driver)'
    frames = [picture(p) for p in await page.evaluate(ride, [headings, SCALE * SHARP, SAMPLES, frame, True])]
    frames.append(picture((await page.evaluate(ride, [[0], SCALE * SHARP, SAMPLES, frame, False]))[0]))  # parked: nobody at the wheel
    rows = -(-len(frames) // JEEP['columns'])
    for folder, (w, h) in {'2x': frame[:2], '1x': (width, height)}.items():
        sheet = Image.new('RGBA', (w * JEEP['columns'], h * rows))
        for i, one in enumerate(frames):
            sheet.paste(one.resize((w, h), Image.LANCZOS), (i % JEEP['columns'] * w, i // JEEP['columns'] * h))
        (OUT / folder).mkdir(parents=True, exist_ok=True)
        sheet.save(OUT / folder / 'jeepney.webp', quality=82, method=6)
    hung = await page.evaluate('([s, n]) => studio.hanging(s, n, 0.82)', [SCALE * SHARP, SAMPLES])
    boxes = []
    for i, item in enumerate(hung):
        save('2x', f'over-{i}.webp', item['image'])
        image, at = picture(item['image']), [value / SHARP for value in item['box']]
        image.resize((round(at[2]), round(at[3])), Image.LANCZOS).save(OUT / '1x' / f'over-{i}.webp', quality=82)
        boxes.append([round(value, 1) for value in at])
    small = 1 / 6
    picture(await page.evaluate('([r, s]) => studio.picture(r, s, 60)', [[round(v * small) for v in box], SCALE * small])).save(OUT / 'far.webp', quality=60, method=6)
    left, top = await page.evaluate('s => studio.flat(62, 0, -38, s)', 12.2)
    await page.evaluate('studio.park(65.6, -32.7, 0)')
    picture(await page.evaluate('([r, s]) => studio.picture(r, s, 90)', [[round(left - 1000), round(top - 540), 2000, 1000], 12.2])).save(OUT / 'town.webp', quality=80, method=6)
    return boxes


async def main():
    async with open_site() as (browser, url):
        if len(sys.argv) > 2:
            return await look(await studio(browser, url), sys.argv[1], sys.argv[2:])
        pages = await asyncio.gather(*(studio(browser, url) for _ in range(2)))
        plan = await pages[0].evaluate('s => studio.plan(s)', SCALE)
        wanted, found = needed(plan), {}
        across, down = [i for i, _ in wanted], [j for _, j in wanted]
        box = [min(across) * TILE, min(down) * TILE, (max(across) - min(across) + 1) * TILE, (max(down) - min(down) + 1) * TILE]
        boxes, *_ = await asyncio.gather(draw_rest(pages[0], plan, box), draw_map(pages[1], wanted, 0, 1, found))
    blank = next(tile['colour'] for tile in found.values() if not tile['images'])
    for old in [*OUT.glob('?x/*_*.webp')]:
        old.unlink()
    names = []
    for (i, j), tile in sorted(found.items()):
        if not tile['images']:
            continue
        name = f'{i - min(across)}_{j - min(down)}'  # counted from the corner of the box
        names.append(name)
        for folder, data in zip(('2x', '1x'), tile['images']):
            save(folder, f'{name}.webp', data)
    town = {
        'tile': TILE, 'sharp': SHARP, 'ground': '#%02x%02x%02x' % tuple(blank), 'box': box, 'tiles': ' '.join(names),
        'way': [[round(d, 2), round(x, 1), round(y, 1), round(h, 1)] for d, x, y, h in plan['way']],
        'stops': {name: [round(stop['d'], 2), *(round(v) for v in stop['look'])] for name, stop in plan['stops'].items()},
        'jeep': JEEP, 'over': boxes[:-1], 'hans': boxes[-1],
    }
    (ROOT / 'js/town-map.js').write_text('// Made by tools/render-town.py: where the pictures in images/town/ belong, and the way the jeepney drives.\nwindow.TOWN = ' + json.dumps(town, separators=(',', ':')) + '\n', encoding='utf8', newline='\n')
    print(len(names), 'tiles;', *(f"{folder}: {sum(f.stat().st_size for f in (OUT / folder).iterdir()) // 1024} KB;" for folder in ('1x', '2x')), 'ground', town['ground'])


asyncio.run(main())
