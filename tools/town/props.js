// What fills the streets: the jeepney, people, trees, poles, houses.
import { T, M, add, ball, box, cyl, dice, glow, group, pill, sign, slab, tube } from './kit.js'

export const C = {
  wall: '#eceeed', pale: '#cfd9df', cool: '#dbe2e6', cream: '#ece5d8', grey: '#c3cbcf', concrete: '#b3babc', dark: '#2a3036', ink: '#1c2126',
  red: '#c8281e', roof: '#a5493c', tin: '#8fa0a8', navy: '#25364a', wood: '#8d6b4c', sand: '#c49a6c', yellow: '#f5c914', paper: '#f6f5f0',
}
export const steel = M('#dde1e4', 0.32, 0.7, { envMapIntensity: 2.2 })
export const chrome = M('#f0f3f5', 0.16, 1, { envMapIntensity: 2.6 })
export const red = M(C.red, 0.35, 0.1)
export const dark = M('#23272b', 0.6)
const rubber = M('#1b1c1e', 0.85)
export const glass = M('#4b5d69', 0.2, 0.3)
export const leaf = M('#5f8156', 0.95)
export const leaf2 = M('#7d9c69', 0.95)
const wood = M(C.wood, 0.8)
const skin = M('#d9a27c', 0.6)
const hair = M('#1d1b1c', 0.75)

