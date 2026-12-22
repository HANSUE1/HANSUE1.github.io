// One building for each stop. Every front faces +z and stands at z = 0.
import { T, M, add, ball, box, cyl, glow, group, pill, sign, slab, tube } from './kit.js'
import { C, chrome, dark, glass, leaf, leaf2, person, pot, red, steel, windows } from './props.js'

const board = (text) => (g, w, h) => { g.fillStyle = '#0f1a22'; g.fillRect(0, 0, w, h); text(g, w, h) }
/** Lines of code, as coloured words. */
const code = board((g, w, h) => {
  const lines = [['#7f9cb3', '// hans.ts'], ['#f08d6b', 'const', '#fff', ' hans = {'], ['#fff', '  role: ', '#9fd0b0', '"Software developer",'], ['#fff', '  school: ', '#9fd0b0', '"National University",'], ['#fff', '  builds: ['], ['#9fd0b0', '    "web apps",'], ['#9fd0b0', '    "data tools",'], ['#9fd0b0', '    "games",'], ['#fff', '  ],'], ['#fff', '  open: ', '#f5c914', 'true,'], ['#fff', '}'], ['#f08d6b', 'export default', '#fff', ' hans']]
  const px = h / 14.5
  g.font = `600 ${px}px "Geist Mono", Consolas, monospace`
  lines.forEach((line, i) => { let x = w * 0.05; for (let j = 0; j < line.length; j += 2) { g.fillStyle = line[j]; g.fillText(line[j + 1], x, px * (1.9 + i * 1.05)); x += g.measureText(line[j + 1]).width } })
})
/** The e-Barangay dashboard, roughly. */
const app = (g, w, h) => {
  g.fillStyle = '#f4f5f4'; g.fillRect(0, 0, w, h)
  g.fillStyle = '#1c2126'; g.fillRect(0, 0, w * 0.24, h)
  g.fillStyle = '#e07a2f'; g.fillRect(w * 0.03, h * 0.07, w * 0.04, w * 0.04)
  for (let i = 0; i < 6; i++) { g.fillStyle = i === 1 ? '#e07a2f' : '#5b666e'; g.fillRect(w * 0.03, h * (0.24 + i * 0.1), w * 0.15, h * 0.03) }
  g.fillStyle = '#1c2126'; g.fillRect(w * 0.29, h * 0.09, w * 0.34, h * 0.06)
  for (let i = 0; i < 5; i++) {
    g.fillStyle = '#fff'; g.fillRect(w * 0.29, h * (0.23 + i * 0.145), w * 0.66, h * 0.12)
    g.fillStyle = '#3b444c'; g.fillRect(w * 0.31, h * (0.265 + i * 0.145), w * (0.2 + i % 3 * 0.04), h * 0.025)
    g.fillStyle = ['#7fc08f', '#7fa8d8', '#e6a37f', '#7fc08f', '#7fa8d8'][i]; g.fillRect(w * 0.74, h * (0.262 + i * 0.145), w * 0.18, h * 0.055)
  }
}

