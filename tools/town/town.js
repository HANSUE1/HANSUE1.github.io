// The map: three streets, the stops along them, and everything in between. One unit is about a metre.
//
//   E  ----------- office, notes, contact, the bay      z = -76
//   |  D: university, hackathon                         x = 88
//   C  ----------- lab, tools, archive                  z = -34
//   |  B: web data, portfolio                           x = 40
//   A  ----------- home, court, barangay hall           z = 0
import { T, M, add, ball, box, cyl, dice, group, slab } from './kit.js'
import * as places from './places.js'
import { C, bahay, banderitas, block, car, dark, leaf, palm, person, planted, pot, shophouse, shrub, steel, tree, tricycle, wires } from './props.js'

const LANE = 1.3, TURN = 2.7
const EAST = 0, NORTH = 90
/** The jeepney's way: straight lines, with a bend of TURN between them. */
const CORNERS = [[-3, LANE], [40 + LANE, LANE], [40 + LANE, -34 + LANE], [88 + LANE, -34 + LANE], [88 + LANE, -76 + LANE], [115.4, -76 + LANE]]

/** Where it stops, in the order of the page. `look` moves the view off the jeepney, in units: right, up. */
export const STOPS = {
  home: { at: [-0.6, LANE], look: [3, 2.2] },
  skills: { at: [14, LANE], look: [0, -2.6] },
  barangay: { at: [29.6, LANE], look: [0, 2.7] },
  scraper: { at: [40 + LANE, -13.6], look: [-2, 3.2] },
  portfolio: { at: [40 + LANE, -23], look: [-2, 3.4] },
  investigate: { at: [54.6, -34 + LANE], look: [0, 2.1] },
  tools: { at: [65.6, -34 + LANE], look: [0, 2.6] },
  archive: { at: [77.8, -34 + LANE], look: [0, 2.7] },
  university: { at: [88 + LANE, -49], look: [-2, 3] },
  hackathon: { at: [88 + LANE, -61.5], look: [-2, 2.6] },
  office: { at: [99.6, -76 + LANE], look: [0, 4] },
  thoughts: { at: [108.4, -76 + LANE], look: [0, 2] },
  contact: { at: [115.4, -76 + LANE], look: [2.7, 0.8] },
}

/** The way as points: [x, z, heading in degrees], about every half unit. */
export function route() {
  const points = []
  const line = (ax, az, bx, bz, heading) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.5)); for (let i = 0; i < n; i++) points.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, heading]) }
  let [x, z] = CORNERS[0]
  CORNERS.slice(1).forEach(([cx, cz], i) => {
    const east = i % 2 === 0, last = i === CORNERS.length - 2
    const ex = cx - (east && !last ? TURN : 0), ez = cz + (!east ? TURN : 0)
    line(x, z, ex, ez, east ? EAST : NORTH)
    if (last) return void points.push([cx, cz, EAST])
    // the bend: around [cx - TURN, cz - TURN] when turning north, [cx + TURN, cz + TURN] when turning east
    const n = 12
    for (let k = 0; k < n; k++) {
      const t = k / n * Math.PI / 2
      points.push(east ? [cx - TURN + Math.sin(t) * TURN, cz - TURN + Math.cos(t) * TURN, k / n * 90] : [cx + TURN - Math.cos(t) * TURN, cz + TURN - Math.sin(t) * TURN, 90 - k / n * 90])
    }
    ;[x, z] = east ? [cx, cz - TURN] : [cx + TURN, cz]
  })
  return points
}

const road = M('#5d646a', 0.95), walk = M('#cbd1d3', 0.95), kerb = M('#eceeee', 0.95), joint = M('#b4bcbf', 1), paint = M('#eef0ef', 0.9), grass = M('#93ab7c', 1), lawn = M('#8aa574', 1), ground = M('#cfd9dd', 1), path = M('#dcd9cf', 1)
const flat = (parent, x0, x1, z0, z1, color, top = 0, h = 0.1, r = 0.02) => { const m = box(parent, x1 - x0, h, z1 - z0, color, (x0 + x1) / 2, top - h, (z0 + z1) / 2, r); return m }