export function jeepney(parent, { driver = true } = {}) { // the front faces +x
  const p = parent, L = 4.6, W = 1.7, side = Math.PI / 2
  box(p, L - 0.2, 0.16, W - 0.3, dark, 0, 0.42, 0, 0.04)
  box(p, L - 1.1, 0.06, W - 0.1, M('#6c757b', 0.6, 0.3), -0.45, 0.58, 0, 0.02)
  for (const z of [-1, 1]) {
    box(p, L - 1.1, 0.62, 0.07, steel, -0.45, 0.6, z * W / 2)
    box(p, L - 1.1, 0.1, 0.09, red, -0.45, 0.6, z * W / 2, 0.02)
    box(p, L - 1.1, 0.05, 0.09, red, -0.45, 1.16, z * W / 2, 0.02)
    for (let i = 0; i < 6; i++) box(p, 0.07, 0.66, 0.07, steel, -2.12 + i * 0.66, 1.2, z * W / 2, 0.02)
    box(p, L - 1.05, 0.13, 0.08, red, -0.45, 1.84, z * W / 2, 0.02)
    for (const x of [-1.35, 1.55]) {
      const w = group(p, x, 0.44, z * (W / 2 - 0.04))
      cyl(w, 0.44, 0.28, rubber, 0, 0, 0, side)
      cyl(w, 0.24, 0.3, chrome, 0, 0, 0, side)
      cyl(w, 0.09, 0.34, red, 0, 0, 0, side)
      add(p, new T.TorusGeometry(0.53, 0.07, 10, 28, Math.PI), x > 0 ? red : steel, x, 0.44, z * (W / 2 + 0.02)).scale.z = 2.4
    }
    box(p, 2.5, 0.05, 0.42, M('#a8322a', 0.6), -1, 1.02, z * 0.55, 0.02)
    cyl(p, 0.045, 0.02, chrome, 1.2, 1.5, z * (W / 2 + 0.12), side)
    box(p, 0.05, 0.24, 0.16, chrome, 1.32, 1.38, z * (W / 2 + 0.17))
    cyl(p, 0.02, 3.1, chrome, -0.75, 1.72, z * 0.45, 0, side)
  }
  const side1 = { bg: 'none', fg: C.red, font: 'italic 800 100px Archivo', stretch: 'normal', y: 0.92, pad: 0.04 }
  sign(p, 'Software developer', 2.05, 0.34, { ...side1, x: 0.12, z: W / 2 + 0.042 })
  sign(p, 'Software developer', 2.05, 0.34, { ...side1, x: -0.35, z: -W / 2 - 0.042, ry: Math.PI })
  // Roof, with what the passengers brought
  box(p, L - 0.7, 0.12, W + 0.16, steel, -0.42, 1.94, 0, 0.06)
  box(p, L - 1, 0.05, W - 0.1, red, -0.5, 2.05, 0, 0.02)
  for (const z of [-0.6, 0.6]) cyl(p, 0.025, 2.7, chrome, -0.8, 2.2, z, 0, side)
  for (let i = 0; i < 5; i++) cyl(p, 0.02, 1.2, chrome, -2 + i * 0.6, 2.2, 0, side)
  box(p, 0.7, 0.3, 0.5, M('#8a6f55'), -1.5, 2.21, -0.2, 0.05)
  box(p, 0.5, 0.22, 0.42, M('#5d7486'), -0.75, 2.21, 0.12, 0.05)
  cyl(p, 0.16, 0.5, M('#dcdfe0'), -0.2, 2.38, -0.2, side)
  // The back: open, with a step, rails and the plate
  for (const z of [-1, 1]) {
    box(p, 0.08, 1.3, 0.42, steel, -2.24, 0.6, z * 0.64)
    cyl(p, 0.025, 1.1, chrome, -2.31, 1.25, z * 0.42)
    cyl(p, 0.06, 0.03, glow('#d8382c', 0.7), -2.3, 0.86, z * 0.72, 0, side)
  }
  box(p, 0.4, 0.06, 1, chrome, -2.42, 0.36, 0, 0.02)
  sign(p, 'HANSUE1', 0.6, 0.17, { bg: C.paper, fg: C.navy, x: -2.42, y: 0.52, ry: -side })
  sign(p, 'HANS SANTOS', 1.5, 0.2, { bg: C.red, fg: C.paper, x: -2.3, y: 1.86, ry: -side })
  // The front
  box(p, 0.09, 0.08, W, steel, 1.32, 1.2, 0, 0.02)
  box(p, 0.08, 0.62, 0.07, steel, 1.3, 1.24, 0, 0.02, 0, -0.1)
  box(p, 0.05, 0.6, W - 0.12, M('#8fa7b5', 0.08, 0.2, { transparent: true, opacity: 0.38 }), 1.28, 1.24, 0, 0.02, 0, -0.1).castShadow = false
  box(p, 1.1, 0.56, 1.12, steel, 1.82, 0.62, 0, 0.12)
  box(p, 1, 0.06, 0.5, red, 1.82, 1.16)
  box(p, 0.08, 0.5, 0.92, chrome, 2.38, 0.66, 0, 0.05)
  for (let i = 0; i < 8; i++) box(p, 0.05, 0.38, 0.035, dark, 2.42, 0.72, -0.36 + i * 0.103, 0.01)
  for (const z of [-0.62, 0.62]) {
    cyl(p, 0.17, 0.2, chrome, 2.3, 0.98, z, 0, side)
    cyl(p, 0.135, 0.03, M('#fff6dc', 0.2, 0, { emissive: '#fff0c0', emissiveIntensity: 0.8 }), 2.41, 0.98, z, 0, side)
  }
  box(p, 0.14, 0.15, W + 0.05, chrome, 2.5, 0.42, 0, 0.05)
  for (const z of [-0.4, 0.4]) box(p, 0.3, 0.08, 0.08, dark, 2.35, 0.45, z, 0.02)
  cyl(p, 0.02, 0.22, chrome, 2.2, 1.3, 0)
  ball(p, 0.06, chrome, 2.2, 1.43, 0)
  const board = group(p, 1.42, 1.93, 0)
  box(board, 0.16, 0.44, W + 0.1, red, 0, 0, 0, 0.05)
  sign(board, 'HANS SANTOS', W - 0.06, 0.34, { bg: C.paper, fg: C.red, x: 0.09, y: 0.22, ry: side, font: '900 100px Archivo' })
  // Riders
  const sit = (x, z, shirt, ry, me) => {
    const g = group(p, x, 1.02, z, ry)
    pill(g, 0.17, 0.24, shirt, 0, 0.3, 0)
    ball(g, 0.16, skin, 0, 0.68, 0)
    ball(g, me ? 0.19 : 0.17, hair, 0, 0.73, me ? 0.03 : 0.05, 1, 0.9, 1)
    if (me) { for (const s of [-1, 1]) pill(g, 0.055, 0.34, skin, s * 0.2, 0.36, -0.2, 1.2); add(g, new T.TorusGeometry(0.16, 0.018, 8, 22), dark, 0, 0.32, -0.42, 0.5) }
  }
  if (driver) sit(0.92, 0.38, M('#f3f4f3', 0.9), -side, true)
  sit(-1.7, -0.6, M('#5d7486'), Math.PI)
  sit(-0.9, -0.6, M('#d3b36b'), Math.PI)
  sit(-0.3, 0.6, M('#7d9c69'), 0)
}

