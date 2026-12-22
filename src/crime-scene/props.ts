// The devices and the police kit in the Investigate scene that no downloaded model covers: built from simple shapes,
// with their labels and screens drawn on a canvas. Sizes are in metres, small things a little larger than life.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

export const TAPE = 0xffcf0d
const LABEL_FONT = '"Arial Narrow", Arial, sans-serif'

type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void

export function drawn(width: number, height: number, draw: Draw) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext("2d")!, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const plastic = (color: number, roughness = 0.55) => new THREE.MeshStandardMaterial({ color, roughness })
const metal = (color: number, roughness = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.9 })
const led = (color: number) => new THREE.MeshBasicMaterial({ color, toneMapped: false })

function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

const box = (w: number, h: number, d: number, radius = 0.003) => new RoundedBoxGeometry(w, h, d, 2, radius)

export function cable(points: [number, number, number][], color = 0x101216, radius = 0.004) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 10, radius, 7), plastic(color, 0.6))
  mesh.castShadow = true
  return mesh
}

/** A folded evidence tent of yellow plastic: its number on both faces, a centimetre scale along the foot. */
export function evidenceMarker(number: number) {
  const group = new THREE.Group()
  const face = drawn(200, 260, (c, w, h) => {
    c.fillStyle = "#f2c200"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#14110a"
    c.font = `900 196px "Arial Black", Arial, sans-serif`
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.fillText(String(number), w / 2, h * 0.45)
    for (let i = 0; i < 20; i++) c.fillRect(i * 10, h - 26, i % 2 ? 0 : 10, 9)
    c.fillRect(0, h - 15, w, 2)
  })
  const material = new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.46 })
  const edge = plastic(0xd9ad00, 0.5)
  const leaf = new THREE.BoxGeometry(0.1, 0.13, 0.0022)
  for (const side of [0, 1]) {
    const sheet = new THREE.Mesh(leaf, [edge, edge, edge, edge, material, edge])
    sheet.castShadow = sheet.receiveShadow = true
    sheet.rotation.order = "YXZ"
    sheet.rotation.set(-0.36, side * Math.PI, 0)
    sheet.position.set(0, 0.0612, side ? -0.0225 : 0.0225)
    group.add(sheet)
  }
  add(group, new THREE.CylinderGeometry(0.0022, 0.0022, 0.1, 8), edge, 0, 0.1222, 0).rotation.z = Math.PI / 2
  return { group, material }
}

/** A plain home router: vents, a maker's sticker, hinged flat antennas. Its back faces -z. */
export function router() {
  const group = new THREE.Group()
  const shell = plastic(0x17181b, 0.62)
  add(group, box(0.235, 0.028, 0.145, 0.009), shell, 0, 0.018, 0)
  const vents = drawn(512, 316, (c, w, h) => {
    c.fillStyle = "#1a1b1e"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#060607"
    for (let row = 0; row < 7; row++) for (let i = 0; i < 26; i++) { c.beginPath(); c.roundRect(28 + i * 17.7, 26 + row * 22, 9, 15, 4); c.fill() }
    c.fillStyle = "#c9c9c4"
    c.fillRect(w - 142, h - 104, 112, 74)
    c.fillStyle = "#33343a"
    for (let i = 0; i < 34; i++) c.fillRect(w - 134 + i * 2.9, h - 60, 1 + ((i * 7) % 3) * 0.7, 22)
    for (const y of [94, 84, 74]) c.fillRect(w - 134, h - y, 60 + (y % 5) * 8, 4)
  })
  const top = add(group, new THREE.PlaneGeometry(0.217, 0.127), new THREE.MeshStandardMaterial({ map: vents, roughness: 0.66 }), 0, 0.0323, 0)
  top.rotation.x = -Math.PI / 2
  top.castShadow = false
  for (const x of [-0.09, 0.09]) for (const z of [-0.05, 0.05]) add(group, new THREE.CylinderGeometry(0.007, 0.007, 0.005, 12), plastic(0x08080a, 0.9), x, 0.0025, z)
  for (const [x, lean, back] of [[-0.098, 0.16, -0.12], [0.012, -0.05, -0.3], [0.098, -0.24, -0.08]]) {
    const joint = new THREE.Group()
    joint.position.set(x, 0.022, -0.078)
    joint.rotation.set(back, 0, lean)
    add(joint, new THREE.CylinderGeometry(0.0062, 0.0062, 0.016, 14), shell).rotation.x = Math.PI / 2
    add(joint, box(0.0165, 0.155, 0.0078, 0.0036), shell, 0, 0.084, 0)
    group.add(joint)
  }
  const lights = [-0.074, -0.056, -0.038, -0.02, -0.002].map((x, i) => add(group, new THREE.BoxGeometry(0.005, 0.0022, 0.001), led(i === 0 ? 0xffa23a : 0x63f59a), x, 0.02, 0.0728))
  return { group, lights }
}