function streets(s) {
  const plane = add(s, new T.PlaneGeometry(900, 900), ground, 0, -0.1, 0, -Math.PI / 2); plane.castShadow = false
  const X = [40, 88], Z = [[0, -6, 121], [-34, 14, 121], [-76, 52, 121]]
  for (const [z, x0, x1] of Z) flat(s, x0, x1, z - 2.7, z + 2.7, road, 0.0, 0.1)
  for (const x of X) flat(s, x - 2.7, x + 2.7, x === 40 ? -62 : -96, x === 40 ? 24 : 6, road, 0.001, 0.1)
  // pavements around the blocks
  const pave = (x0, x1, z0, z1) => {
    flat(s, x0, x1, z0, z1, walk, 0.1, 0.2, 0.03)
    const wide = x1 - x0 > z1 - z0
    if (wide) for (let x = x0 + 1.2; x < x1; x += 1.2) box(s, 0.02, 0.004, z1 - z0, joint, x, 0.099, (z0 + z1) / 2, 0.001)
    else for (let z = z0 + 1.2; z < z1; z += 1.2) box(s, x1 - x0, 0.004, 0.02, joint, (x0 + x1) / 2, 0.099, z, 0.001)
  }
  const edge = (x0, x1, z0, z1) => flat(s, x0, x1, z0, z1, kerb, 0.115, 0.2, 0.02)
  const spans = [[-Infinity, 37.3], [42.7, 85.3], [90.7, Infinity]]
  for (const [z, from, to] of Z) for (const [a, b] of spans) {
    const x0 = Math.max(a, from), x1 = Math.min(b, to)
    if (x1 <= x0) continue
    pave(x0, x1, z - 5.1, z - 2.7); edge(x0, x1, z - 2.86, z - 2.7)
    pave(x0, x1, z + 2.7, z + 5.1); edge(x0, x1, z + 2.7, z + 2.86)
  }
  for (const x of X) for (const [z0, z1] of [[2.7, 6], [-31.3, -2.7], [-73.3, -36.7], [-96, -78.7]]) {
    if (x === 40 && z0 < -40) continue
    pave(x - 5.1, x - 2.7, z0, z1); edge(x - 2.86, x - 2.7, z0, z1); pave(x + 2.7, x + 5.1, z0, z1); edge(x + 2.7, x + 2.86, z0, z1)
  }
  // paint
  const clear = (v, list) => list.every((c) => Math.abs(v - c) > 6)
  for (const [z, from, to] of Z) for (let x = from + 1; x < to; x += 2) if (clear(x, X)) box(s, 1, 0.006, 0.12, paint, x, 0, z, 0.003)
  for (const x of X) for (let z = 22; z > -95; z -= 2) if (clear(z, [0, -34, -76]) && !(x === 40 && z < -60) && !(x === 88 && z > 4)) box(s, 0.12, 0.006, 1, paint, x, 0.001, z, 0.003)
  const zebra = (x, z, along) => { for (let i = 0; i < 7; i++) box(s, along ? 0.42 : 1.9, 0.006, along ? 1.9 : 0.42, paint, x + (along ? (i - 3) * 0.74 : 0), 0.002, z + (along ? 0 : (i - 3) * 0.74), 0.003) }
  for (const z of [0, -34, -76]) for (const x of X) {
    if (x === 40 && z === -76) continue
    zebra(x - 4, z, false); zebra(x + 4, z, false); zebra(x, z - 4, true); zebra(x, z + 4, true)
  }
  zebra(20, 0, false); zebra(70, -34, false); zebra(102.5, -76, false)
}