/** Somebody on the pavement. */
export function person(parent, x, z, { ry = 0, shirt = C.wall, legs = '#3f5670', bag, umbrella, seated, y = 0.1 } = {}) {
  const g = group(parent, x, y + (seated ? -0.42 : 0), z, ry)
  for (const s of [-1, 1]) {
    if (seated) { pill(g, 0.075, 0.3, legs, s * 0.09, 0.84, 0.18, Math.PI / 2); pill(g, 0.065, 0.3, legs, s * 0.09, 0.62, 0.36) }
    else pill(g, 0.075, 0.5, legs, s * 0.09, 0.32, s * 0.06, s * 0.16)
    pill(g, 0.055, 0.36, shirt, s * 0.23, 1, s * -0.05, s * -0.25, 0, s * 0.12)
  }
  pill(g, 0.17, 0.32, shirt, 0, 0.98, 0)
  ball(g, 0.15, skin, 0, 1.42, 0)
  ball(g, 0.162, hair, 0, 1.47, -0.03, 1, 0.9, 1)
  if (bag) box(g, 0.26, 0.36, 0.14, bag, 0, 0.82, -0.22, 0.05)
  if (umbrella) { cyl(g, 0.015, 0.9, dark, 0.2, 1.6, 0.1); add(g, new T.ConeGeometry(0.62, 0.3, 10, 1, true), M(umbrella, 0.8, 0, { side: T.DoubleSide }), 0.2, 2.1, 0.1) }
  return g
}

