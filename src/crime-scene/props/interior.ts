// Parts of the room itself: loose paper and the window.
import * as THREE from "three"
import { add, box, drawn, plastic } from "./kit"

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