/** Hans's room, open to the street: his desk, his screens, his window. Gives back Hans, who is drawn on his own. */
export function room(parent) {
  const g = group(parent, 0, 0, 0, 0, 0.72)
  const white = M('#f1f3f3', 0.6), wood = M('#c49a6c', 0.6), wall = M('#dfe6ea', 0.95), metal = steel
  // the floor and what is left of the walls
  box(g, 11.4, 0.5, 8.4, '#b9c2c7', 0, 0, -3.8, 0.05)
  box(g, 11, 0.12, 8, M('#caa77d', 0.7), 0, 0.45, -3.8, 0.02)
  for (let i = 0; i < 13; i++) box(g, 11, 0.125, 0.015, M('#a98760', 0.8), 0, 0.45, -7.5 + i * 0.62, 0.002)
  box(g, 6.6, 0.03, 4.3, M('#e8ebeb', 1), 0.4, 0.57, -3.4, 0.02); box(g, 6, 0.035, 3.7, M('#4a7596', 1), 0.4, 0.57, -3.4, 0.02)
  const s = group(g, 0, 0.55, -5.6)
  // back wall with the big window
  const back = -2.1
  box(s, 11.4, 1.5, 0.3, wall, 0, 0, back, 0.02); box(s, 11.4, 0.7, 0.3, wall, 0, 5.4, back, 0.02)
  for (const [x, w] of [[-5.1, 1.2], [4.9, 1.6]]) box(s, w, 5.4, 0.3, wall, x, 0, back, 0.02)
  box(s, 11.5, 0.1, 0.42, white, 0, 6.05, back, 0.02)
  box(s, 8.7, 4, 0.05, M('#a9cde2', 0.05, 0.1, { transparent: true, opacity: 0.4 }), -0.2, 1.5, back).castShadow = false
  for (const x of [-4.5, -1.6, 1.3, 4.1]) box(s, 0.12, 3.95, 0.2, white, x, 1.5, back, 0.02)
  box(s, 8.8, 0.12, 0.6, white, -0.2, 1.44, back + 0.15); box(s, 8.7, 0.1, 0.2, white, -0.2, 4.4, back); box(s, 11.2, 0.26, 0.08, white, 0, 0, back + 0.18, 0.02)
  // the wall on the left
  const left = group(s, -5.55, 0, 1.75, Math.PI / 2)
  box(left, 7.9, 6.1, 0.3, wall, 0, 0, 0, 0.02); box(left, 8, 0.1, 0.42, white, 0, 6.05, 0, 0.02); box(left, 7.7, 0.26, 0.08, white, 0, 0, 0.18, 0.02)
  sign(left, ['BUILD', 'SHIP', 'REPEAT'], 1.7, 2.2, { bg: C.red, fg: C.paper, x: 2, y: 3.4, z: 0.2, font: '900 100px Archivo', pad: 0.12 })
  for (const [y, w] of [[2.5, 3], [3.9, 3]]) box(left, w, 0.1, 0.6, wood, -1.2, y, 0.42)
  ;['#4a7596', '#f1f3f3', C.red, '#24282c', '#8fb0c6', '#f1f3f3', '#5f8156', '#d3b36b'].forEach((c, i) => { box(left, 0.17, 0.8 - (i % 3) * 0.09, 0.45, c, -2.5 + i * 0.19, 2.6, 0.42, 0.015); if (i < 5) box(left, 0.17, 0.74 - (i % 2) * 0.1, 0.45, c, -0.9 + i * 0.19, 4, 0.42, 0.015) })
  pot(left, -0.3, 2.6, 0.42, 1.9, '#f1f3f3'); pot(left, -2.2, 4, 0.42, 1.7, '#e07a2f'); box(left, 0.75, 0.5, 0.05, '#24282c', -0.55 + 1, 2.6, 0.4, 0.02)
  sign(left, 'NU', 0.65, 0.4, { bg: C.navy, fg: C.yellow, x: 0.45, y: 2.86, z: 0.44 })
  // bed
  const bed = group(s, 3.9, 0, 2.3)
  box(bed, 2.4, 0.5, 4.2, wood, 0, 0.1, 0, 0.06); box(bed, 2.3, 0.4, 4.1, white, 0, 0.5, 0, 0.15); box(bed, 2.36, 0.34, 2.7, '#4a7596', 0, 0.62, 0.72, 0.15); box(bed, 1.6, 0.26, 0.8, white, 0, 0.86, -1.4, 0.13); box(bed, 2.5, 1.4, 0.15, wood, 0, 0, -2.15, 0.05)
  // desk
  box(s, 7.4, 0.16, 2.2, wood, -0.6, 2.05, -0.75, 0.05)
  for (const x of [-4.1, 2.9]) box(s, 0.14, 2.05, 1.9, white, x, 0, -0.75, 0.04)
  box(s, 1.5, 1.5, 1.8, white, 2, 0.4, -0.75, 0.05); for (let i = 0; i < 3; i++) { box(s, 1.3, 0.42, 0.06, '#e4e8e9', 2, 0.48 + i * 0.47, 0.17); box(s, 0.4, 0.05, 0.06, metal, 2, 0.72 + i * 0.47, 0.22, 0.02) }
  box(s, 4.4, 0.02, 1, M('#33424d', 0.9), -1, 2.21, -0.25, 0.01)
  const screen = (x, ry, draw) => {
    const m = group(s, x, 2.55, -1.15, ry)
    box(m, 2.55, 1.72, 0.1, dark, 0, 0, 0, 0.05); box(m, 0.16, 0.7, 0.1, dark, 0, -0.35, -0.1); box(m, 0.9, 0.05, 0.5, dark, 0, -0.34, -0.05, 0.02)
    const face = sign(m, '', 2.4, 1.57, { draw, y: 0.86, z: 0.056 })
    face.material = new T.MeshBasicMaterial({ map: face.material.map, color: '#ffffff' })
  }
  screen(-2.15, 0.14, code); screen(0.5, -0.1, app)
  const laptop = group(s, 2.35, 2.21, -0.5, -0.25)
  box(laptop, 1.1, 0.06, 0.76, metal); box(laptop, 0.95, 0.01, 0.4, dark, 0, 0.06, -0.08, 0.01)
  const lid = group(laptop, 0, 0.05, -0.38); lid.rotation.x = -0.28
  box(lid, 1.1, 0.75, 0.045, metal); const lit = sign(lid, '', 1, 0.65, { y: 0.375, z: 0.03, draw: board((g, w, h) => { g.font = `600 ${h / 11}px Consolas, monospace`; for (let i = 0; i < 9; i++) { g.fillStyle = i === 4 ? '#f5c914' : '#6fbf8c'; g.fillText('4a 7f 0' + i + ' c3 9e 1b 20', w * 0.07, h * (0.13 + i * 0.1)) } }) })
  lit.material = new T.MeshBasicMaterial({ map: lit.material.map })
  box(s, 1.4, 0.06, 0.44, white, -1.1, 2.22, -0.15); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) box(s, 0.09, 0.03, 0.08, i === 11 && j === 1 ? C.red : '#d9dee0', -1.69 + i * 0.108, 2.28, -0.3 + j * 0.1, 0.01)
  ball(s, 0.1, white, 0, 2.27, -0.1, 0.8, 0.5, 1.2)
  cyl(s, 0.13, 0.3, M(C.red, 0.4), -3.5, 2.36, -0.2); add(s, new T.TorusGeometry(0.08, 0.022, 10, 24), M(C.red, 0.4), -3.35, 2.37, -0.2)
  // a plant, a basketball, a bag
  const plant = group(s, 4.55, 0, -1.2); cyl(plant, 0.42, 0.8, white, 0, 0.4, 0, 0, 0, 0.52)
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.4 + (i % 3) * 0.2, y = 1.4 + i * 0.15; tube(plant, [[0, 0.8, 0], [Math.cos(a) * r * 0.4, y * 0.8, Math.sin(a) * r * 0.4], [Math.cos(a) * r, y, Math.sin(a) * r]], 0.02, leaf, 10); ball(plant, 0.3, i % 2 ? leaf : leaf2, Math.cos(a) * r * 1.15, y + 0.05, Math.sin(a) * r * 1.15, 1, 0.14, 0.62).rotation.set(0, -a, -0.4) }
  ball(s, 0.4, M('#cf7436', 0.8), -4.2, 0.42, 3.6); for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) add(s, new T.TorusGeometry(0.402, 0.012, 6, 40), dark, -4.2, 0.42, 3.6, rx, ry)
  box(s, 0.8, 0.95, 0.5, '#24282c', -4.5, 0, 0.6, 0.18); box(s, 0.55, 0.4, 0.14, '#3b464e', -4.5, 0.12, 0.88, 0.06)
  chair(group(s, -1.1, 0, 1.15, 0.1))
  const hans = group(s, -1.1, 0, 1.15, 0.1)
  me(hans)
  // the step down to the street
  for (let i = 0; i < 3; i++) box(g, 2.6, 0.17 * (3 - i), 0.4, '#c5cacb', -2.4, 0, 0.55 + i * 0.38, 0.02)
  return hans
}
function chair(g) {
  const seat = M('#cfd8dd', 0.9)
  cyl(g, 0.07, 1, steel, 0, 0.55, 0.1)
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; box(g, 0.8, 0.08, 0.12, dark, Math.cos(a) * 0.4, 0.1, 0.1 + Math.sin(a) * 0.4, 0.03, -a) }
  box(g, 1.35, 0.2, 1.25, seat, 0, 1.05, 0.05, 0.1)
  box(g, 1.2, 1.15, 0.16, seat, 0, 1.4, 0.72, 0.08, 0, 0, 0.1)
}
/** Hans, at his desk and looking over his shoulder. */
export function me(g) {
  const skin = M('#d9a27c', 0.6), hair = M('#1d1b1c', 0.75), tee = M('#f8f9f8', 0.9), jean = M('#3f5670', 0.9), amber = M('#c0762a', 0.25, 0.1)
  const b = group(g, 0, 1.2, 0.1)
  pill(b, 0.46, 0.62, tee, 0, 0.72, 0.05, -0.06).scale.set(1.12, 1, 0.78)
  for (const x of [-1, 1]) {
    pill(b, 0.17, 0.34, tee, x * 0.52, 0.86, -0.1, 0.75, 0, x * 0.28)
    pill(b, 0.115, 0.62, skin, x * 0.5, 0.72, -0.72, 1.42, 0, x * 0.22)
    ball(b, 0.14, skin, x * 0.42, 0.77, -1.12, 1, 0.7, 1.2)
    pill(b, 0.21, 0.7, jean, x * 0.26, 0.1, -0.42, 1.5)
    pill(b, 0.17, 0.6, jean, x * 0.26, -0.45, -0.82)
    box(b, 0.26, 0.18, 0.5, C.paper, x * 0.26, -1.12, -0.92, 0.08)
  }
  cyl(b, 0.15, 0.25, skin, 0, 1.36, 0.02)
  const head = group(b, 0, 1.8, -0.02, -1.35)
  head.scale.setScalar(1.12)
  ball(head, 0.42, skin, 0, 0, 0, 0.94, 1.06, 1)
  ball(head, 0.46, hair, 0, 0.1, 0.06, 1, 1.02, 1.02)
  for (const [x, y, z, r] of [[-0.2, 0.42, -0.18, 0.22], [0.05, 0.48, -0.22, 0.24], [0.26, 0.38, -0.16, 0.2], [-0.32, 0.2, 0.05, 0.2], [0.33, 0.22, 0.08, 0.2], [0, 0.3, 0.28, 0.3], [-0.12, -0.12, 0.3, 0.26], [0.14, -0.12, 0.3, 0.26]]) ball(head, r, hair, x, y, z)
  for (const x of [-1, 1]) {
    ball(head, 0.09, skin, x * 0.4, -0.04, 0.02, 0.6, 1.1, 0.9)
    add(head, new T.TorusGeometry(0.125, 0.02, 10, 28), amber, x * 0.16, 0, -0.41)
    ball(head, 0.035, hair, x * 0.16, 0, -0.4)
    box(head, 0.018, 0.03, 0.36, amber, x * 0.38, 0, -0.22, 0.008)
  }
  ball(head, 0.055, skin, 0, -0.1, -0.42)
  add(head, new T.TorusGeometry(0.085, 0.016, 8, 16, Math.PI), M('#8f4f3c'), 0, -0.2, -0.385, 0, 0, Math.PI)
}