export function tree(parent, x, z, s = 1, y = 0) {
  const g = group(parent, x, y, z, x * 3.1 + z, s)
  cyl(g, 0.1, 1.3, wood, 0, 0.65, 0, 0, 0.04, 0.06, 10)
  ball(g, 0.66, leaf, 0, 1.75, 0, 1, 0.85, 1)
  ball(g, 0.46, leaf2, 0.42, 1.55, 0.2)
  ball(g, 0.44, leaf, -0.44, 1.6, 0.12)
  ball(g, 0.42, leaf2, 0.05, 2.17, -0.1)
  ball(g, 0.36, leaf, 0.05, 1.5, 0.48)
  return g
}
export function planted(parent, x, z, s = 1) { // a street tree in its bed
  box(parent, 0.9, 0.16, 0.9, C.concrete, x, 0.08, z)
  box(parent, 0.74, 0.18, 0.74, leaf, x, 0.08, z, 0.05)
  return tree(parent, x, z, s, 0.12)
}
const frond = (() => {
  const shape = new T.PlaneGeometry(1.5, 0.42, 10, 2)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = at.getX(i) / 1.5 + 0.5, side = at.getY(i) / 0.21
    at.setXYZ(i, t * 1.4, Math.sin(t * 2.5) * 0.42 - t * t * 0.75 - Math.abs(side) * 0.1, side * 0.2 * Math.sin(Math.min(1, t * 1.12 + 0.12) * Math.PI) ** 0.7)
  }
  shape.computeVertexNormals()
  return shape
})()
export function palm(parent, x, z, s = 1, y = 0) {
  const g = group(parent, x, y, z, x * 1.7 + z, s)
  tube(g, [[0, 0, 0], [0.05, 1.2, 0], [0.2, 2.5, 0]], 0.075, wood)
  const green = (c) => M(c, 0.9, 0, { side: T.DoubleSide })
  for (let i = 0; i < 13; i++) {
    const f = add(g, frond, green(i % 2 ? '#5f8156' : '#7d9c69'), 0.2, 2.48 + (i % 3) * 0.05, 0, 0, i / 13 * 6.283, (i % 3 - 1) * 0.28)
    f.scale.setScalar(0.92 + (i % 4) * 0.07)
  }
  for (let i = 0; i < 4; i++) ball(g, 0.09, M('#8a7a4a'), 0.2 + Math.cos(i * 1.6) * 0.12, 2.36, Math.sin(i * 1.6) * 0.12)
  return g
}
export const shrub = (parent, x, z, s = 1, y = 0.08) => { for (const [a, b, r] of [[0, 0, 0.3], [0.28, 0.08, 0.22], [-0.24, 0.1, 0.24]]) ball(parent, r * s, a ? leaf2 : leaf, x + a * s, y + r * s * 0.7, z + b * s, 1, 0.85, 1) }
export function pot(parent, x, y, z, s = 1, color = '#b06a4c') {
  cyl(parent, 0.1 * s, 0.2 * s, color, x, y + 0.1 * s, z, 0, 0, 0.13 * s, 14)
  ball(parent, 0.18 * s, leaf2, x, y + 0.32 * s, z)
}

/** Manila's poles and what hangs between them, along x. */
export function wires(parent, xs, z, { transformers = [] } = {}) {
  for (const x of xs) {
    cyl(parent, 0.11, 7, '#7d7468', x, 3.5, z, 0, 0, 0.08, 12)
    box(parent, 0.1, 0.1, 1.8, '#6d655a', x, 6.3, z, 0.01)
    box(parent, 0.1, 0.1, 1.3, '#6d655a', x, 5.7, z, 0.01)
    if (transformers.includes(x)) { cyl(parent, 0.24, 0.7, M('#9aa3a8', 0.4, 0.4), x, 5, z + 0.32); box(parent, 0.5, 0.7, 0.26, '#8b9499', x, 3.4, z + 0.2) }
    for (let i = 0; i < 3; i++) add(parent, new T.TorusGeometry(0.2 + i * 0.05, 0.02, 6, 20), dark, x + 0.1, 5.3 - i * 0.08, z + 0.14, 0, 0.3, 0)
  }
  for (let k = 0; k < xs.length - 1; k++) for (let j = 0; j < 8; j++) {
    const at = z - 0.7 + (j % 4) * 0.46, y = (j < 4 ? 6.42 : 5.82) - (j === 6 ? 0.25 : 0)
    tube(parent, [[xs[k], y, at], [(xs[k] + xs[k + 1]) / 2, y - 0.35 - j * 0.07, at], [xs[k + 1], y, at]], 0.016 + (j % 3) * 0.006, dark)
  }
}
/** Fiesta flags across the road, from z = a to z = b. */
export function banderitas(parent, x, a, b, y = 4.7) {
  for (const z of [a, b]) cyl(parent, 0.05, y + 0.1, '#a9b1b5', x, y / 2, z, 0, 0, 0.04, 10)
  const points = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [x, y - Math.sin(t * Math.PI) * 0.6, a + (b - a) * t] })
  tube(parent, points, 0.012, dark, 40)
  const flag = new T.Shape([new T.Vector2(-0.12, 0), new T.Vector2(0.12, 0), new T.Vector2(0, -0.3)])
  points.slice(1, -1).forEach(([, py, z], i) => add(parent, new T.ShapeGeometry(flag), M([C.red, C.paper, '#7f9cb3', C.paper][i % 4], 0.9, 0, { side: T.DoubleSide }), x, py, z, 0, Math.PI / 2, 0))
}