/** A sheet of paper with a few printed lines on it. `seed` changes what is on it. */
export function paper(seed: number) {
  const print = drawn(210, 297, (c, w, h) => {
    c.fillStyle = "#e9e6dc"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#5b5a58"
    c.fillRect(22, 26, 70 + (seed * 31) % 60, 7)
    for (let y = 50, i = seed; y < h - 34; y += 8.5, i++) if (i % 7) c.fillRect(22, y, (w - 44) * (0.55 + ((i * 37) % 45) / 100), 2.4)
  })
  const sheet = new THREE.PlaneGeometry(0.21, 0.297, 8, 10)
  const at = sheet.attributes.position
  // No sheet lies perfectly flat: one corner always lifts a little.
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.022 * Math.max(0, (at.getX(i) * (seed % 2 ? 1 : -1)) / 0.21 + at.getY(i) / 0.297 - 0.45) ** 1.6)
  sheet.computeVertexNormals()
  const group = new THREE.Group()
  add(group, sheet, new THREE.MeshStandardMaterial({ map: print, roughness: 0.92, side: THREE.DoubleSide })).rotation.x = -Math.PI / 2
  return group
}

/** A power strip with two things plugged into it. */
export function powerStrip() {
  const group = new THREE.Group()
  const white = plastic(0xb9b6ab, 0.6)
  add(group, box(0.32, 0.034, 0.055, 0.007), white, 0, 0.017, 0)
  for (let i = 0; i < 5; i++) add(group, new THREE.CylinderGeometry(0.019, 0.019, 0.001, 20), plastic(0x8d8a80, 0.8), -0.12 + i * 0.056, 0.0342, 0)
  add(group, new THREE.BoxGeometry(0.018, 0.003, 0.024), new THREE.MeshStandardMaterial({ color: 0x6b1510, emissive: 0xff3a1c, emissiveIntensity: 0.7 }), 0.142, 0.0345, 0)
  for (const i of [0, 2]) add(group, box(0.034, 0.036, 0.034, 0.006), plastic(0x141416, 0.6), -0.12 + i * 0.056, 0.052, 0)
  return group
}