/** The covered court of every barangay: teamwork. */
export function court(parent) { // its middle is at 0, 0
  const g = group(parent), line = M('#f4f5f4', 0.9)
  box(g, 14, 0.08, 7.6, M('#6f94a8', 0.85), 0, 0, 0, 0.02); box(g, 12.8, 0.085, 6.4, M('#a9c0cb', 0.85), 0, 0, 0, 0.02)
  const mark = (w, d, x, z) => box(g, w, 0.095, d, line, x, 0, z, 0.002)
  for (const s of [-1, 1]) {
    mark(12.8, 0.07, 0, s * 3.2); mark(0.07, 6.4, s * 6.4, 0); mark(2.3, 0.06, s * 5.25, 1); mark(2.3, 0.06, s * 5.25, -1); mark(0.06, 2, s * 4.1, 0)
    box(g, 2.3, 0.088, 2, M(C.red, 0.85), s * 5.25, 0, 0, 0.002)
    add(g, new T.TorusGeometry(2.6, 0.035, 4, 48, Math.PI), line, s * 5.6, 0.085, 0, Math.PI / 2, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2).scale.z = 0.2
    // hoop
    cyl(g, 0.09, 2.7, C.navy, s * 6.9, 1.35, 0); box(g, 0.7, 0.08, 0.08, C.navy, s * 6.6, 2.6, 0)
    box(g, 0.07, 0.95, 1.5, M('#f4f5f4', 0.4), s * 6.25, 2.3, 0, 0.02); box(g, 0.075, 0.4, 0.55, red, s * 6.24, 2.42, 0, 0.01); box(g, 0.08, 0.3, 0.45, line, s * 6.24, 2.47, 0, 0.01)
    add(g, new T.TorusGeometry(0.26, 0.025, 8, 24), red, s * 5.93, 2.45, 0, Math.PI / 2)
    add(g, new T.CylinderGeometry(0.25, 0.16, 0.36, 12, 3, true), M('#ffffff', 0.9, 0, { wireframe: true }), s * 5.93, 2.26, 0)
  }
  mark(0.07, 6.4, 0, 0); add(g, new T.TorusGeometry(0.95, 0.035, 4, 40), line, 0, 0.085, 0, Math.PI / 2).scale.z = 0.2
  const team = [[4.4, 0.5, -1.9, C.red], [3.5, -1.5, -1.2, C.red], [2.4, 1.6, -1.6, C.red], [5.2, -0.9, 0.6, C.paper], [3.4, 0.3, 1.4, C.paper], [1.4, -0.5, 1.5, C.paper], [-2.4, 1.2, 1.6, C.red], [-3.2, -1.6, 1.2, C.paper]]
  team.forEach(([x, z, ry, shirt], i) => person(g, x, z, { ry, shirt, legs: i % 2 ? C.navy : '#e9ebea', y: 0.08 }))
  ball(g, 0.17, M('#cf7436', 0.8), 5.5, 2.75, 0.25)
  // benches and people watching
  for (const x of [-3, 3]) { box(g, 3.4, 0.1, 0.5, '#c49a6c', x, 0.45, 4.5); for (const e of [-1.4, 1.4]) box(g, 0.1, 0.45, 0.4, dark, x + e, 0, 4.5) }
  person(g, 2.3, 4.45, { ry: Math.PI, shirt: '#7f9cb3', seated: true }); person(g, 3.1, 4.45, { ry: Math.PI, shirt: C.paper, seated: true }); person(g, -2.6, 4.45, { ry: Math.PI, shirt: '#d3b36b', seated: true })
  const score = group(g, 0, 0, -4.35)
  for (const x of [-1.1, 1.1]) cyl(score, 0.05, 1.5, dark, x, 0.75, 0)
  score.name = 'near'
  sign(score, 'TEAMWORK', 2.6, 0.62, { bg: C.navy, fg: '#fff', y: 1.5, z: 0.06 }); box(score, 2.7, 0.7, 0.1, C.navy, 0, 1.15, 0)
}