export function car(parent, x, z, ry, color) {
  const g = group(parent, x, 0, z, ry)
  box(g, 3, 0.55, 1.4, M(color, 0.35, 0.2), 0, 0.28, 0, 0.16)
  box(g, 1.6, 0.5, 1.24, M('#33424d', 0.15, 0.4), -0.15, 0.78, 0, 0.16)
  box(g, 1.3, 0.06, 1.1, M(color, 0.35, 0.2), -0.15, 1.26, 0)
  for (const wx of [-0.95, 0.95]) for (const wz of [-0.62, 0.62]) { cyl(g, 0.28, 0.2, rubber, wx, 0.28, wz, Math.PI / 2); cyl(g, 0.14, 0.22, steel, wx, 0.28, wz, Math.PI / 2) }
  for (const s of [-0.5, 0.5]) box(g, 0.04, 0.12, 0.22, glow('#fff0c0', 0.5), 1.49, 0.52, s, 0.02)
  return g
}
/** A motorcycle with its covered sidecar. */
export function tricycle(parent, x, z, ry, color = C.red) {
  const g = group(parent, x, 0, z, ry), side = Math.PI / 2
  for (const [wx, wz] of [[0.75, -0.55], [-0.6, -0.55], [-0.2, 0.75]]) { cyl(g, 0.27, 0.1, rubber, wx, 0.27, wz, side); cyl(g, 0.15, 0.12, steel, wx, 0.27, wz, side) }
  box(g, 1.1, 0.24, 0.26, M(color, 0.35), 0.05, 0.42, -0.55, 0.1)
  box(g, 0.7, 0.12, 0.28, dark, -0.3, 0.66, -0.55, 0.05)
  tube(g, [[0.75, 0.27, -0.55], [0.6, 0.8, -0.55], [0.5, 0.92, -0.85]], 0.03, chrome)
  box(g, 1.4, 0.5, 0.85, M(color, 0.35), 0, 0.3, 0.25, 0.08)
  box(g, 1.5, 0.06, 1, M(C.wall, 0.4), 0, 1.36, 0.22)
  for (const [px, pz] of [[-0.65, -0.12], [0.65, -0.12], [-0.65, 0.62], [0.65, 0.62]]) cyl(g, 0.025, 0.65, chrome, px, 1.06, pz)
  box(g, 0.05, 0.5, 0.8, M('#8fa7b5', 0.1, 0.2), 0.68, 0.84, 0.25)
  return g
}

/** Rows of windows on the wall that faces +z. */
export function windows(g, cols, rows, w, h, width, height, z, y0, { pane = glass, frame = '#f4f5f4', lit = 0 } = {}) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = (i - (cols - 1) / 2) * width / cols, y = y0 + j * height / rows
    box(g, w + 0.1, h + 0.1, 0.06, frame, x, y - 0.05, z, 0.02)
    box(g, w, h, 0.08, lit && (i * 7 + j * 3) % lit === 0 ? glow('#f1d9a0', 0.35) : pane, x, y, z + 0.01, 0.01)
    box(g, w + 0.2, 0.05, 0.16, frame, x, y - 0.1, z + 0.04, 0.01)
  }
}
export const aircon = (g, x, y, z, ry = 0) => { const a = group(g, x, y, z, ry); box(a, 0.55, 0.4, 0.3, '#e4e8e9', 0, 0, 0.12); for (let i = 0; i < 4; i++) box(a, 0.42, 0.03, 0.02, '#a5b0b6', 0, 0.08 + i * 0.07, 0.28, 0.005) }
export const tank = (g, x, y, z) => { for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) box(g, 0.06, 0.4, 0.06, '#7d868b', x + a, y, z + b, 0.01); cyl(g, 0.42, 0.95, steel, x, y + 0.88, z); cyl(g, 0.42, 0.2, steel, x, y + 1.45, z, 0, 0, 0.08) }
const laundry = (g, x, y, z, w, roll) => { tube(g, [[x - w / 2, y, z], [x, y - 0.08, z], [x + w / 2, y, z]], 0.012, dark); for (let i = 0; i < w / 0.4 - 1; i++) box(g, 0.27, 0.32 + roll() * 0.16, 0.02, roll() < 0.5 ? C.paper : ['#7f9cb3', C.red, '#d3b36b', '#8fa0a8'][Math.floor(roll() * 4)], x - w / 2 + 0.3 + i * 0.4, y - 0.5, z, 0.01) }

