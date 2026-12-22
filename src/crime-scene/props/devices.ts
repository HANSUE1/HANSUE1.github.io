// The devices in the room that no downloaded model covers, built from simple shapes.
import * as THREE from "three"
import { add, box, cable, contactShadow, drawn, LABEL_FONT, led, metal, plastic, sketch } from "./kit"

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

/** What the laptop shows: a raw disk image being read, row after row. */
export function hexScreen() {
  const { canvas, context: c } = sketch(640, 480)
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