export function barangay(parent) { // e-Barangay
  const g = group(parent, 0, 0.08, -2.6), conc = C.concrete
  box(g, 7.2, 0.35, 5.2, conc, 0, 0, 0); box(g, 6.4, 2.3, 3.8, C.wall, 0, 0.35, -0.3, 0.04); box(g, 6.8, 0.18, 5, C.pale, 0, 2.6, 0.1); box(g, 6.2, 1.8, 3.6, C.wall, 0, 2.75, -0.3, 0.04)
  const roof = add(g, new T.CylinderGeometry(0.01, 4.95, 1.75, 4, 1), M(C.roof, 0.8), 0, 5.4, -0.3, 0, Math.PI / 4); roof.scale.set(1.16, 1, 0.8)
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) cyl(g, 0.14, 2.3, '#f4f5f4', s * (1.4 + i * 1.6), 1.5, 2.25)
  for (const x of [-2.3, 2.3]) windows(group(g, x, 0, 1.6), 1, 1, 1, 1, 1, 1, 0, 1.05)
  windows(g, 5, 1, 0.7, 0.85, 6, 1, 1.52, 3.2, { lit: 3 })
  windows(group(g, 3.2, 0, -0.3, Math.PI / 2), 2, 1, 0.8, 1, 3.2, 1, 0.01, 1.05); windows(group(g, 3.1, 0, -0.3, Math.PI / 2), 2, 1, 0.8, 0.85, 3.2, 1, 0.01, 3.2)
  box(g, 1.3, 1.65, 0.1, '#6b4b35', 0, 0.35, 1.62, 0.02); box(g, 0.03, 1.6, 0.12, dark, 0, 0.35, 1.64, 0.01)
  box(g, 4.7, 0.62, 0.12, C.paper, 0, 2.52, 2.62, 0.02); sign(g, 'BARANGAY 902', 4.4, 0.5, { bg: C.paper, fg: C.ink, y: 2.83, z: 2.69, font: '900 100px Archivo' })
  for (let i = 0; i < 3; i++) box(g, 2.4, 0.12, 0.35, '#c5cacb', 0, 0.24 - i * 0.12, 2.75 + i * 0.32, 0.01)
  flag(g, 4.3, 2.4)
  // residents, with their documents
  person(g, -0.5, 3.9, { ry: 2.6, shirt: '#7f9cb3', bag: C.navy, y: 0 }); person(g, 0.6, 3.75, { ry: 3.6, shirt: C.paper, y: 0 }); person(g, 2.2, 3.3, { ry: 0.4, shirt: C.red, legs: C.navy, y: 0 }); person(g, -2.6, 3.4, { ry: 0.9, shirt: '#d3b36b', y: 0 })
  pot(g, -1.4, 0.35, 2.4, 2); pot(g, 1.4, 0.35, 2.4, 2)
}
export function flag(g, x, z) {
  cyl(g, 0.045, 6.4, chrome, x, 3.2, z); ball(g, 0.08, M(C.yellow, 0.4), x, 6.42, z)
  const f = group(g, x + 0.05, 5.1, z)
  const strip = (color, y) => { const p = add(f, new T.PlaneGeometry(1.7, 0.5, 20, 1), M(color, 0.9, 0, { side: T.DoubleSide }), 0.85, y, 0); const at = p.geometry.attributes.position; for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin((at.getX(i) + 0.85) * 3.4) * 0.12); p.geometry.computeVertexNormals() }
  strip('#2b4f94', 0.75); strip(C.red, 0.25)
  const tri = slab(f, [[0, 0], [0, 1], [0.66, 0.5]], 0.02, '#f4f5f4', 0, 0, 0.02); tri.scale.z = 1; ball(f, 0.1, M(C.yellow, 0.5), 0.2, 0.5, 0.06, 1, 1, 0.4)
}

/** Web Data Extraction: a building that is a server rack. */
export function rack(parent) {
  const g = group(parent, 0, 0.08, -2.4)
  box(g, 5.4, 0.3, 4.9, C.concrete); box(g, 4.8, 9, 4.4, M('#30383f', 0.5, 0.2), 0, 0.3, 0, 0.1); box(g, 5, 0.25, 4.6, '#454f57', 0, 9.3, 0)
  const face = (f, half) => {
    for (let j = 0; j < 12; j++) {
      box(f, half * 1.8, 0.52, 0.12, M('#46515a', 0.45, 0.3), 0, 1.15 + j * 0.67, 0)
      for (let i = 0; i < 4; i++) ball(f, 0.06, i === (j * 5) % 4 ? glow('#7fe0a4', 0.9) : j % 4 === 1 && i === 2 ? glow('#f0b35a', 0.9) : '#aab4ba', -half * 0.76 + i * 0.2, 1.41 + j * 0.67, 0.08)
      if (j % 3 === 2) { box(f, half * 1, 0.3, 0.05, '#23292e', half * 0.28, 1.26 + j * 0.67, 0.05, 0.01); for (let i = 0; i < 3; i++) box(f, half * 0.28, 0.24, 0.06, '#8d989f', half * (-0.06 + i * 0.33), 1.29 + j * 0.67, 0.06, 0.01) }
      else for (let i = 0; i < 12; i++) box(f, 0.08, 0.28, 0.05, '#23292e', half * (-0.2 + i * 0.09), 1.27 + j * 0.67, 0.05, 0.01)
    }
  }
  face(group(g, 0, 0, 2.2), 2.4); face(group(g, 2.4, 0, 0, Math.PI / 2), 2.2)
  box(g, 4.6, 0.8, 0.14, C.paper, 0, 0.3, 2.24, 0.02); sign(g, 'WEB DATA EXTRACTION', 4.4, 0.6, { bg: C.paper, fg: C.ink, y: 0.7, z: 2.32, font: '900 100px Archivo' })
  // dish and masts
  const dish = group(g, -0.8, 9.6, 0.2, 0.5); cyl(dish, 0.08, 0.9, steel, 0, 0.4, 0); add(dish, new T.SphereGeometry(0.95, 32, 16, 0, 6.3, 0, 1), M('#e9ebea', 0.5, 0, { side: T.DoubleSide }), 0, 1.75, -0.55, 2.2); cyl(dish, 0.02, 0.8, dark, 0, 1.2, 0.2, 0.9)
  cyl(g, 0.05, 2.6, chrome, 1.5, 10.8, -0.6); ball(g, 0.09, glow(C.red, 1), 1.5, 12.1, -0.6); cyl(g, 0.03, 1.7, chrome, 1, 10.4, -1.2)
  // cables down to the street
  for (let i = 0; i < 4; i++) tube(g, [[2.75, 0.5 + i * 0.12, 1.2 - i * 0.3], [3.3, 0.35, 1.4 - i * 0.2], [3.7, 0.02, 1.9 - i * 0.1], [4.6, 0.03, 2.3]], 0.05, [C.red, '#5d7486', dark, C.yellow][i])
}