function bay(s) {
  const water = M('#8db7c9', 0.25, 0.1), deep = M('#a3c6d4', 0.5)
  flat(s, 124, 330, -330, 260, water, -0.02, 0.05, 0.001)
  const { roll, between } = dice(77)
  for (let i = 0; i < 420; i++) { const x = 126 + roll() ** 1.4 * 60, z = between(-130, -20); box(s, between(0.5, 2.4), 0.012, 0.07, deep, x, -0.02, z, 0.005, 0.5) }
  flat(s, 121, 123.4, -200, 120, walk, 0.1, 0.3, 0.03); flat(s, 123.3, 123.9, -200, 120, kerb, 0.62, 0.9, 0.06)
  for (let z = -198; z < 118; z += 1.2) box(s, 2.3, 0.004, 0.02, joint, 122.2, 0.099, z, 0.001)
  for (let i = 0; i < 260; i++) ball(s, between(0.35, 0.75), ['#9aa3a6', '#aeb6b8', '#8a9497'][i % 3], 124.5 + roll() * 0.9, -0.02, -120 + i * 0.5, 1, 0.7, 1)
  for (let z = -120; z < 0; z += 9.5) {
    if (Math.abs(z + 74) > 8) palm(s, 121.7, z, 1.5, 0.1)
    const lamp = group(s, 122.8, 0.1, z + 4.7); cyl(lamp, 0.05, 3, dark, 0, 1.5, 0); ball(lamp, 0.2, M('#fdf6e0', 0.3, 0, { emissive: '#fdf0c8', emissiveIntensity: 0.4 }), 0, 3.1, 0) }
  // bangka, with their outriggers
  for (const [x, z, ry, hull] of [[129, -74, 0.7, C.red], [133, -83, 0.5, '#4a7596'], [139, -70, 0.9, C.paper], [128.6, -90, 0.6, C.paper], [131, -60, 1.1, '#4a7596'], [143, -86, 0.7, C.red], [130, -44, 0.8, C.paper]]) {
    const b = group(s, x, 0, z, ry)
    const body = add(b, new T.CylinderGeometry(0.42, 0.42, 4.6, 20, 1, false, 0, Math.PI), M(hull, 0.5), 0, 0.3, 0, 0, 0, Math.PI / 2); body.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ'); body.scale.set(1, 1, 1)
    box(b, 0.7, 0.05, 4.4, '#c49a6c', 0, 0.3, 0, 0.02); for (const e of [-1, 1]) { cyl(b, 0.06, 4.6, '#e6d9bf', e * 1.9, 0.12, 0, Math.PI / 2, 0, 0.06, 10); for (const a of [-1.4, 1.4]) box(b, 2, 0.05, 0.07, '#e6d9bf', e, 0.32, a, 0.01) }
    box(b, 0.95, 0.05, 1.8, C.paper, 0, 1.25, 0.2); for (const e of [-0.42, 0.42]) for (const a of [-0.6, 1]) cyl(b, 0.025, 0.95, '#c49a6c', e, 0.78, a, 0, 0, 0.025, 8)
  }
  person(s, 122.9, -70.4, { ry: 1.5, shirt: C.paper }); person(s, 122.9, -69.6, { ry: 1.7, shirt: C.red }); person(s, 122.4, -80, { ry: 0.3, shirt: '#7f9cb3' })
}

function plaza(s) { // the park between streets A and C
  flat(s, 45.1, 82.9, -28.9, -5.1, grass, 0.06, 0.16, 0.03)
  flat(s, 45.1, 82.9, -18, -15.6, path, 0.09, 0.1); flat(s, 62.6, 65.4, -28.9, -5.1, path, 0.095, 0.1)
  cyl(s, 4.2, 0.12, path, 64, 0.06, -16.8, 0, 0, 4.2, 48); cyl(s, 2.6, 0.5, '#e6eaeb', 64, 0.3, -16.8, 0, 0, 2.6, 48); cyl(s, 2.35, 0.52, M('#8db7c9', 0.15), 64, 0.31, -16.8, 0, 0, 2.35, 48); cyl(s, 0.5, 1.4, '#e6eaeb', 64, 0.8, -16.8, 0, 0, 0.36); cyl(s, 1, 0.12, '#e6eaeb', 64, 1.5, -16.8); ball(s, 0.3, steel, 64, 1.8, -16.8)
  const { roll, between } = dice(31)
  for (let i = 0; i < 34; i++) { const x = between(50, 82), z = between(-24.5, -7); if (Math.abs(x - 64) < 5.4 && Math.abs(z + 16.8) < 5.4 || Math.abs(z + 16.8) < 2.4 || Math.abs(x - 64) < 2.6) continue; roll() < 0.8 ? tree(s, x, z, between(0.9, 1.35), 0.06) : palm(s, x, z, 1.4, 0.06) }
  for (let i = 0; i < 22; i++) shrub(s, 46.4 + i * 1.7, -27.6 + (i % 2) * 0.3, 0.9, 0.06)
  for (let i = 0; i < 12; i++) shrub(s, 46.2, -26 + i * 1.7, 0.85, 0.06)
  for (const [x, z, ry] of [[57, -14.8, Math.PI], [70, -14.8, Math.PI], [58, -18.8, 0], [71, -18.8, 0]]) { const b = group(s, x, 0.06, z, ry); box(b, 1.8, 0.08, 0.5, C.wood, 0, 0.42, 0); box(b, 1.8, 0.4, 0.07, C.wood, 0, 0.6, -0.24); for (const e of [-0.7, 0.7]) box(b, 0.08, 0.42, 0.45, dark, e, 0, 0) }
  person(s, 57.2, -18.6, { seated: true, shirt: C.paper }); person(s, 66.9, -13.2, { ry: 0.6, shirt: C.red }); person(s, 61, -20.7, { ry: 2, shirt: '#7f9cb3', bag: C.navy }); person(s, 53, -16.6, { ry: 1.2, shirt: '#d3b36b' })
}

