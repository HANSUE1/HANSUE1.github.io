// Turns the town into pictures. The view has no perspective, so a picture that slides is the same as a camera that moves:
// that is why the site can show all this without drawing any 3D. Driven by tools/render-town.py.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, group } from './kit.js'
import { jeepney } from './props.js'
import { STOPS, route, town } from './town.js'

const TURN = 35 * Math.PI / 180, TILT = 33 * Math.PI / 180
const toEye = new T.Vector3(Math.sin(TURN) * Math.cos(TILT), Math.sin(TILT), Math.cos(TURN) * Math.cos(TILT))
const right = new T.Vector3(Math.cos(TURN), 0, -Math.sin(TURN)), up = toEye.clone().cross(right)
const flat = (x, y, z, scale) => { const p = new T.Vector3(x, y, z); return [p.dot(right) * scale, -p.dot(up) * scale] }

const canvas = document.createElement('canvas')
const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false })
R.shadowMap.enabled = true
R.shadowMap.type = T.PCFShadowMap
R.toneMapping = T.NeutralToneMapping
R.toneMappingExposure = 1
const env = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture

function light(scene) {
  scene.environment = env
  scene.environmentIntensity = 0.34
  const make = (intensity, color) => {
    const l = new T.DirectionalLight(color, intensity)
    l.castShadow = true
    l.shadow.mapSize.set(4096, 4096)
    l.shadow.camera.near = 1
    l.shadow.camera.far = 170
    l.shadow.bias = -0.0004
    l.shadow.normalBias = 0.03
    scene.add(l, l.target)
    return l
  }
  return { sun: make(2.7, '#ffe9cc'), sky: make(1.35, '#d3e4f5') }
}
const SUN = new T.Vector3(-26, 44, 25)

const vertex = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const quad = (uniforms, fragmentShader, more) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader, depthTest: false, depthWrite: false, ...more })); m.frustumCulled = false; return m }
const still = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const sum = quad({ t: { value: null }, k: { value: 1 } }, 'uniform sampler2D t; uniform float k; varying vec2 u; void main() { vec4 c = texture2D(t, u); gl_FragColor = vec4(min(c.rgb, vec3(12.)), c.a) * k; }', { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor })
const show = quad({ t: { value: null } }, 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(t, u).rgb, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}')

/** The average of n pictures of one rectangle of the map (in pixels at `scale`), each with the sun, the sky and the pixels moved a little. */
function average(scene, lights, [x, y, w, h], scale, n, clear = [0, 0]) {
  const target = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }), total = new T.WebGLRenderTarget(w, h, { type: T.FloatType })
  const middle = right.clone().multiplyScalar((x + w / 2) / scale).addScaledVector(up, -(y + h / 2) / scale)
  const camera = new T.OrthographicCamera(-w / 2 / scale, w / 2 / scale, h / 2 / scale, -h / 2 / scale, 1, 500)
  camera.position.copy(middle).addScaledVector(toEye, 220)
  camera.up.set(0, 1, 0)
  camera.lookAt(middle)
  // what the shadows have to cover: the ground in the picture, and the tall things on it
  const focus = middle.clone().addScaledVector(toEye, (2.5 - middle.y) / toEye.y)
  const reach = Math.hypot(w / 2, h / 2 / Math.sin(TILT)) / scale + 3.5
  for (const l of [lights.sun, lights.sky]) { const c = l.shadow.camera; c.left = c.bottom = -reach; c.right = c.top = reach; c.updateProjectionMatrix(); l.target.position.copy(focus); l.target.updateMatrixWorld() }
  let seed = 7
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  R.autoClear = false
  R.setRenderTarget(total); R.setClearColor(0, 0); R.clear()
  sum.material.uniforms.k.value = 1 / n; sum.material.uniforms.t.value = target.texture
  for (let i = 0; i < n; i++) {
    lights.sun.position.copy(focus).add(SUN).add(new T.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(4.5))
    const a = roll() * 6.283, b = Math.sqrt(roll())
    lights.sky.position.copy(focus).add(new T.Vector3(b * Math.cos(a), Math.sqrt(1 - b * b) + 0.12, b * Math.sin(a)).multiplyScalar(70))
    camera.setViewOffset(w, h, roll() - 0.5, roll() - 0.5, w, h)
    R.setRenderTarget(target); R.setClearColor(clear[0], clear[1]); R.clear(); R.render(scene, camera)
    R.setRenderTarget(total); R.render(sum, still)
  }
  target.dispose()
  return total
}
const toBlob = (c, quality, type = 'image/webp') => new Promise((done) => c.toBlob(done, type, quality))
const toText = async (blob) => { const bytes = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s) }
const size = (w, h) => { if (canvas.width !== w || canvas.height !== h) R.setSize(w, h, false) }
function develop(total, w, h) {
  size(w, h)
  show.material.uniforms.t.value = total.texture
  R.setRenderTarget(null); R.setClearColor(0, 1); R.clear(); R.render(show, still)
  total.dispose()
}
const plain = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })

/** Fifteen thousand small meshes become a few hundred: one for each material in each patch of the map. */
function merge(scene, keep) {
  const alone = new Set(), piles = new Map(), done = []
  for (const thing of keep) thing.traverse((m) => alone.add(m))
  scene.traverse((m) => {
    if (!m.isMesh || alone.has(m) || m.material.map || m.name === 'jeepney') return
    const key = [m.material.uuid, m.castShadow, Math.round(m.matrixWorld.elements[12] / 14), Math.round(m.matrixWorld.elements[14] / 14)].join()
    if (!piles.has(key)) piles.set(key, [])
    piles.get(key).push(m)
  })
  for (const pile of piles.values()) {
    const parts = pile.map((m) => {
      let g = m.geometry.index ? m.geometry.clone() : mergeVertices(m.geometry)
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
      return g.applyMatrix4(m.matrixWorld)
    })
    const one = new T.Mesh(mergeGeometries(parts), pile[0].material)
    one.castShadow = pile[0].castShadow; one.receiveShadow = true
    parts.forEach((g) => g.dispose())
    done.push(one)
    pile.forEach((m) => m.removeFromParent())
  }
  scene.add(...done)
  scene.updateMatrixWorld(true)
}

let built
const world = () => (built ??= (() => {
  const { scene, over, hans } = town()
  merge(scene, [...over, hans])
  return { scene, over, hans, lights: light(scene) }
})())

/** One rectangle of the map, cut into tiles of `side` pixels. Gives base64 WebPs at each size in `sides`, or null for a tile with nothing on it. */
async function tiles(rect, scale, n, side, sides, quality) {
  const { scene, lights, hans } = world()
  hans.visible = false // he leaves when the ride starts, so he is a picture of his own
  develop(average(scene, lights, rect, scale, n, ['#dfe5e7', 1]), rect[2], rect[3])
  hans.visible = true
  const out = [], cuts = sides.map((s) => { const c = plain(s, s), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g, s] })
  for (let y = 0; y < rect[3]; y += side) for (let x = 0; x < rect[2]; x += side) {
    for (const [, g, s] of cuts) g.drawImage(canvas, x, y, side, side, 0, 0, s, s)
    const [, g, s] = cuts.at(-1), seen = g.getImageData(0, 0, s, s).data
    let flat = true
    for (let i = 0; flat && i < seen.length; i += 4) flat = Math.abs(seen[i] - seen[0]) < 3 && Math.abs(seen[i + 1] - seen[1]) < 3 && Math.abs(seen[i + 2] - seen[2]) < 3
    out.push({ colour: [seen[0], seen[1], seen[2]], images: flat ? null : await Promise.all(cuts.map(async ([c]) => toText(await toBlob(c, quality)))) })
  }
  return out
}
async function picture(rect, scale, n, quality = 0.9) {
  const { scene, lights } = world()
  develop(average(scene, lights, rect, scale, n, ['#dfe5e7', 1]), rect[2], rect[3])
  return toText(await toBlob(canvas, quality))
}
/** What hangs over the road, cut out of the map so that it can lie on top of the jeepney. */
async function hanging(scale, n, quality) {
  const { scene, lights, over, hans } = world(), out = []
  const mask = new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide })
  for (const item of [...over, hans]) {
    const b = new T.Box3().setFromObject(item), xs = [], ys = []
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const [px, py] = flat(x, y, z, scale); xs.push(px); ys.push(py) }
    const x = Math.floor(Math.min(...xs)) - 2, y = Math.floor(Math.min(...ys)) - 2, w = Math.ceil(Math.max(...xs)) + 2 - x, h = Math.ceil(Math.max(...ys)) + 2 - y
    develop(average(scene, lights, [x, y, w, h], scale, n, ['#dfe5e7', 1]), w, h)
    const c = plain(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, 0, 0)
    const alone = new T.Scene(), parent = item.parent; alone.attach(item); alone.overrideMaterial = mask; alone.updateMatrixWorld(true)
    const cover = read(average(alone, light(alone), [x, y, w, h], scale, 24), w, h); parent.attach(item)
    const image = g.getImageData(0, 0, w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) image.data[(j * w + i) * 4 + 3] = Math.min(1, cover[((h - 1 - j) * w + i) * 4 + 3]) * 255
    g.putImageData(image, 0, 0)
    out.push({ box: [x, y, w, h], image: await toText(await toBlob(c, quality)) })
  }
  return out
}
function read(total, w, h) { const data = new Float32Array(w * h * 4); R.readRenderTargetPixels(total, 0, 0, w, h, data); total.dispose(); return data }