/** Portfolio, and the city of real repos: a building site. */
export function site(parent) {
  const g = group(parent, 0, 0.08, -2.8), floor = '#cfd5d7', beam = M('#b9c2c7', 0.8)
  box(g, 8, 0.2, 6, '#c9c0b0')
  for (let f = 0; f < 4; f++) {
    const w = f < 3 ? 5.2 : 2.8, x = f < 3 ? -0.6 : -1.8
    box(g, w, 0.22, 4.2, floor, x, 0.2 + f * 1.75, -0.3)
    if (f < 3) for (const cx of [-3, -0.6, 1.8]) for (const cz of [-2.2, 1.6]) box(g, 0.28, 1.6, 0.28, beam, cx, 0.4 + f * 1.75, cz)
    if (f === 3) for (const cx of [-3, -0.6]) for (const cz of [-2.2, 1.6]) { box(g, 0.24, 0.7, 0.24, beam, cx, 5.6, cz); for (const e of [-0.07, 0.07]) cyl(g, 0.02, 0.8, '#9c5a3c', cx + e, 6.6, cz) }
  }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5 - (i % 3); j++) box(g, 0.52, 0.2, 0.2, '#a9b0b2', -2.8 + i * 0.55, 0.42 + j * 0.21, 1.62, 0.02)
  // scaffolding, and the banner on it
  for (let i = 0; i < 5; i++) for (const z of [2.25, 2.75]) cyl(g, 0.035, 5.6, '#7b878e', -3.1 + i * 1.25, 3, z, 0, 0, 0.035, 8)
  for (let f = 1; f < 4; f++) { box(g, 5.2, 0.06, 0.6, '#c49a6c', -0.6, f * 1.7, 2.5, 0.01); for (const z of [2.25, 2.75]) cyl(g, 0.03, 5.2, '#7b878e', -0.6, f * 1.7 + 0.7, z, 0, Math.PI / 2, 0.03, 8) }
  sign(g, ['PORTFOLIO', 'UNDER CONSTRUCTION'], 4.4, 1.45, { bg: C.red, fg: C.paper, x: -0.6, y: 2.72, z: 2.82, font: '900 100px Archivo', pad: 0.12 })
  person(g, -2.2, 2.5, { ry: 2.8, shirt: C.yellow, y: 3.45 }); person(g, 0.6, 2.5, { ry: 0.6, shirt: C.yellow, y: 3.45 }); person(g, -1.6, 0.4, { ry: 0.6, shirt: C.yellow, y: 5.66 })
  // the crane
  const crane = group(g, 3, 0, -1.2), mast = M(C.yellow, 0.5)
  box(crane, 1.3, 0.4, 1.3, C.concrete)
  const truss = (p, length) => {
    for (const a of [-0.28, 0.28]) for (const b of [-0.28, 0.28]) box(p, 0.07, length, 0.07, mast, a, 0, b, 0.01)
    for (let i = 0; i < length / 0.56 - 1; i++) for (const s of [-1, 1]) { box(p, 0.045, 0.76, 0.045, mast, 0, i * 0.56, s * 0.28, 0.005, 0, (i % 2 ? 1 : -1) * 0.78); box(p, 0.045, 0.76, 0.045, mast, s * 0.28, i * 0.56, 0, 0.005, 0, 0, (i % 2 ? 1 : -1) * 0.78) }
  }
  truss(group(crane, 0, 0.4, 0), 8.6)
  const jib = group(crane, 0, 9.1, 0, 0.5); box(jib, 0.7, 0.75, 0.7, mast, 0.35, -0.2, 0.3); box(jib, 0.5, 0.4, 0.05, glass, 0.4, 0, 0.66)
  const arm = group(jib, 2.2, 0.75, 0); arm.rotation.z = Math.PI / 2; truss(arm, 8)
  box(jib, 0.8, 0.8, 0.7, C.concrete, 1.8, 0.1, 0); cyl(jib, 0.03, 1.4, mast, 0, 1.5, 0)
  tube(jib, [[0, 2.2, 0], [-2, 1.6, 0], [-4.4, 1, 0]], 0.02, dark); tube(jib, [[0, 2.2, 0], [1, 1.7, 0], [1.9, 1, 0]], 0.02, dark)
  cyl(jib, 0.018, 2.4, dark, -4.4, -0.5, 0, 0, 0, 0.018, 6); box(jib, 1.3, 0.5, 0.5, C.red, -4.4, -2.1, 0)
  // the yard
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) cyl(g, 0.2, 2, '#9fabb1', 3 + (j + i / 2) * 0.42, 0.4 + i * 0.36, 1.9, Math.PI / 2)
  add(g, new T.ConeGeometry(0.75, 0.7, 20), '#c8b896', 1.6, 0.5, 3.3)
  for (let i = 0; i < 5; i++) { const x = -3.4 + i * 1.7; box(g, 1.2, 0.42, 0.08, i % 2 ? C.paper : C.red, x, 0.42, 3.75, 0.02); for (const e of [-0.45, 0.45]) box(g, 0.07, 0.6, 0.3, dark, x + e, 0, 3.75, 0.01) }
}

/** Investigate: one small lab, taped off. */
export function lab(parent) {
  const g = group(parent, 0, 0.08, -2.3)
  box(g, 6.2, 3.1, 4.4, C.wall, 0, 0, 0, 0.05); box(g, 6.5, 0.24, 4.8, '#3b444c', 0, 3.1, 0); box(g, 1.2, 0.5, 1, '#aab4ba', 1.4, 3.34, -0.8)
  const warm = glow('#f3d36b', 0.55)
  for (const x of [-2, 2]) { windows(group(g, x, 0, 2.2), 1, 1, 1.3, 1.15, 1, 1, 0, 1, { pane: warm }); for (let i = 0; i < 6; i++) box(g, 1.3, 0.05, 0.04, '#e9e3cf', x, 1.12 + i * 0.18, 2.29, 0.005) }
  windows(group(g, 3.1, 0, 0, Math.PI / 2), 2, 1, 1, 1.15, 3.8, 1, 0, 1, { pane: warm })
  box(g, 1.15, 1.95, 0.1, '#3b444c', 0, 0, 2.2, 0.02); ball(g, 0.05, chrome, 0.42, 0.95, 2.28)
  box(g, 4.1, 0.66, 0.12, C.yellow, 0, 2.32, 2.24, 0.02); sign(g, 'INVESTIGATE', 3.9, 0.5, { bg: C.yellow, fg: '#15120a', y: 2.65, z: 2.31, font: '900 100px Archivo' })
  const posts = [[-3.4, 3.6], [-1.1, 3.75], [1.1, 3.75], [3.4, 3.6]]
  for (const [x, z] of posts) { cyl(g, 0.035, 1.1, dark, x, 0.55, z); cyl(g, 0.16, 0.06, dark, x, 0.03, z) }
  for (const y of [0.92, 0.6]) for (let i = 0; i < 3; i++) { const [ax, az] = posts[i], [bx, bz] = posts[i + 1], w = Math.hypot(bx - ax, bz - az); sign(g, 'DO NOT CROSS', w, 0.17, { bg: C.yellow, fg: '#15120a', x: (ax + bx) / 2, y, z: (az + bz) / 2 + 0.01, ry: -Math.atan2(bz - az, bx - ax), pad: 0.08 }).material.side = T.DoubleSide }
  // evidence on the pavement
  ;[[-2.2, 2.9, 1], [0.7, 3.1, 2], [2.4, 2.8, 3]].forEach(([x, z, n]) => { const m = group(g, x, 0, z); for (const s of [-1, 1]) box(m, 0.36, 0.42, 0.03, M(C.yellow, 0.5), 0, 0, s * 0.1, 0.01, 0, 0, s * -0.24); sign(m, String(n), 0.26, 0.3, { bg: C.yellow, fg: '#15120a', y: 0.2, z: 0.14, rx: -0.24, font: '900 100px Archivo' }) })
  box(g, 0.44, 0.03, 0.3, dark, -1.7, 0, 3.1, 0.01); box(g, 0.2, 0.05, 0.34, '#46515a', 1.2, 0, 2.9, 0.02)
  person(g, -0.75, 3, { ry: -0.5, shirt: C.paper, legs: C.paper }); person(g, 4.2, 4.2, { ry: -2.4, shirt: C.navy, legs: C.navy })
}