/** The soft dark patch where something meets the surface it stands on. Without it things look as if they hover. */
let patch: THREE.Texture | undefined
export function contactShadow(width: number, depth: number, strength = 0.7) {
  patch ??= drawn(64, 64, (c, w, h) => {
    const image = c.createImageData(w, h)
    const fall = (t: number) => { const d = Math.max(0, (Math.abs(t - 0.5) * 2 - 0.6) / 0.4); return (1 - d) ** 2 * (1 + 2 * d) }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) image.data[(y * w + x) * 4 + 3] = 255 * fall((x + 0.5) / w) * fall((y + 0.5) / h)
    c.putImageData(image, 0, 0)
  })
  const spread = Math.min(width, depth) * 0.22 + 0.014
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width + spread, depth + spread),
    new THREE.MeshBasicMaterial({ map: patch, color: 0x000000, transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

/** A hard drive with its lid off, wired through a write blocker so nothing on it can change. */
export function hardDrive() {
  const group = new THREE.Group()
  const drive = new THREE.Group()
  add(drive, box(0.118, 0.022, 0.164, 0.004), metal(0x8b9099, 0.42), 0, 0.011, 0)
  add(drive, box(0.106, 0.004, 0.152, 0.002), metal(0x23262c, 0.5), 0, 0.022, 0)
  add(drive, new THREE.CylinderGeometry(0.047, 0.047, 0.003, 64), metal(0xb9c0cc, 0.2), 0, 0.027, -0.022)
  // The mirror finish of a platter: streaks of light and colour fanning out from the hub.
  const mirror = drawn(256, 256, (c, w, h) => {
    const fan = c.createConicGradient(0.4, w / 2, h / 2)
    const stops = ["#20242e", "#dfe6f5", "#4b5166", "#8f86c9", "#23262f", "#f4f7ff", "#59607a", "#7fb1c4", "#20242e"]
    stops.forEach((color, i) => fan.addColorStop(i / (stops.length - 1), color))
    c.fillStyle = fan
    c.fillRect(0, 0, w, h)
  })
  const face = add(drive, new THREE.CircleGeometry(0.0465, 64), new THREE.MeshStandardMaterial({ map: mirror, roughness: 0.3 }), 0, 0.0288, -0.022)
  face.rotation.x = -Math.PI / 2
  add(drive, new THREE.CylinderGeometry(0.014, 0.014, 0.006, 32), metal(0x9aa0aa, 0.3), 0, 0.029, -0.022)
  const arm = new THREE.Shape()
  arm.moveTo(-0.009, 0)
  arm.lineTo(-0.0022, 0.066)
  arm.lineTo(0.0022, 0.066)
  arm.lineTo(0.009, 0)
  arm.closePath()
  const head = add(drive, new THREE.ExtrudeGeometry(arm, { depth: 0.0025, bevelEnabled: false }), metal(0xc8a04a, 0.3), 0.034, 0.0315, 0.05)
  head.rotation.set(-Math.PI / 2, 0, 0.42)
  add(drive, new THREE.CylinderGeometry(0.012, 0.012, 0.008, 24), metal(0x6d727b), 0.034, 0.029, 0.05)
  for (const x of [-0.05, 0.05]) for (const z of [-0.073, 0.073]) add(drive, new THREE.CylinderGeometry(0.003, 0.003, 0.002, 12), metal(0xd0d4da), x, 0.0245, z)
  group.add(drive)
  const under = contactShadow(0.118, 0.164)
  under.position.y = 0.0015
  drive.add(under)

  const blocker = new THREE.Group()
  blocker.position.set(0.2, 0, 0.01)
  add(blocker, box(0.13, 0.034, 0.1, 0.006), plastic(0xd8a400, 0.45), 0, 0.017, 0)
  const label = drawn(256, 196, (c, w, h) => {
    c.fillStyle = "#17181d"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#ffcf0d"
    c.font = `700 40px ${LABEL_FONT}`
    c.fillText("WRITE", 18, 56)
    c.fillText("BLOCKER", 18, 100)
    c.fillStyle = "#cfd3dc"
    c.font = `22px ${LABEL_FONT}`
    c.fillText("READ ONLY", 18, 166)
  })
  const top = add(blocker, new THREE.PlaneGeometry(0.108, 0.082), new THREE.MeshStandardMaterial({ map: label, roughness: 0.6 }), 0, 0.0346, 0)
  top.rotation.x = -Math.PI / 2
  const lights = [0.02, 0.034, 0.048].map((x, i) => add(blocker, new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 12), led([0x59ff9c, 0x59ff9c, 0xff5b3a][i]), x, 0.0355, 0.03))
  const beneath = contactShadow(0.13, 0.1)
  beneath.position.y = 0.0015
  blocker.add(beneath)
  group.add(blocker)
  group.add(cable([[0.02, 0.012, 0.08], [0.05, 0.007, 0.13], [0.13, 0.007, 0.13], [0.17, 0.014, 0.058]], 0xb3262b, 0.0035))
  return { group, lights }
}

/** A seized phone, sealed in an evidence bag. */
export function baggedPhone() {
  const group = new THREE.Group()
  add(group, box(0.084, 0.01, 0.172, 0.0048), plastic(0x0b0c10, 0.25), 0, 0.007, 0.012)
  const display = drawn(256, 540, (c, w, h) => {
    const glow = c.createLinearGradient(0, 0, w, h)
    glow.addColorStop(0, "#2b1d6b")
    glow.addColorStop(1, "#0c1838")
    c.fillStyle = glow
    c.fillRect(0, 0, w, h)
    c.textAlign = "center"
    c.fillStyle = "#fff"
    c.font = `300 84px ${LABEL_FONT}`
    c.fillText("02:17", w / 2, 140)
    c.font = `22px ${LABEL_FONT}`
    c.fillText("Airplane mode", w / 2, 182)
    c.fillStyle = "rgba(255,255,255,.18)"
    for (const y of [270, 350]) { c.beginPath(); c.roundRect(18, y, w - 36, 64, 14); c.fill() }
    c.strokeStyle = "rgba(255,255,255,.55)"
    c.lineWidth = 1.5
    for (let i = 0; i < 11; i++) { // the crack: rays from one corner of the glass
      const angle = 0.15 + i * 0.27
      c.beginPath()
      c.moveTo(196, 452)
      c.lineTo(196 + Math.cos(angle * 2.1) * 90, 452 + Math.sin(angle * 2.1) * 80)
      c.lineTo(196 + Math.cos(angle * 2.1 + 0.2) * 240, 452 + Math.sin(angle * 2.1 + 0.2) * 210)
      c.stroke()
    }
  })
  const screen = add(group, new THREE.PlaneGeometry(0.077, 0.163), new THREE.MeshBasicMaterial({ map: display }), 0, 0.0124, 0.012)
  screen.rotation.x = -Math.PI / 2
  screen.castShadow = false

  // The bag: two sheets that swell over the phone and crumple a little towards the edges.
  const sheet = new THREE.PlaneGeometry(0.17, 0.27, 26, 40)
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    const over = Math.max(0, 1 - Math.max(Math.abs(x) / 0.075, Math.abs(y + 0.012) / 0.12))
    at.setZ(i, 0.0025 + Math.min(1, over * 4) * 0.0125 + 0.0022 * Math.sin(x * 160 + y * 55) * Math.sin(y * 120 - x * 40))
  }
  sheet.computeVertexNormals()
  const film = add(group, sheet, new THREE.MeshStandardMaterial({ color: 0xe6e8ea, transparent: true, opacity: 0.26, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), 0, 0.002, 0)
  film.rotation.x = -Math.PI / 2
  film.castShadow = false
  const seal = drawn(340, 90, (c, w, h) => {
    c.fillStyle = "#c81e2b"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#fff"
    c.font = `800 52px ${LABEL_FONT}`
    c.textAlign = "center"
    c.fillText("EVIDENCE", w / 2, 63)
  })
  const strip = add(group, new THREE.PlaneGeometry(0.17, 0.034), new THREE.MeshStandardMaterial({ map: seal, roughness: 0.45 }), 0, 0.0085, -0.112)
  strip.rotation.x = -Math.PI / 2
  strip.castShadow = false
  return { group }
}

export function usbStick() {
  const group = new THREE.Group()
  add(group, box(0.032, 0.014, 0.066, 0.005), plastic(0x23272f, 0.35), 0, 0.008, 0)
  add(group, box(0.033, 0.005, 0.03, 0.002), plastic(0x2f4c9c, 0.45), 0, 0.0128, 0.008)
  const plug = metal(0xd5dae3, 0.22)
  add(group, box(0.022, 0.009, 0.024, 0.001), plug, 0, 0.008, -0.044)
  for (const x of [-0.005, 0.005]) add(group, new THREE.BoxGeometry(0.004, 0.0004, 0.004), plastic(0x0a0b0e), x, 0.0128, -0.046)
  const light = add(group, new THREE.CylinderGeometry(0.002, 0.002, 0.002, 10), led(0x59ff9c), 0, 0.0155, 0.025)
  return { group, lights: [light] }
}

/** A desktop computer with its side off. The caller hangs the real motherboard model on `tray`. */
export function openTower() {
  const group = new THREE.Group()
  const shell = plastic(0x15171d, 0.5)
  const [w, h, d] = [0.22, 0.46, 0.46]
  add(group, box(0.006, h, d, 0.002), shell, -w / 2, h / 2, 0) // the side the board hangs on
  add(group, box(w, 0.008, d, 0.003), shell, 0, 0.012, 0)
  add(group, box(w, 0.008, d, 0.003), shell, 0, h - 0.004, 0)
  add(group, box(w, h, 0.008, 0.003), shell, 0, h / 2, -d / 2)
  add(group, box(w, h, 0.012, 0.004), shell, 0, h / 2, d / 2)
  add(group, box(w - 0.02, 0.085, 0.15, 0.003), metal(0x3a3e47, 0.5), 0, 0.062, -0.14)
  const tray = new THREE.Group()
  tray.position.set(-w / 2 + 0.02, 0.28, -0.02)
  tray.rotation.z = -Math.PI / 2
  group.add(tray)

  const fans: THREE.Object3D[] = []
  for (const y of [0.15, 0.31]) {
    const fan = new THREE.Group()
    fan.position.set(0.0, y, d / 2 - 0.022)
    add(fan, new THREE.TorusGeometry(0.062, 0.005, 10, 44), shell)
    const blades = new THREE.Group()
    add(blades, new THREE.CylinderGeometry(0.017, 0.017, 0.014, 20), shell).rotation.x = Math.PI / 2
    for (let i = 0; i < 7; i++) {
      const arm = new THREE.Group()
      arm.rotation.z = (i / 7) * Math.PI * 2
      add(arm, new THREE.BoxGeometry(0.02, 0.04, 0.002), plastic(0x2b2f3a), 0, 0.036, 0).rotation.y = 0.6
      blades.add(arm)
    }
    fan.add(blades)
    fans.push(blades)
    group.add(fan)
  }
  group.add(cable([[-0.05, 0.1, -0.1], [0.05, 0.16, -0.02], [0.03, 0.24, 0.05], [-0.07, 0.25, 0.07]], 0x8c1d22, 0.004))
  group.add(cable([[-0.02, 0.1, -0.09], [0.07, 0.2, -0.06], [0.05, 0.33, 0.02], [-0.07, 0.36, 0.04]], 0xc9a11a, 0.004))
  return { group, tray, fans }
}

/** Barrier tape hung between two points, twisting a little. */
export function barrierTape(from: THREE.Vector3, to: THREE.Vector3, sag: number, width = 0.075) {
  const length = from.distanceTo(to)
  const print = drawn(1024, 64, (c, w, h) => {
    c.fillStyle = "#eebf06"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#14110a"
    c.font = `900 40px "Arial Black", Arial, sans-serif`
    c.textBaseline = "middle"
    c.fillText("CRIME SCENE", 24, h / 2 + 2)
    c.fillText("DO NOT CROSS", 520, h / 2 + 2)
    for (const x of [390, 890]) for (let i = 0; i < 3; i++) { // slanted bars between the words
      c.beginPath()
      c.moveTo(x + i * 32, h)
      c.lineTo(x + 24 + i * 32, 0)
      c.lineTo(x + 40 + i * 32, 0)
      c.lineTo(x + 16 + i * 32, h)
      c.fill()
    }
  })
  print.wrapS = THREE.RepeatWrapping
  print.repeat.x = length / (width * 16)
  const steps = 160
  const geometry = new THREE.PlaneGeometry(1, 1, steps, 1)
  const at = geometry.attributes.position
  const point = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    const t = at.getX(i) + 0.5
    const edge = at.getY(i) * width
    point.lerpVectors(from, to, t)
    const twist = Math.sin(t * Math.PI * 3 + 0.6) * 0.35
    const crease = Math.sin(t * 71) * Math.sin(t * 29 + 1) * 0.006 * (edge > 0 ? 1 : -0.6)
    at.setXYZ(i, point.x, point.y - sag * 4 * t * (1 - t) + Math.cos(twist) * edge + crease * 0.6, point.z + Math.sin(twist) * edge + crease)
  }
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: print, emissiveMap: print, emissive: 0xffffff, emissiveIntensity: 0.03, roughness: 0.5, side: THREE.DoubleSide }))
  mesh.castShadow = true
  return mesh
}

