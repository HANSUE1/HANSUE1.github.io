// What the police brought, and what they are looking for: markers, tape, labels, prints.
import * as THREE from "three"
import { add, drawn, LABEL_FONT, plastic, type Draw } from "./kit"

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

/** A trace that only shows while the flashlight is on it. lighting.ts sets its opacity. */
export function latentTrace(kind: "finger" | "shoe", size: number) {
  const map = kind === "finger" ? drawn(256, 256, fingerprint) : drawn(128, 320, shoeprint)
  const material = new THREE.MeshBasicMaterial({ map, color: kind === "finger" ? 0xd8d9dc : 0xb9b2a4, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, kind === "finger" ? size : size * 2.5), material)
  mesh.rotation.x = -Math.PI / 2
  return mesh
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