/** A home or shop with a flat roof. The front faces +z, at z = 0. */
export function shophouse(parent, x, z, ry, seed, { w, floors, d = 4.2, shop = true } = {}) {
  const { roll, pick, between } = dice(seed)
  const g = group(parent, x, 0.08, z, ry)
  w ??= between(3.4, 4.8)
  floors ??= roll() < 0.4 ? 3 : 2
  const color = pick([C.wall, C.pale, C.cream, C.cool, C.grey]), H = floors * 1.95
  box(g, w, H, d, color, 0, 0, -d / 2, 0.05)
  for (let f = 1; f <= floors; f++) box(g, w + 0.16, 0.12, d + 0.16, '#f4f5f4', 0, f * 1.95 - 0.06, -d / 2, 0.02)
  if (shop) {
    box(g, w * 0.84, 1.36, 0.08, roll() < 0.5 ? '#3b464e' : M('#a9b4ba', 0.5, 0.4), 0, 0.02, 0.01, 0.02)
    if (roll() < 0.6) for (let i = 0; i < 9; i++) box(g, w * 0.82, 0.02, 0.02, '#8d989e', 0, 0.12 + i * 0.14, 0.06, 0.005)
    const stripes = Math.round(w / 0.42), tone = pick([C.red, C.tin, C.navy, '#7d9c69'])
    for (let i = 0; i < stripes; i++) box(g, w / stripes, 0.05, 1, i % 2 ? '#f4f5f4' : tone, (i - (stripes - 1) / 2) * w / stripes, 1.42, 0.46, 0.01, 0, 0, 0.3)
  } else { box(g, 0.85, 1.5, 0.08, C.wood, -w * 0.22, 0, 0.02, 0.02); windows(g, 1, 1, 0.9, 0.8, 1, 1, 0.01, 0.6); g.children.at(-1).position.x = 0 }
  const cols = Math.max(2, Math.round(w / 1.6))
  for (let f = 1; f < floors; f++) {
    windows(g, cols, 1, 0.82, 0.86, w * 0.94, 1, 0.01, f * 1.95 + 0.6, { lit: 5 })
    if (roll() < 0.55) aircon(g, (roll() - 0.5) * w * 0.6, f * 1.95 + 0.08, 0)
    if (roll() < 0.45) { box(g, w * 0.9, 0.08, 0.75, '#d5dbde', 0, f * 1.95, 0.36, 0.02); for (let i = 0; i <= 8; i++) box(g, 0.03, 0.6, 0.03, dark, (i / 8 - 0.5) * w * 0.88, f * 1.95 + 0.08, 0.7, 0.005); box(g, w * 0.9, 0.04, 0.05, dark, 0, f * 1.95 + 0.66, 0.7, 0.01); pot(g, w * 0.3, f * 1.95 + 0.08, 0.5); if (roll() < 0.6) laundry(g, -w * 0.1, f * 1.95 + 1.4, 0.62, w * 0.6, roll) }
    // the side that faces +x
    const flank = group(g, w / 2, 0, -d / 2, Math.PI / 2)
    windows(flank, 2, 1, 0.7, 0.8, d * 0.9, 1, 0.01, f * 1.95 + 0.6, { lit: 4 })
  }
  // the roof
  for (const [a, b, c, e] of [[w, 0.1, 0, 0], [w, 0.1, 0, -d], [0.1, d, -w / 2, -d / 2], [0.1, d, w / 2, -d / 2]]) box(g, a, 0.32, b, '#f4f5f4', c, H, e, 0.02)
  if (roll() < 0.6) tank(g, (roll() - 0.5) * w * 0.4, H, -d * 0.7)
  if (roll() < 0.6) laundry(g, 0, H + 1.3, -d * 0.3, w * 0.7, roll)
  for (let i = 0; i < 3; i++) if (roll() < 0.6) pot(g, (roll() - 0.5) * w * 0.8, H, -0.4 - roll() * 1.2, 1.2)
  return g
}
/** A house with a tin roof. */
export function bahay(parent, x, z, ry, seed) {
  const { roll, pick, between } = dice(seed)
  const g = group(parent, x, 0.08, z, ry), w = between(3.6, 4.6), d = 3.8, h = roll() < 0.4 ? 3.6 : 2.1
  box(g, w, h, d, pick([C.wall, C.cream, C.pale, C.cool]), 0, 0, -d / 2, 0.04)
  const roof = pick([C.roof, C.tin, '#7c8f86', C.roof]), rise = 1.15, half = d / 2 + 0.35
  slab(g, [[-half, 0], [half, 0], [0, rise]], w - 0.02, pick([C.wall, C.cream]), -w / 2 + 0.01, h, -d / 2, Math.PI / 2).scale.set(0.84, 0.84, 1)
  for (const s of [-1, 1]) {
    const pitch = Math.atan2(rise, half), length = Math.hypot(rise, half) + 0.12
    const sheet = group(g, 0, h + rise / 2 + 0.06, -d / 2 + s * half / 2)
    sheet.rotation.x = s * pitch
    box(sheet, w + 0.6, 0.07, length, roof, 0, -0.03, 0, 0.02)
    for (let i = 0; i < 16; i++) box(sheet, 0.05, 0.04, length, roof, (i / 15 - 0.5) * (w + 0.5), 0.03, 0, 0.015)
  }
  box(g, 0.8, 1.5, 0.08, C.wood, -w * 0.25, 0, 0.02, 0.02)
  const win = group(g, w * 0.2, 0, 0)
  windows(win, 1, 1, 1, 0.8, 1, 1, 0.01, 0.7)
  if (h > 3) windows(g, 2, 1, 0.8, 0.8, w * 0.9, 1, 0.01, 2.4)
  windows(group(g, w / 2, 0, -d / 2, Math.PI / 2), 2, h > 3 ? 2 : 1, 0.7, 0.75, d * 0.9, 3.6, 0.01, 0.7)
  for (let i = 0; i < 3; i++) pot(g, w * (0.1 + i * 0.14), 0, 0.3, 1.1)
  if (roll() < 0.5) aircon(g, w * 0.2, 1.62, 0)
  return g
}
/** A taller block for the back rows. */
export function block(parent, x, z, w, h, d, color = C.cool) {
  const g = group(parent, x, 0, z)
  box(g, w, h, d, color, 0, 0, -d / 2, 0.05)
  for (let y = 1.2; y < h - 0.6; y += 1.25) { box(g, w - 0.5, 0.55, 0.08, glass, 0, y, 0.01, 0.01); box(g, 0.08, 0.55, d - 0.5, glass, w / 2 + 0.01, y, -d / 2, 0.01) }
  for (const [a, b, c, e] of [[w, 0.12, 0, 0], [w, 0.12, 0, -d], [0.12, d, -w / 2, -d / 2], [0.12, d, w / 2, -d / 2]]) box(g, a, 0.3, b, '#f4f5f4', c, h, e, 0.02)
  box(g, 1, 0.5, 0.8, '#aab4ba', w * 0.15, h, -d * 0.5)
  box(g, 0.7, 0.35, 0.7, '#c3cbcf', -w * 0.25, h, -d * 0.35)
}