// The renderer's own tone mapping and colour space, for pixels that are put together here.
const tone = ([r, g, b]) => { // Khronos PBR Neutral
  const start = 0.8 - 0.04, x = Math.min(r, g, b), offset = x < 0.08 ? x - 6.25 * x * x : 0.04
  r -= offset; g -= offset; b -= offset
  const peak = Math.max(r, g, b); if (peak < start) return [r, g, b]
  const d = 1 - start, fresh = 1 - d * d / (peak + d - start), k = 1 - 1 / (0.15 * (peak - fresh) + 1)
  return [r, g, b].map((c) => { c *= fresh / peak; return c + (fresh - c) * k })
}
const srgb = (c) => { c = Math.min(1, Math.max(0, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055 }
const linear = (c) => Math.min(1, Math.max(0, c))

/** The jeepney alone, for each heading, with its shadow on whatever it stands on. */
async function rides(headings, scale, n, frame, driver = true) {
  const [w, h, ox, oy] = frame, out = []
  const make = (body, floor) => {
    const s = new T.Scene(), holder = group(s), ground = new T.Mesh(new T.PlaneGeometry(60, 60), floor)
    jeepney(holder, { driver }); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.visible = body !== 'colour'; s.add(ground)
    if (body === 'shadow') holder.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.colorWrite = m.material.depthWrite = false } })
    return { s, holder, lights: light(s) }
  }
  const colour = make('colour', new T.MeshBasicMaterial()), shadow = make('shadow', new T.MeshStandardMaterial({ color: '#5d646a', roughness: 0.95 }))
  const c = plain(w, h), g = c.getContext('2d')
  let lit
  for (const heading of headings) {
    for (const { s, holder } of [colour, shadow]) { holder.rotation.y = heading * Math.PI / 180; s.updateMatrixWorld(true) }
    const rect = [-ox, -oy, w, h]
    const a = read(average(colour.s, colour.lights, rect, scale, n), w, h), b = read(average(shadow.s, shadow.lights, rect, scale, n, ['#000', 1]), w, h)
    lit ??= [b[0], b[1], b[2]] // a corner without shadow
    const bright = tone(lit).map(srgb)[1], image = g.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const from = ((h - 1 - j) * w + i) * 4, to = (j * w + i) * 4, cover = linear(a[from + 3])
      const rgb = cover > 0.002 ? tone([a[from] / cover, a[from + 1] / cover, a[from + 2] / cover]).map(srgb) : [0, 0, 0]
      const dark = 1 - Math.min(1, tone([b[from], b[from + 1], b[from + 2]]).map(srgb)[1] / bright)
      const alpha = cover + (1 - cover) * (dark < 0.012 ? 0 : dark)
      for (let k = 0; k < 3; k++) image.data[to + k] = alpha ? rgb[k] * cover / alpha * 255 : 0
      image.data[to + 3] = alpha * 255
    }
    g.putImageData(image, 0, 0)
    out.push(await toText(await toBlob(c, 1, 'image/png')))
  }
  return out
}
/** Where everything is on the flat map. */
function plan(scale) {
  const points = route()
  let d = 0
  const way = points.map(([x, z, heading], i) => { if (i) d += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]); const [px, py] = flat(x, 0, z, scale); return [d, px, py, heading] })
  const stops = Object.fromEntries(Object.entries(STOPS).map(([name, { at, look }]) => {
    let best = 0, near = Infinity
    points.forEach(([x, z], i) => { const far = Math.hypot(x - at[0], z - at[1]); if (far < near) { near = far; best = i } })
    return [name, { d: way[best][0], look: [look[0] * scale, -look[1] * scale] }]
  }))
  return { way, stops }
}

await Promise.all(['800 40px Archivo', '900 40px Archivo', 'italic 800 40px Archivo', '600 40px "Geist Mono"'].map((f) => document.fonts.load(f)))
/** Puts the jeepney on the map, for a look. */
function park(x, z, heading) {
  const { scene } = world(), g = scene.getObjectByName('jeepney') ?? group(scene)
  if (!g.children.length) { g.name = 'jeepney'; jeepney(g) }
  g.position.set(x, 0, z); g.rotation.y = heading * Math.PI / 180; g.updateMatrixWorld(true)
}
window.studio = { STOPS, park, tiles, picture, hanging, rides, plan, flat }