/** Tools: a sari-sari store. */
export function sariSari(parent) {
  const g = group(parent, 0, 0.08, -2)
  box(g, 6, 3.1, 4, C.cool, 0, 0, 0, 0.04); box(g, 6.2, 0.16, 4.2, '#f4f5f4', 0, 3.1, 0)
  box(g, 5, 1.5, 0.1, '#2a3036', 0, 0.95, 1.98, 0.02)
  const goods = [C.red, '#e9ebea', '#5d7486', '#d3b36b', '#5f8156', '#8fb0c6']
  for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) box(g, 0.21, 0.27, 0.05, goods[(i * 2 + j * 3) % 6], -2.32 + i * 0.29, 2.08 - j * 0.33, 2.05 + j * 0.025, 0.02)
  for (let i = 0; i < 6; i++) { cyl(g, 0.11, 0.3, M(goods[i], 0.2, 0.1), -2.1 + i * 0.36, 1.12, 2.3); cyl(g, 0.12, 0.05, C.red, -2.1 + i * 0.36, 1.29, 2.3) }
  for (let i = 0; i < 14; i++) box(g, 0.43, 0.05, 1.5, i % 2 ? '#f4f5f4' : red, -2.8 + i * 0.43, 2.44, 2.62, 0.01, 0, 0, 0.3)
  box(g, 5.2, 0.12, 0.7, C.wood, 0, 0.88, 2.2, 0.02)
  box(g, 5.2, 1.05, 0.12, C.paper, 0, 3.2, 1.9, 0.03); sign(g, 'TOOLS', 4.8, 0.9, { bg: C.paper, fg: C.red, y: 3.73, z: 1.97, font: '900 100px Archivo' })
  // giant tools on the roof
  const wrench = group(g, 1.4, 3.3, 0.2); wrench.rotation.set(0, 0.2, -0.5); box(wrench, 0.4, 2.3, 0.2, steel, 0, 0.3, 0, 0.08); const jaw = add(wrench, new T.TorusGeometry(0.42, 0.17, 12, 28, 4.4), steel, 0, 2.95, 0, 0, 0, 2.5); jaw.scale.z = 0.8
  // and a closing tag
  const stroke = (ax, ay, bx, by) => { const b = group(g, (ax + bx) / 2, 3.45 + (ay + by) / 2, 0.3); b.rotation.z = Math.atan2(by - ay, bx - ax); const l = Math.hypot(bx - ax, by - ay) + 0.22; box(b, l, 0.26, 0.26, M(C.navy, 0.5), 0, -0.13, 0, 0.06) }
  stroke(-1.95, 1.5, -2.7, 0.85); stroke(-2.7, 0.85, -1.95, 0.2); stroke(-1.55, 0.05, -1.05, 1.65); stroke(-0.65, 1.5, 0.1, 0.85); stroke(0.1, 0.85, -0.65, 0.2)
  // the street side
  box(g, 1.1, 1.75, 0.8, M('#e9ebea', 0.3), 3.75, 0, 1.5, 0.06); box(g, 0.94, 1.3, 0.05, M('#8fb0c6', 0.1, 0.2), 3.75, 0.36, 1.91, 0.02); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) cyl(g, 0.08, 0.3, goods[(i + j) % 6], 3.42 + i * 0.22, 0.6 + j * 0.42, 1.95)
  box(g, 2, 0.1, 0.45, C.wood, -1.7, 0.45, 3.2, 0.02); for (const x of [-2.5, -0.9]) box(g, 0.08, 0.45, 0.4, dark, x, 0, 3.2, 0.01)
  person(g, -2.1, 3.15, { shirt: '#7d9c69', seated: true, y: 0.06 }); person(g, 0.7, 2.95, { ry: Math.PI, shirt: C.red, legs: C.navy, bag: C.paper, y: 0 })
  for (let i = 0; i < 3; i++) { box(g, 0.6, 0.34, 0.42, [C.red, '#5d7486', C.red][i], 2.5, 0.36 * i, 2.7, 0.03); for (let k = 0; k < 4; k++) box(g, 0.08, 0.2, 0.01, C.paper, 2.29 + k * 0.14, 0.07 + 0.36 * i, 2.92, 0.002) }
}

/** The archive: the library, with books for walls. */
export function library(parent) {
  const g = group(parent, 0, 0.08, -2.6)
  box(g, 8.4, 0.4, 5.6, C.concrete); box(g, 7.6, 4.4, 4.4, C.wall, 0, 0.4, -0.3, 0.04)
  for (let i = 0; i < 6; i++) cyl(g, 0.2, 3.3, '#f8f9f8', -3.25 + i * 1.3, 2.05, 2.25, 0, 0, 0.17)
  box(g, 8.1, 0.7, 5.4, '#f4f5f4', 0, 3.7, 0); sign(g, 'ARCHIVE', 3.4, 0.56, { bg: 'none', fg: C.ink, y: 4.06, z: 2.72, font: '900 100px Archivo' })
  slab(g, [[-4.25, 0], [4.25, 0], [0, 1.35]], 5.6, '#e6eaeb', 0, 4.4, -2.8); slab(g, [[-3.4, 0], [3.4, 0], [0, 1.02]], 0.06, C.pale, 0, 4.52, 2.8)
  for (const x of [-2.6, 2.6]) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) box(g, 0.21, 0.72 - ((i + j) % 3) * 0.08, 0.1, ['#4a7596', C.paper, C.red, C.navy, '#d3b36b', '#7d9c69'][(i * 5 + j) % 6], x - 0.8 + i * 0.23, 0.65 + j * 0.92, 1.93, 0.01)
  box(g, 1.5, 2.3, 0.1, C.navy, 0, 0.4, 1.92, 0.02); box(g, 0.03, 2.2, 0.14, C.yellow, 0, 0.45, 1.93, 0.005)
  windows(group(g, 3.8, 0, -0.3, Math.PI / 2), 3, 1, 0.8, 2, 4, 1, 0, 1.2)
  for (let i = 0; i < 4; i++) box(g, 5.6, 0.1, 0.36, '#c5cacb', 0, 0.3 - i * 0.1, 2.95 + i * 0.34, 0.01)
  person(g, -1.8, 3.3, { ry: 1.2, shirt: '#4a7596', bag: C.red, y: 0.2 }); person(g, 1.9, 3.1, { shirt: C.paper, seated: true, y: 0.32 }); box(g, 0.3, 0.05, 0.24, C.red, 1.9, 0.98, 3.42, 0.01)
  box(g, 0.9, 1.3, 0.7, C.navy, 5, 0, 3, 0.06); box(g, 0.6, 0.08, 0.05, C.paper, 5, 0.98, 3.36, 0.01); sign(g, 'RETURNS', 0.8, 0.2, { bg: C.navy, fg: '#fff', x: 5, y: 0.7, z: 3.36 })
}