function field(s) { // open ground beside street D
  flat(s, 93.1, 120.8, -70.9, -39.1, grass, 0.06, 0.16, 0.03); flat(s, 97.5, 118, -66.5, -44.5, lawn, 0.07, 0.1)
  for (let i = 0; i < 6; i++) flat(s, 97.5 + i * 3.42, 99.2 + i * 3.42, -66.5, -44.5, M('#97b081', 1), 0.075, 0.1)
  for (const [x0, x1, z0, z1] of [[98, 117.5, -66, -65.9], [98, 117.5, -45.1, -45], [98, 98.1, -66, -45], [117.4, 117.5, -66, -45], [98, 117.5, -55.6, -55.5]]) flat(s, x0, x1, z0, z1, paint, 0.085, 0.1, 0.002)
  add(s, new T.TorusGeometry(2.4, 0.05, 4, 48), paint, 107.8, 0.075, -55.5, Math.PI / 2).scale.z = 0.3
  for (const z of [-66.1, -44.9]) { for (const e of [-1.5, 1.5]) cyl(s, 0.06, 1.6, C.paper, 107.8 + e, 0.85, z); cyl(s, 0.06, 3.1, C.paper, 107.8, 1.65, z, 0, Math.PI / 2) }
  for (let i = 0; i < 9; i++) person(s, 100 + (i * 37 % 16), -64 + (i * 23 % 18), { ry: i * 1.3, shirt: i % 2 ? C.navy : C.yellow, y: 0.07 })
  for (let i = 0; i < 9; i++) tree(s, 119.4, -69 + i * 3.4, 1.1, 0.06)
  flat(s, 93.1, 120.8, -28.9, -5.1, grass, 0.06, 0.16, 0.03)
  for (let i = 0; i < 24; i++) tree(s, 95.6 + (i * 7 % 24), -26.4 + Math.floor(i / 6) * 5.6 + (i % 3), 1 + (i % 4) * 0.12, 0.06)
  for (let i = 0; i < 14; i++) shrub(s, 94.4, -69 + i * 2.2, 0.9, 0.06)
}

/** Rows of homes behind the street. */
function rows(s, x0, x1, fronts, seed, taken = []) {
  const { roll, between } = dice(seed)
  let n = seed * 13
  for (const z of fronts) for (let x = x0; x < x1 - 2;) {
    const step = between(4.7, 5.6), at = x + step / 2
    n += 7
    if (!taken.some(([a, b, c, d]) => at + 2.4 > a && at - 2.4 < b && z > c && z - 4.4 < d)) {
      const kind = roll()
      if (kind < 0.45) shophouse(s, at, z, 0, n, { shop: roll() < 0.4 }); else if (kind < 0.88) bahay(s, at, z, 0, n); else tree(s, at, z - 2, 1.3)
      if (roll() < 0.3) shrub(s, at + 2, z + 0.8, 0.8, 0)
    }
    x += step
  }
}

