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

/** A folded yellow evidence tent, its number on both faces. */
export function evidenceMarker(number: number) {
  const group = new THREE.Group()
  const face = drawn(160, 200, (c, w, h) => {
    c.fillStyle = "#ffcf0d"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#14110a"
    c.font = `900 168px "Arial Black", Arial, sans-serif`
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.fillText(String(number), w / 2, h / 2 + 10)
  })
  const material = new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.5, side: THREE.DoubleSide })
  const geometry = new THREE.PlaneGeometry(0.1, 0.13)
  for (const side of [0, 1]) {
    const leaf = add(group, geometry, material)
    leaf.rotation.order = "YXZ"
    leaf.rotation.set(-0.36, side * Math.PI, 0)
    leaf.position.set(0, 0.0605, side ? -0.022 : 0.022)
  }
  return { group, material }
}

export function router() {
  const group = new THREE.Group()
  add(group, box(0.27, 0.036, 0.17, 0.012), plastic(0x1b1e26, 0.42), 0, 0.022, 0)
  for (const [x, lean] of [[-0.11, 0.22], [0, 0], [0.11, -0.22]]) {
    const antenna = add(group, new THREE.CapsuleGeometry(0.0065, 0.17, 4, 10), plastic(0x14161c, 0.5), x, 0.125, -0.075)
    antenna.rotation.z = lean
  }
  const lights = [-0.085, -0.055, -0.025, 0.005, 0.035].map((x, i) => add(group, new THREE.BoxGeometry(0.013, 0.005, 0.002), led(i === 0 ? 0xff5b3a : 0x59ff9c), x, 0.027, 0.0855))
  return { group, lights }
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
  const film = add(group, sheet, new THREE.MeshStandardMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.17, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), 0, 0.002, 0)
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
  add(group, box(0.033, 0.005, 0.03, 0.002), plastic(0x7c5cff, 0.4), 0, 0.0128, 0.008)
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
    const ring = add(fan, new THREE.TorusGeometry(0.062, 0.005, 10, 44), led(0x6d4dff))
    ring.castShadow = false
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
    c.fillStyle = "#ffcf0d"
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
  const steps = 60
  const geometry = new THREE.PlaneGeometry(1, 1, steps, 1)
  const at = geometry.attributes.position
  const point = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    const t = at.getX(i) + 0.5
    const edge = at.getY(i) * width
    point.lerpVectors(from, to, t)
    const twist = Math.sin(t * Math.PI * 3 + 0.6) * 0.35
    at.setXYZ(i, point.x, point.y - sag * 4 * t * (1 - t) + Math.cos(twist) * edge, point.z + Math.sin(twist) * edge)
  }
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: print, emissiveMap: print, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.4, side: THREE.DoubleSide }))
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

const shoeprint: Draw = (c, w, h) => {
  c.fillStyle = "#fff"
  const sole = (x: number, y: number, rx: number, ry: number) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill() }
  sole(w * 0.5, h * 0.3, w * 0.34, h * 0.26)
  sole(w * 0.5, h * 0.82, w * 0.25, h * 0.14)
  c.globalCompositeOperation = "destination-out"
  for (let y = 0; y < h; y += h * 0.05) c.fillRect(0, y, w, h * 0.017)
  c.globalCompositeOperation = "source-over"
}

/** A trace that only shows while the flashlight is on it. `Scene` sets its opacity. */
export function latentTrace(kind: "finger" | "shoe", size: number) {
  const map = kind === "finger" ? drawn(256, 256, fingerprint) : drawn(128, 320, shoeprint)
  const material = new THREE.MeshBasicMaterial({ map, color: kind === "finger" ? 0x9d7bff : 0x6f8dff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, kind === "finger" ? size : size * 2.5), material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

/** The window: a night street out of focus, behind half-closed blinds. */
export function nightWindow(width: number, height: number) {
  const group = new THREE.Group()
  const street = drawn(512, 512, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, "#0a1230")
    sky.addColorStop(0.6, "#1c2a5c")
    sky.addColorStop(1, "#3a2f63")
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.filter = "blur(5px)"
    for (let i = 0; i < 46; i++) {
      const x = (i * 137) % w, y = h * 0.45 + ((i * 89) % (h * 0.5))
      c.fillStyle = ["rgba(255,207,120,.75)", "rgba(150,180,255,.6)", "rgba(255,120,90,.5)"][i % 3]
      c.beginPath()
      c.arc(x, y, 5 + (i % 5) * 2.4, 0, Math.PI * 2)
      c.fill()
    }
  })
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: street }))
  glass.position.z = -0.05
  group.add(glass)
  const count = Math.round(height / 0.052)
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(width, 0.002, 0.045), plastic(0x9aa3b8, 0.6), count)
  const pose = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    pose.position.set(0, height / 2 - 0.02 - i * 0.052, 0.012)
    pose.rotation.x = 0.62
    pose.updateMatrix()
    slats.setMatrixAt(i, pose.matrix)
  }
  slats.receiveShadow = true
  group.add(slats)
  const frame = plastic(0x2a3045, 0.6)
  for (const [w, h, x, y] of [[width + 0.12, 0.06, 0, height / 2 + 0.03], [width + 0.2, 0.05, 0, -height / 2 - 0.025], [0.06, height, -width / 2 - 0.03, 0], [0.06, height, width / 2 + 0.03, 0]]) add(group, new THREE.BoxGeometry(w, h, 0.1), frame, x, y, 0)
  return { group, glass: glass.material }
}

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