/** Ridges of a fingerprint: loops that drift around an off-centre core, broken up like a real lift. */
const fingerprint: Draw = (c, w, h) => {
  c.strokeStyle = "#fff"
  c.lineWidth = w * 0.017
  c.lineCap = "round"
  for (let ring = 1; ring < 13; ring++) {
    for (let start = 0; start < Math.PI * 2; ) {
      const span = 0.5 + ((ring * 7919 + Math.round(start * 1000)) % 100) / 45
      c.beginPath()
      for (let a = start; a < start + span; a += 0.06) {
        const wobble = 1 + 0.05 * Math.sin(a * 3 + ring * 0.5)
        const r = ring * w * 0.034 * wobble
        const x = w / 2 + Math.cos(a) * r
        const y = h * 0.44 + Math.sin(a) * r * (Math.sin(a) > 0 ? 1.45 : 1.08)
        if (a === start) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.stroke()
      start += span + 0.16
    }
  }
}

/** A dusty shoe print: the outline of a sole, a zigzag tread, and patches that never touched the floor. */
const shoeprint: Draw = (c, w, h) => {
  c.fillStyle = "#fff"
  c.beginPath()
  c.moveTo(w * 0.5, h * 0.02)
  c.bezierCurveTo(w * 0.95, h * 0.02, w * 0.95, h * 0.3, w * 0.8, h * 0.5)
  c.bezierCurveTo(w * 0.74, h * 0.6, w * 0.82, h * 0.98, w * 0.5, h * 0.98)
  c.bezierCurveTo(w * 0.18, h * 0.98, w * 0.3, h * 0.62, w * 0.2, h * 0.5)
  c.bezierCurveTo(w * 0.04, h * 0.3, w * 0.1, h * 0.02, w * 0.5, h * 0.02)
  c.fill()
  c.globalCompositeOperation = "destination-out"
  c.fillRect(0, h * 0.585, w, h * 0.075)
  c.lineWidth = h * 0.012
  for (let y = -0.02; y < 1; y += 0.036) {
    c.beginPath()
    for (let x = 0; x <= 8; x++) c.lineTo((w * x) / 8, h * (y + (x % 2 ? 0.018 : 0)))
    c.stroke()
  }
  for (let i = 0; i < 130; i++) {
    c.globalAlpha = 0.25 + ((i * 17) % 10) / 18
    c.beginPath()
    c.arc(((i * 61) % 101) / 101 * w, ((i * 37) % 127) / 127 * h, 2 + ((i * 29) % 13), 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = "source-over"
}

/** A trace that only shows while the flashlight is on it. `Scene` sets its opacity. */
export function latentTrace(kind: "finger" | "shoe", size: number) {
  const map = kind === "finger" ? drawn(256, 256, fingerprint) : drawn(128, 320, shoeprint)
  const material = new THREE.MeshBasicMaterial({ map, color: kind === "finger" ? 0xd8d9dc : 0xb9b2a4, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, kind === "finger" ? size : size * 2.5), material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

/** The window: the building across the street, behind old blinds that no longer hang straight. */
export function nightWindow(width: number, height: number) {
  const group = new THREE.Group()
  // Drawn small and stretched, which puts the street out of focus.
  const street = drawn(96, 80, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, "#07090d")
    sky.addColorStop(1, "#1d1a18")
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#0b0b0d"
    c.fillRect(0, 22, 58, h)
    c.fillRect(66, 34, 40, h)
    for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++) {
      const lit = (row * 5 + i * 3) % 11
      c.fillStyle = lit === 0 ? "#6e4f28" : lit === 4 ? "#363e46" : "#111216"
      c.fillRect(4 + i * 9, 27 + row * 9, 5, 5)
    }
    const lamp = c.createRadialGradient(74, 50, 0, 74, 50, 26)
    lamp.addColorStop(0, "#ffd79a")
    lamp.addColorStop(0.12, "rgba(255,170,84,.75)")
    lamp.addColorStop(1, "rgba(255,150,60,0)")
    c.fillStyle = lamp
    c.fillRect(0, 0, w, h)
  })
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: street }))
  glass.position.z = -0.04 // just in front of the wall, which stands at -0.05
  group.add(glass)
  const count = Math.round(height / 0.042)
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(width - 0.02, 0.0012, 0.036), plastic(0xa9a496, 0.7), count)
  const pose = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    const bent = i === 9 ? 0.034 : i === 10 ? 0.012 : 0
    pose.position.set(0, height / 2 - 0.03 - i * 0.042 - bent * 0.5, 0.012)
    pose.rotation.set(0.35 + Math.sin(i * 12.9) * 0.07, 0, Math.sin(i * 4.7) * 0.003 + bent)
    pose.updateMatrix()
    slats.setMatrixAt(i, pose.matrix)
  }
  slats.castShadow = true
  group.add(slats)
  const frame = plastic(0x4b4740, 0.75)
  for (const x of [-0.32, 0.32]) add(group, new THREE.BoxGeometry(0.004, height, 0.002), plastic(0x8f8a7c, 0.9), x * width, 0, 0.032)
  add(group, box(width, 0.03, 0.05, 0.004), plastic(0xa9a496, 0.6), 0, height / 2 - 0.012, 0.012)
  for (const [w, h, d, x, y, z] of [
    [width + 0.14, 0.07, 0.1, 0, height / 2 + 0.035, 0], [0.07, height, 0.1, -width / 2 - 0.035, 0, 0], [0.07, height, 0.1, width / 2 + 0.035, 0, 0],
    [width + 0.22, 0.03, 0.24, 0, -height / 2 - 0.015, 0.07], [width + 0.14, 0.07, 0.05, 0, -height / 2 - 0.06, 0.0],
  ]) add(group, new THREE.BoxGeometry(w, h, d), frame, x, y, z)
  return { group, glass: glass.material }
}

