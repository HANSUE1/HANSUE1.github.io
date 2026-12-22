// Small shapes to build the town from. Nothing here is loaded by the site: render.js turns the town into pictures.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export { T }

const materials = {}
/** A material, made once for each combination. */
export const M = (color, rough = 0.8, metal = 0, more = {}) =>
  materials[[color, rough, metal, JSON.stringify(more)]] ??= new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more })
export const glow = (color, strength = 0.6) => M(color, 0.4, 0, { emissive: color, emissiveIntensity: strength })
const asMaterial = (color) => (color?.isMaterial ? color : M(color))

export function add(parent, geometry, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new T.Mesh(geometry, asMaterial(color))
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

const boxes = {}
/** A box with soft edges. y is its bottom. */
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, r = 0.03, ry = 0, rz = 0, rx = 0) {
  const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01)
  // Edges that would be smaller than a pixel stay sharp: that is most of the triangles.
  const geometry = boxes[[w, h, d, radius]] ??= radius < 0.025 ? new T.BoxGeometry(w, h, d) : mergeVertices(new RoundedBoxGeometry(w, h, d, 2, radius))
  return add(parent, geometry, color, x, y + h / 2, z, rx, ry, rz)
}
export const cyl = (parent, r, h, color, x = 0, y = 0, z = 0, rx = 0, rz = 0, top = r, sides = 24) =>
  add(parent, new T.CylinderGeometry(top, r, h, sides), color, x, y, z, rx, 0, rz)
const sphere = new T.SphereGeometry(1, 28, 20)
export function ball(parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = add(parent, sphere, color, x, y, z)
  mesh.scale.set(r * sx, r * sy, r * sz)
  return mesh
}
export const tube = (parent, points, r, color, steps = 24) =>
  add(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), steps, r, 7), color)
export const pill = (parent, r, length, color, x, y, z, rx = 0, ry = 0, rz = 0) => add(parent, new T.CapsuleGeometry(r, length, 6, 18), color, x, y, z, rx, ry, rz)
export function group(parent, x = 0, y = 0, z = 0, ry = 0, scale = 1) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = ry
  g.scale.setScalar(scale)
  parent.add(g)
  return g
}
/** A flat shape standing up, extruded. Points are [x, y]. */
export function slab(parent, points, depth, color, x = 0, y = 0, z = 0, ry = 0) {
  const shape = new T.Shape(points.map(([px, py]) => new T.Vector2(px, py)))
  return add(parent, mergeVertices(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })), color, x, y, z, 0, ry, 0)
}

/** Words on a board. bg 'none' leaves only the letters. */
export function sign(parent, text, w, h, { bg = '#fff', fg = '#111', font = '800 110px Archivo', x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, stretch = 'condensed', pad = 0.1, rough = 0.6, draw } = {}) {
  const canvas = document.createElement('canvas')
  canvas.height = Math.round(1024 * Math.min(1, h / w))
  canvas.width = Math.round(canvas.height * w / h)
  const g = canvas.getContext('2d')
  g.fillStyle = bg
  if (bg !== 'none') g.fillRect(0, 0, canvas.width, canvas.height)
  if (draw) draw(g, canvas.width, canvas.height)
  else {
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fontStretch = stretch
    const lines = [].concat(text)
    const size = (px) => { g.font = font.replace(/\d+px/, px + 'px') }
    let px = canvas.height * (1 - pad * 2) / lines.length
    size(px)
    const widest = Math.max(...lines.map((line) => g.measureText(line).width))
    if (widest > canvas.width * (1 - pad)) px *= canvas.width * (1 - pad) / widest
    size(px)
    lines.forEach((line, i) => g.fillText(line, canvas.width / 2, canvas.height / 2 + (i - (lines.length - 1) / 2) * px * 1.05 + px * 0.05))
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 16
  const mesh = add(parent, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: rough, transparent: bg === 'none' }), x, y, z, rx, ry, rz)
  if (bg === 'none') mesh.castShadow = false
  return mesh
}

/** Numbers that look random and are the same every time. */
export function dice(seed) {
  let n = seed
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647
  roll()
  return { roll, pick: (list) => list[Math.floor(roll() * list.length)], between: (a, b) => a + (b - a) * roll() }
}