export function town() {
  const s = new T.Scene()
  // What hides the jeepney: things above the road and on the near pavement. They are saved as pictures of their own, to lie on top of it.
  const over = []
  const near = (thing) => (over.push(thing), thing)
  streets(s); bay(s); plaza(s); field(s)

  // Street A
  const hans = places.room(group(s, 0.4, 0, -5.2))
  for (const [x, z, k] of [[-6.6, -8.4, 1.25], [-5.6, -12, 1.4], [-1.5, -13.4, 1.3], [3, -13.6, 1.45]]) tree(s, x, z, k)
  shrub(s, -5.4, -5.8); shrub(s, 5.9, -5.7, 0.8)
  shophouse(s, 9, -5.4, 0, 21, { w: 4.6, floors: 2 }); shophouse(s, 13.8, -5.4, 0, 5, { w: 4.6, floors: 3 }); shophouse(s, 18.4, -5.4, 0, 9, { w: 4.2, floors: 2 })
  places.barangay(group(s, 27, 0, -5.4)); planted(s, 22.3, -4, 1); planted(s, 32.6, -4, 1.05); palm(s, 34.6, -8.4, 1.5); tree(s, 22, -9.4, 1.3)
  places.court(group(s, 14, 0, 10))
  flat(s, -4, 36.6, 5.1, 46, grass, 0.03, 0.12, 0.03)
  for (const [x, z, k] of [[4.4, 9.4, 1.2], [3, 13, 1.3], [23.6, 9, 1.15], [24.4, 13.4, 1.3], [28, 10.6, 1.2], [33, 9.6, 1.1], [30.6, 14, 1.3], [9, 17, 1.2], [18, 17, 1.3]]) tree(s, x, z, k)
  for (let i = 0; i < 12; i++) shrub(s, 24.5 + i, 6, 0.8, 0.03)
  rows(s, 6, 27, [-13.5, -21.5], 3, [[24, 40, -40, 0]]); rows(s, 0, 36, [32, 40], 8)
  near(tricycle(s, 5.4, 4.2, 0, '#4a7596')); near(tricycle(s, 24.4, 4.2, 0))
  wires(s, [11.4, 16.2, 22], -3.2, { transformers: [16.2] })
  car(s, 9.4, -1.5, Math.PI, '#e9ecee'); car(s, 33.6, -1.5, Math.PI, '#7f9cb3')
  for (const [x, z, o] of [[7.6, -4.2, { ry: 1.3, shirt: '#7f9cb3', bag: C.red }], [11.6, -4.5, { ry: 0.2, shirt: C.paper }], [16.7, -4.2, { ry: -1.4, shirt: '#d3b36b', umbrella: C.navy }], [31, -4, { ry: 1.4, shirt: '#7d9c69' }]]) person(s, x, z, o)
  const stop = (x, z, ry) => { const g = group(s, x, 0.1, z, ry); box(g, 3.2, 0.1, 1.3, C.red, 0, 2.3, 0); for (const e of [-1.4, 1.4]) box(g, 0.09, 2.3, 0.09, steel, e, 0, -0.5); box(g, 2.9, 1.3, 0.05, M('#8fa7b5', 0.1, 0.1, { transparent: true, opacity: 0.45 }), 0, 0.6, -0.55); box(g, 2.4, 0.08, 0.4, C.wood, 0, 0.45, -0.25) }
  stop(37, -6.6, Math.PI / 2)

  // Street B
  places.rack(group(s, 34.9, 0, -14.4, Math.PI / 2)); places.site(group(s, 34.9, 0, -23.9, Math.PI / 2))
  tree(s, 33.4, -9.4, 1.2); planted(s, 36, -18.9, 1)
  rows(s, 6, 27, [-24.5], 12)
  person(s, 36.3, -10.4, { ry: 0.3, shirt: C.paper, bag: C.navy }); person(s, 36.2, -19.9, { ry: 2.8, shirt: '#7f9cb3' }); near(person(s, 44.4, -8, { ry: 3, shirt: '#d3b36b' })); near(person(s, 44.4, -18.4, { ry: 0.2, shirt: C.paper, umbrella: C.red }))
  near(person(s, 20, 4.2, { ry: 3, shirt: C.paper, bag: C.navy }))
  car(s, 38.4, -8.2, -Math.PI / 2, C.paper); car(s, 38.4, 10, -Math.PI / 2, '#8fa0a8')

  // Street C
  places.lab(group(s, 52, 0, -39.1)); places.sariSari(group(s, 63, 0, -39.1)); places.library(group(s, 75, 0, -39.1))
  shophouse(s, 45.4, -39.4, 0, 14, { w: 4.4, floors: 2 }); planted(s, 57.4, -38, 1.05); tree(s, 57.6, -42.6, 1.3); planted(s, 69, -38, 1); palm(s, 69, -42.4, 1.6); planted(s, 81.4, -38.2, 1); tree(s, 58, -46, 1.3)
  wires(s, [43.8, 48.6], -37.2, { transformers: [43.8] })
  rows(s, 43, 76, [-48, -56, -64], 17); rows(s, 12, 34, [-40, -48], 23)
  car(s, 47, -35.5, Math.PI, '#e9ecee'); near(tricycle(s, 71.8, -29.8, 0, '#4a7596')); near(person(s, 69.4, -29.8, { ry: 3, shirt: C.red })); near(person(s, 48, -29.8, { ry: 1.4, shirt: '#7f9cb3', bag: C.red })); person(s, 59.6, -38, { ry: 1.4, shirt: '#d3b36b' })

  // Street D
  places.university(group(s, 82.9, 0, -50.6, Math.PI / 2)); places.hackathon(group(s, 82.9, 0, -62.6, Math.PI / 2))
  planted(s, 84.1, -43.4, 1); planted(s, 84.1, -57.2, 1); planted(s, 84.1, -68.6, 1.05); tree(s, 77, -70, 1.2)
  near(person(s, 92.4, -44, { ry: 3, shirt: C.paper, bag: C.navy })); near(person(s, 92.4, -55, { ry: 0, shirt: '#4a7596' })); car(s, 86.4, -42, -Math.PI / 2, C.paper); car(s, 86.4, -69.4, -Math.PI / 2, '#d3b36b')

  // Street E
  places.office(group(s, 97, 0, -81.1)); places.newsstand(group(s, 106, 0, -81.1)); places.post(group(s, 114, 0, -81.1))
  planted(s, 101.7, -80, 1.05); planted(s, 109.7, -80.2, 0.95); tree(s, 104, -84.8, 1.35); tree(s, 107.6, -85.4, 1.3); palm(s, 109.4, -84.6, 1.7)
  shophouse(s, 78, -81.4, 0, 33, { w: 4.6 }); shophouse(s, 73, -81.4, 0, 35, { w: 4.8 }); shophouse(s, 67.6, -81.4, 0, 39, { w: 4.8 })
  for (const [x, z, w, h, c] of [[95, -92, 7, 13, C.cool], [104, -93, 8, 10, C.pale], [113.5, -92, 7, 15, '#c9d4da'], [78, -90, 7, 11, C.pale], [68, -91, 8, 8, C.cool], [99, -102, 8, 17, C.pale], [110, -103, 8, 12, C.cool]]) block(s, x, z, w, h, 5, c)
  wires(s, [92.4, 101.6], -79.2, { transformers: [101.6] })
  car(s, 104.6, -77.5, Math.PI, '#e9ecee'); near(tricycle(s, 95, -71.8, 0)); near(person(s, 104.6, -71.8, { ry: 2.6, shirt: C.paper }))
  for (let i = 0; i < 10; i++) shrub(s, 95 + i * 1.5, -70.4, 0.8, 0.06)

  const hang = (x, z) => { const g = near(group(s, x, 0, z)); banderitas(g, 0, -3.4, 3.4) }
  hang(20.8, 0); hang(22.4, 0); hang(58.6, -34); hang(60.2, -34); hang(102.6, -76)
  near(s.getObjectByName('near'))
  s.updateMatrixWorld(true)
  return { scene: s, over, hans }
}