/** What a flashlight really throws: a hot middle, a dimmer ring, uneven glass. */
export const beamPattern = () => drawn(256, 256, (c, w, h) => {
  const glow = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  for (const [at, level] of [[0, 255], [0.16, 240], [0.34, 168], [0.52, 116], [0.72, 78], [0.88, 34], [1, 0]]) glow.addColorStop(at, `rgb(${level},${level},${level})`)
  c.fillStyle = glow
  c.fillRect(0, 0, w, h)
  c.lineWidth = 9
  for (const [r, shade] of [[0.31, "rgba(255,255,255,.05)"], [0.43, "rgba(0,0,0,.05)"], [0.6, "rgba(255,255,255,.04)"]] as const) { c.strokeStyle = shade; c.beginPath(); c.arc(w * 0.505, h * 0.497, (r * w) / 2 * 1.2, 0.4, 5.6); c.stroke() }
})

/** What the laptop shows: a raw disk image being read, row after row. */
export function hexScreen() {
  const canvas = document.createElement("canvas")
  canvas.width = 640
  canvas.height = 480
  const c = canvas.getContext("2d")!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const byte = (row: number, col: number) => (row * 73 + col * 151 + ((row * col * 29) ^ (row << 2))) & 255
  const header = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]
  const draw = (tick: number) => {
    c.fillStyle = "#071018"
    c.fillRect(0, 0, 640, 480)
    c.font = "20px Consolas, Menlo, monospace"
    for (let line = 0; line < 17; line++) {
      const row = tick + line
      const found = row % 23 === 9 // a JPEG header turns up in the free space
      const y = 34 + line * 27
      if (found) { c.fillStyle = "#ffcf0d"; c.fillRect(8, y - 20, 624, 26) }
      c.fillStyle = found ? "#14110a" : "#5d7796"
      c.fillText((row * 12).toString(16).toUpperCase().padStart(6, "0"), 18, y)
      const bytes = Array.from({ length: 12 }, (_, col) => (found ? header[col] : byte(row, col)))
      c.fillStyle = found ? "#14110a" : "#a9f2cb"
      c.fillText(bytes.map((value) => value.toString(16).toUpperCase().padStart(2, "0")).join(" "), 104, y)
      c.fillText(bytes.map((value) => (value > 32 && value < 127 ? String.fromCharCode(value) : ".")).join(""), 508, y)
    }
    texture.needsUpdate = true
  }
  draw(0)
  return { texture, draw }
}

/** The printed label on the evidence box. */
export const evidenceLabel = () => drawn(320, 200, (c, w, h) => {
  c.fillStyle = "#f3efe2"
  c.fillRect(0, 0, w, h)
  c.fillStyle = "#c81e2b"
  c.fillRect(0, 0, w, 62)
  c.fillStyle = "#fff"
  c.font = `800 48px ${LABEL_FONT}`
  c.fillText("EVIDENCE", 16, 48)
  c.strokeStyle = "#6c675a"
  for (const y of [98, 132, 166]) { c.beginPath(); c.moveTo(16, y); c.lineTo(w - 16, y); c.stroke() }
})
