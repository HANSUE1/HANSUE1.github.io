"""Photographs the 3D room for images/room/: the picture behind each data-shot section wherever the live room does not run,
and the one inside the opening title. Run it after a change to src/crime-scene/ or src/data/room-shots.json:

    npm run build
    python tools/room-stills.py            # or: python tools/room-stills.py check.png  to see every shot's start, middle and end

Needs playwright and Pillow, and a real graphics card.
"""
import asyncio
import io
import json
import sys

from PIL import Image

from local_site import ROOT, open_site

SHOTS = json.loads((ROOT / 'src/data/room-shots.json').read_text())
TITLE = {'eye': [0.72, 1.42, 0.45], 'look': [0.5, 0.92, -1.3], 'light': 4.6}  # bright enough to read as letters
PAGE = '''<body style="margin:0;background:#000"><canvas style="display:block;width:100vw;height:100vh"></canvas>
<script type="module">
const canvas = document.querySelector("canvas").transferControlToOffscreen()
const worker = new Worker("/js/react/room-worker.js", { type: "module" })
worker.onmessage = ({ data: [name, detail] }) => {
  if (name === "failed") throw new Error(detail)
  if (name !== "ready") return
  worker.postMessage(["run", true])
  window.room = { tour: (pose) => worker.postMessage(["tour", pose]) }
}
worker.postMessage({ canvas, files: location.origin + "/models/crime-scene/", width: innerWidth, height: innerHeight, pixelRatio: 1, small: false }, [canvas])
</script>'''


def middle(a, b):
    return {key: [(x + y) / 2 for x, y in zip(a[key], b[key])] for key in ('eye', 'look')}


async def main():
    async with open_site() as (browser, url):
        page = await browser.new_page(viewport={'width': 1600, 'height': 1000})
        page.on('pageerror', lambda error: print('page error:', error))
        await page.route('**/room.html', lambda route: route.fulfill(content_type='text/html', body=PAGE))
        await page.goto(url + 'room.html')
        await page.wait_for_function('window.room', timeout=40000)

        async def photograph(pose):
            await page.evaluate('pose => { room.tour(null); room.tour(pose) }', pose)
            await page.wait_for_timeout(900)
            return Image.open(io.BytesIO(await page.screenshot())).convert('RGB')

        if len(sys.argv) > 1:
            sheet = Image.new('RGB', (1500, 317 * (len(SHOTS) + 1)))
            for row, shot in enumerate(SHOTS.values()):
                for column, pose in enumerate([shot['start'], middle(shot['start'], shot['end']), shot['end']]):
                    sheet.paste((await photograph(pose)).resize((496, 310)), (column * 500, row * 317))
            sheet.paste((await photograph(TITLE)).resize((496, 310)), (0, len(SHOTS) * 317))
            sheet.save(sys.argv[1])
        else:
            folder = ROOT / 'images/room'
            folder.mkdir(exist_ok=True)
            for name, shot in SHOTS.items():
                (await photograph(shot['start' if name == 'hero' else 'end'])).save(folder / f'{name}.webp', quality=80)
            (await photograph(TITLE)).save(folder / 'title.webp', quality=74)


asyncio.run(main())