export function university(parent) {
  const g = group(parent, 0, 0.08, -3)
  box(g, 11, 0.3, 6.2, C.concrete); box(g, 10.4, 7, 4.8, '#dfe4e6', 0, 0.3, -0.3, 0.05); box(g, 3.2, 8, 5.5, C.wall, 0, 0.3, -0.1, 0.05); box(g, 10.7, 0.25, 5.1, C.pale, 0, 7.3, -0.3); box(g, 3.5, 0.2, 5.8, C.pale, 0, 8.3, -0.1)
  for (const x of [-3.4, 3.4]) windows(group(g, x, 0, 2.1), 3, 4, 0.85, 0.95, 3.4, 6.4, 0, 1.1, { lit: 6 })
  windows(group(g, 5.2, 0, -0.3, Math.PI / 2), 4, 4, 0.8, 0.95, 4.6, 6.4, 0, 1.1, { lit: 7 })
  box(g, 1.9, 2.3, 0.1, glass, 0, 0.3, 2.66, 0.02); box(g, 0.05, 2.3, 0.14, '#f4f5f4', 0, 0.3, 2.66, 0.01); box(g, 2.6, 0.16, 1.1, C.navy, 0, 2.8, 3.1)
  for (let i = 0; i < 3; i++) box(g, 0.22, 3.6, 0.3, C.navy, -0.8 + i * 0.8, 3.4, 2.62, 0.03)
  box(g, 9.4, 0.86, 0.16, C.navy, 0, 7.2, 2.74, 0.03); sign(g, 'NATIONAL UNIVERSITY', 9, 0.64, { bg: C.navy, fg: C.yellow, y: 7.63, z: 2.83, font: '900 100px Archivo' })
  for (let i = 0; i < 3; i++) box(g, 3, 0.1, 0.36, '#c5cacb', 0, 0.2 - i * 0.1, 3.2 + i * 0.34, 0.01)
  ;[[-2.6, 4, 1.4, '#4a7596', C.red], [-1.9, 4.1, -1.4, C.paper, C.navy], [1.2, 4.3, 2.9, C.yellow, C.navy], [3.2, 3.9, 0.3, C.paper, '#5f8156'], [3.8, 4, -0.8, '#7f9cb3', dark]].forEach(([x, z, ry, shirt, bag]) => person(g, x, z, { ry, shirt, bag, y: 0 }))
  flag(g, -5.9, 3.2)
}

/** The hackathon, held by a power company: pylons, a transformer yard and a stage. */
export function hackathon(parent) {
  const g = group(parent, 0, 0.08, -3), metal = M('#a9b4ba', 0.5, 0.5)
  box(g, 9.4, 0.12, 6.4, '#c6cbca')
  const pylon = (x, z, h) => {
    const p = group(g, x, 0.1, z)
    for (const a of [-1, 1]) for (const b of [-1, 1]) tube(p, [[a * 0.8, 0, b * 0.8], [a * 0.25, h * 0.6, b * 0.25], [a * 0.12, h, b * 0.12]], 0.05, metal, 12)
    for (let i = 0; i < 7; i++) { const y = i * h / 8, r = 0.8 - Math.min(1, y / (h * 0.6)) * 0.55; for (const s of [-1, 1]) { box(p, r * 2.3, 0.05, 0.05, metal, 0, y + 0.3, s * r, 0.01, 0, s * (i % 2 ? 0.5 : -0.5)); box(p, 0.05, 0.05, r * 2.3, metal, s * r, y + 0.3, 0, 0.01, 0, 0, s * (i % 2 ? 0.5 : -0.5)) } }
    for (const y of [h * 0.68, h * 0.86]) { box(p, 3.4, 0.09, 0.16, metal, 0, y, 0, 0.01); for (const s of [-1.6, -0.9, 0.9, 1.6]) for (let i = 0; i < 3; i++) cyl(p, 0.08, 0.05, '#8a5a44', s, y - 0.1 - i * 0.1, 0) }
  }
  pylon(-3, -1.6, 8.6); pylon(2.8, -2, 7.4)
  for (const s of [-1.6, -0.9, 0.9, 1.6]) for (const [a, b] of [[5.55, 4.7], [7.1, 6]]) tube(g, [[-3 + s, a, -1.6], [0, (a + b) / 2 - 0.8, -1.8], [2.8 + s, b, -2]], 0.018, dark)
  for (const x of [-1, 1.2]) { const t = group(g, x, 0.1, -1.2); box(t, 1.3, 1.4, 1, '#8fa0a8', 0, 0.1, 0, 0.05); for (let i = 0; i < 7; i++) box(t, 0.06, 1.1, 1.2, '#7d8f98', -0.5 + i * 0.17, 0.2, 0, 0.01); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) cyl(t, 0.1 - k * 0.012, 0.07, '#8a5a44', -0.4 + i * 0.4, 1.56 + k * 0.1, 0) }
  // the stage
  box(g, 6.4, 0.5, 2.3, C.navy, 0, 0.1, 1.5, 0.04); for (const x of [-3, 3]) { box(g, 0.14, 3.2, 0.14, dark, x, 0.6, 0.6); box(g, 0.5, 1.1, 0.4, dark, x, 0.6, 2) } box(g, 6.2, 0.14, 0.14, dark, 0, 3.7, 0.6)
  box(g, 5.6, 2.3, 0.1, C.paper, 0, 1.3, 0.62, 0.02); sign(g, ['HACKATHON', '2025'], 5.2, 2, { bg: C.paper, fg: C.red, y: 2.45, z: 0.69, font: '900 100px Archivo', pad: 0.08 })
  person(g, -0.5, 1.7, { shirt: C.paper, ry: 0.2, y: 0.6 }); person(g, 0.4, 1.8, { shirt: C.red, legs: C.navy, ry: -0.2, y: 0.6 })
  for (let i = 0; i < 7; i++) person(g, -2.4 + i * 0.8, 3.5 + (i % 2) * 0.55, { ry: Math.PI + (i - 3) * -0.12, shirt: [C.paper, '#7f9cb3', C.yellow, '#4a7596', C.paper, C.red, '#7d9c69'][i], y: 0 })
}

