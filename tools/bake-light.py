"""Works out the 3D room's soft light once, so that no visitor's graphics card has to. models/crime-scene/light.webp is the
lit room seen all the way round; light-baked.webp holds the same light on the six faces of a cube (across), sharp for mirrors at
the top and ever blurrier for rough surfaces below. src/crime-scene/assets.ts reads it. Run it after changing light.webp or
updating three.js:

    python tools/bake-light.py

Needs playwright and Pillow, a real graphics card, and `npm install` (it uses three.js from node_modules).
"""
import asyncio
import base64

from PIL import Image, ImageOps

from local_site import ROOT, open_site

FOLDER = ROOT / 'models/crime-scene'
PAGE = '''<script type="importmap">{ "imports": { "three": "/node_modules/three/build/three.module.js" } }</script>
<script type="module">
import * as THREE from "three"
const renderer = new THREE.WebGLRenderer()
const light = await new THREE.TextureLoader().loadAsync("/models/crime-scene/light.webp")
light.mapping = THREE.EquirectangularReflectionMapping
light.colorSpace = THREE.SRGBColorSpace
const target = new THREE.PMREMGenerator(renderer).fromEquirectangular(light)
const gl = renderer.getContext()
const texture = renderer.properties.get(target.texture).__webglTexture
gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
const levels = target.texture.mipmaps.map(({ width: size }, level) => Array.from({ length: 6 }, (_, face) => {
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, texture, level)
  const linear = new Float32Array(size * size * 4)
  gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, linear)
  const srgb = linear.map((value) => 255 * Math.min(1, Math.max(0, value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)))
  return btoa(Array.from(srgb, (value) => String.fromCharCode(Math.round(value))).join(""))
}))
window.baked = { sizes: target.texture.mipmaps.map(({ width }) => width), levels, error: gl.getError() }
</script>'''


async def main():
    async with open_site() as (browser, url):
        page = await browser.new_page()
        page.on('pageerror', lambda error: print('page error:', error))
        await page.route('**/bake.html', lambda route: route.fulfill(content_type='text/html', body=PAGE))
        await page.goto(url + 'bake.html')
        await page.wait_for_function('window.baked', timeout=15000)
        baked = await page.evaluate('window.baked')
    assert not baked['error'], baked['error']
    side = baked['sizes'][0]
    atlas = Image.new('RGB', (side * 6, side * 2))
    top = 0
    for size, faces in zip(baked['sizes'], baked['levels']):
        for face, pixels in enumerate(faces):
            image = Image.frombytes('RGBA', (size, size), base64.b64decode(pixels)).convert('RGB')
            # three.js mirrors cubes that come from a file: left and right change places, and every face is flipped.
            atlas.paste(ImageOps.mirror(image), ({0: 1, 1: 0}.get(face, face) * size, top))
        top += size
    atlas.save(FOLDER / 'light-baked.webp', quality=95, method=6)
    print(baked['sizes'], (FOLDER / 'light-baked.webp').stat().st_size, 'bytes')


asyncio.run(main())