/** Alorica: an office tower for a support team. */
export function office(parent) {
  const g = group(parent, 0, 0.08, -2.6)
  box(g, 6.6, 0.3, 5.4, C.concrete); box(g, 6, 9.4, 4.6, M('#8aa1b0', 0.18, 0.35), 0, 0.3, 0, 0.06)
  for (let j = 0; j <= 7; j++) box(g, 6.12, 0.2, 4.72, '#f4f5f4', 0, 0.3 + j * 1.32, 0, 0.02)
  for (let i = 0; i < 7; i++) box(g, 0.08, 9.4, 4.7, '#f4f5f4', -2.94 + i * 0.98, 0.3, 0, 0.01); for (let i = 0; i < 6; i++) box(g, 6.1, 9.4, 0.08, '#f4f5f4', 0, 0.3, -2.2 + i * 0.88, 0.01)
  ;[[1, 2], [4, 1], [2, 4], [5, 5], [0, 5], [3, 3]].forEach(([i, j]) => box(g, 0.88, 1.1, 0.04, glow('#f1d9a0', 0.4), -2.45 + i * 0.98, 0.52 + j * 1.32, 2.31, 0.01))
  box(g, 2.4, 1.24, 0.1, '#33424d', 0, 0.3, 2.34, 0.02); box(g, 3, 0.14, 1, C.red, 0, 1.62, 2.7)
  box(g, 5, 0.8, 0.14, C.paper, 0, 8.5, 2.44, 0.03); sign(g, 'SUPPORT CENTER', 4.7, 0.6, { bg: C.paper, fg: C.ink, y: 8.9, z: 2.52, font: '900 100px Archivo' })
  // a headset on the roof
  const h = group(g, 0, 10, 0.2, 0.25); add(h, new T.TorusGeometry(1.15, 0.13, 12, 40, Math.PI), M(C.red, 0.4), 0, 0.75, 0); for (const s of [-1, 1]) { cyl(h, 0.48, 0.42, dark, s * 1.12, 0.55, 0, 0, Math.PI / 2); cyl(h, 0.36, 0.5, M(C.red, 0.4), s * 1.12, 0.55, 0, 0, Math.PI / 2) } tube(h, [[-1.2, 0.3, 0.2], [-1, -0.05, 0.8], [-0.4, 0.02, 1.15]], 0.06, dark); ball(h, 0.14, dark, -0.35, 0.03, 1.17)
  person(g, -1.5, 3.4, { ry: 0.4, shirt: C.paper, bag: C.navy, y: 0 }); person(g, 1.7, 3.6, { ry: 2.6, shirt: '#7f9cb3', y: 0 })
}

/** Notes: a newsstand. */
export function newsstand(parent) {
  const g = group(parent, 0, 0.08, -1.4), wood = C.wood
  box(g, 4.4, 0.2, 2.8, C.concrete); box(g, 4, 2.6, 1.9, '#33505f', 0, 0.2, -0.3, 0.05); box(g, 3.5, 1.5, 0.1, '#22343f', 0, 0.95, 0.66, 0.02)
  const paper = (g2, w, h) => { g2.fillStyle = '#f8f8f4'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#1c2126'; g2.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.12); g2.fillStyle = '#9aa5ab'; g2.fillRect(w * 0.08, h * 0.24, w * 0.5, h * 0.3); for (let i = 0; i < 6; i++) g2.fillRect(w * 0.08, h * (0.6 + i * 0.06), w * 0.84, h * 0.025) }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) sign(g, '', 0.46, 0.6, { draw: paper, x: -1.4 + i * 0.56, y: 1.95 - j * 0.68, z: 0.73 + j * 0.04 })
  box(g, 4, 0.12, 0.9, wood, 0, 0.85, 0.95, 0.02); for (let i = 0; i < 5; i++) box(g, 0.5, 0.1 + (i % 3) * 0.07, 0.62, C.paper, -1.5 + i * 0.75, 0.97, 0.98, 0.01)
  for (let i = 0; i < 11; i++) box(g, 0.4, 0.05, 1.4, i % 2 ? '#f4f5f4' : red, -2 + i * 0.4, 2.62, 1.15, 0.01, 0, 0, 0.28)
  box(g, 4.4, 0.14, 2.3, '#f4f5f4', 0, 2.8, -0.3); box(g, 3.4, 0.9, 0.12, C.paper, 0, 2.94, 0.7, 0.03); sign(g, 'NOTES', 3.1, 0.76, { bg: C.paper, fg: C.red, y: 3.39, z: 0.77, font: '900 100px Archivo' })
  person(g, 0.7, 2.3, { ry: Math.PI + 0.2, shirt: '#4a7596', bag: C.red, y: 0 }); person(g, -1.3, 2.4, { ry: 0.5, shirt: C.paper, y: 0 }); box(g, 0.5, 0.4, 0.02, C.paper, -1.15, 1, 2.66, 0.005, 0.5)
}

/** Contact: the post office by the bay. */
export function post(parent) {
  const g = group(parent, 0, 0.08, -2.4)
  box(g, 6.6, 0.3, 5, C.concrete); box(g, 6, 3.2, 4, C.wall, 0, 0.3, 0, 0.04); box(g, 6.4, 0.3, 4.5, C.red, 0, 3.5, 0, 0.04); box(g, 2, 1.2, 1.6, C.wall, 0, 3.8, 0.4); box(g, 2.2, 0.16, 1.8, C.red, 0, 5, 0.4)
  cyl(g, 0.42, 0.06, C.paper, 0, 4.4, 1.22, Math.PI / 2); box(g, 0.05, 0.3, 0.03, dark, 0, 4.4, 1.26, 0.005); box(g, 0.24, 0.05, 0.03, dark, 0.1, 4.38, 1.26, 0.005)
  for (const x of [-2, 2]) windows(group(g, x, 0, 2), 1, 1, 1.2, 1.3, 1, 1, 0, 1.3); windows(group(g, 3, 0, 0, Math.PI / 2), 2, 1, 1, 1.3, 3.6, 1, 0, 1.3)
  box(g, 1.3, 2.1, 0.1, C.red, 0, 0.3, 2, 0.02); box(g, 0.9, 1.1, 0.12, glass, 0, 1.1, 2.01, 0.02)
  sign(g, 'CONTACT', 3.6, 0.6, { bg: 'none', fg: C.red, y: 3.1, z: 2.02, font: '900 100px Archivo' })
  // the letter box, as big as it should be
  const m = group(g, 4.7, 0, 2.6, 0.2); box(m, 0.24, 1.1, 0.24, dark, 0, 0, 0); box(m, 1.5, 0.75, 2, M(C.red, 0.4), 0, 1.1, 0, 0.05); const lid = cyl(m, 0.75, 2, M(C.red, 0.4), 0, 1.84, 0, Math.PI / 2); lid.scale.set(1, 1, 0.9); box(m, 0.9, 0.12, 0.05, dark, 0, 1.75, 1.01, 0.01); box(m, 0.06, 0.9, 0.12, C.paper, 0.79, 1.6, 0.3, 0.01); box(m, 0.06, 0.26, 0.5, C.paper, 0.79, 2.3, 0.14, 0.01)
  const letter = group(m, -0.1, 1.68, 1.25, 0); letter.rotation.z = 0.18; box(letter, 0.8, 0.5, 0.03, C.paper, 0, 0, 0, 0.01); slab(letter, [[-0.38, 0.48], [0.38, 0.48], [0, 0.2]], 0.01, '#d5dbde', 0, 0, 0.016)
  person(g, 3.6, 3.6, { ry: 1.3, shirt: C.paper, bag: C.navy, y: 0 })
}
