// Builds the room and puts everything in its place. Whatever moves or blinks later is handed back.
import * as THREE from "three"
import type { Assets } from "./assets"
import type { Vec } from "./messages"
import { baggedPhone, hardDrive, hexScreen, openTower, powerStrip, router, usbStick } from "./props/devices"
import { nightWindow, paper } from "./props/interior"
import { cable, contactShadow } from "./props/kit"
import { barrierTape, evidenceLabel, evidenceMarker, latentTrace } from "./props/police"

// Measured on the models: the desk's top, the chair's seat and the five boards of the shelves.
const DESK_TOP = 0.7875
const SEAT = 0.502
const SHELVES = [0.117, 0.562, 1.0076, 1.453, 1.8743]
/** The back wall, on the z axis. */
export const WALL = -1.53

/** Where each piece of evidence is, in the order of EVIDENCE in src/components/chapters/investigate.tsx, and where the camera goes to read it. */
export const STOPS: { at: Vec; marker: Vec; turn: number; eye: Vec }[] = [
  { at: [-0.36, 0.98, -0.9], marker: [-0.65, DESK_TOP, -0.62], turn: 0.25, eye: [-0.27, 1.2, 0.06] }, // laptop
  { at: [0.36, 0.8, -0.7], marker: [0.17, DESK_TOP, -0.56], turn: -0.1, eye: [0.4, 1.28, -0.22] }, // hard drive
  { at: [-0.72, 0.02, 0.3], marker: [-0.92, 0, 0.36], turn: 0.3, eye: [-0.62, 0.62, 0.82] }, // phone
  { at: [0.34, 0.02, 0.26], marker: [0.18, 0, 0.24], turn: -0.1, eye: [0.37, 0.36, 0.62] }, // usb stick
  { at: [1.73, 1.07, -1.2], marker: [1.49, SHELVES[2], -1.14], turn: -0.2, eye: [1.5, 1.3, -0.42] }, // router
]

export function furnish(scene: THREE.Scene, { models, surfaces }: Assets) {
  const { desk, laptop, lamp, box, camera, board, shelves, chair, clipboard, books, clock, crate, meter, plant, radio, screwdrivers, thermos } = models
  const put = (object: THREE.Object3D, [x, y, z]: Vec, turn = 0, scale = 1) => {
    object.position.set(x, y, z)
    object.rotation.y = turn
    object.scale.setScalar(scale)
    scene.add(object)
    return object
  }
  /** Stands something on the surface at height `y`: its lowest point touches, and the light dies underneath it. */
  const rest = (object: THREE.Object3D, [x, y, z]: Vec, turn = 0, scale = 1, shade = 0.7) => {
    put(object, [0, 0, 0], 0, scale).updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(object, true)
    const size = bounds.getSize(new THREE.Vector3())
    const middle = bounds.getCenter(new THREE.Vector3())
    put(object, [x, y - bounds.min.y, z], turn, scale)
    if (!shade) return
    const patch = contactShadow(size.x, size.z, shade)
    patch.position.set(middle.x, y + 0.0015, middle.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn)
    patch.position.x += x
    patch.position.z += z
    patch.rotation.z = turn
    scene.add(patch)
  }

  // The room lights itself: this is the lit room seen all the way round from its middle, baked once (tools/bake-light.py).
  // It gives soft light and reflections; a small change to the room does not need a new one.
  scene.environment = surfaces.light

  // The room
  const plane = (width: number, height: number, material: THREE.Material, at: Vec, rotation: Vec) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
    mesh.position.set(...at)
    mesh.rotation.set(...rotation)
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const plaster = new THREE.MeshStandardMaterial({ map: surfaces.wall, normalMap: surfaces.wallBumps, color: 0xb3ab99, roughness: 0.95 })
  plane(9, 7, new THREE.MeshStandardMaterial({ map: surfaces.floor, normalMap: surfaces.floorBumps, roughnessMap: surfaces.floorGloss, color: 0xf2e6d8 }), [0, 0, 1.2], [-Math.PI / 2, 0, 0])
  plane(9, 3.4, plaster, [0, 1.7, WALL], [0, 0, 0])
  plane(7, 3.4, plaster, [-2.75, 1.7, 1.6], [0, Math.PI / 2, 0])
  plane(7, 3.4, plaster, [2.75, 1.7, 1.6], [0, -Math.PI / 2, 0])
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(9, 0.11, 0.018), new THREE.MeshStandardMaterial({ color: 0x6f685b, roughness: 0.7 }))
  skirting.position.set(0, 0.055, WALL + 0.009)
  skirting.castShadow = skirting.receiveShadow = true
  scene.add(skirting)
  const corner = contactShadow(9, 0.12, 0.75)
  corner.position.set(0, 0.002, WALL + 0.02)
  scene.add(corner)
  const blinds = nightWindow(1.25, 1.0)
  put(blinds.group, [0.38, 1.9, WALL + 0.05])
  // The wall keeps the street light out everywhere but the window.
  const opaque = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  for (const [w, h, x, y] of [[4, 5, -2.27, 2.5], [4, 5, 3.03, 2.5], [1.4, 1.4, 0.38, 0.68], [1.4, 2.6, 0.38, 3.72]]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), opaque)
    block.position.set(x, y, WALL - 0.03)
    block.castShadow = true
    scene.add(block)
  }
  put(clock, [1.24, 2.02, WALL], 0, 0.85)

  // Somebody's desk, as they left it
  rest(desk, [0, 0, -0.8], 0, 1, 0.6)
  rest(laptop, [-0.36, DESK_TOP, -0.9], 0.14, 0.62)
  put(lamp, [0.982, DESK_TOP, -0.98], Math.PI / 2, 0.9) // clamped to the edge, so it hangs a little below the top
  rest(camera, [-0.78, DESK_TOP, -1.0], 0.5)
  rest(thermos, [0.06, DESK_TOP, -1.08], 2.4, 0.86)
  rest(meter, [0.66, DESK_TOP, -1.08], -0.35, 0.72)
  rest(screwdrivers, [0.76, DESK_TOP, -0.66], 1.15, 0.8, 0.5)
  for (const [seed, x, z, turn] of [[3, -0.02, -0.72, 0.12], [8, 0.0, -0.7, -0.16]]) rest(paper(seed), [x, DESK_TOP + (seed === 8 ? 0.0012 : 0.0006), z], turn, 0.9, 0.25)
  rest(plant, [0.8, 1.4, WALL + 0.14], 0.6, 0.72)
  rest(chair, [1.16, 0, 0.12], 2.55, 0.94, 0.45)
  rest(clipboard, [1.15, SEAT * 0.94 + 0.002, 0.1], 2.2, 1, 0.5)
  rest(paper(5), [0.78, 0.002, 0.62], 0.8, 1, 0.3)

  // The shelves, and what has piled up on them
  const shelf = (object: THREE.Object3D, board: number, x: number, z = -1.28, turn = 0, scale = 1) => rest(object, [x, SHELVES[board], z], turn, scale)
  rest(shelves, [1.86, 0, -1.28], 0, 0.088, 0.6)
  shelf(crate, 0, 1.75, -1.27, Math.PI / 2 + 0.06, 0.95)
  shelf(radio, 1, 1.84, -1.3, 0.05, 0.84)
  shelf(books, 3, 1.44, -1.26, 0, 0.98)
  shelf(books.clone(), 0, 1.98, -1.22, 0.02, 0.62)
  shelf(box.clone(), 3, 2.18, -1.27, 0.2, 0.62)
  shelf(box.clone(), 4, 1.72, -1.28, -0.3, 0.86)

  // What the police have started on
  rest(box, [-1.72, 0, 0.3], 0.35, 1.2)
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshStandardMaterial({ map: evidenceLabel(), roughness: 0.8 }))
  label.position.set(0, 0.17, 0.236)
  box.add(label)
  const tower = openTower()
  board.scale.setScalar(0.86)
  board.rotation.y = Math.PI / 2
  tower.tray.add(board)
  rest(tower.group, [-1.5, 0, -0.66], -1.15)
  const drive = hardDrive()
  rest(drive.group, [0.33, DESK_TOP, -0.7], 0.08, 1, 0) // two pieces, each with its own shadow
  const phone = baggedPhone()
  rest(phone.group, [-0.71, 0, 0.3], 0.3, 1.25, 0.25)
  const stick = usbStick()
  rest(stick.group, [0.34, 0, 0.26], 0.7, 1.5)
  const net = router()
  rest(net.group, [1.74, SHELVES[2], -1.2], -0.12)

  // Cables lie on what is under them and end in something
  rest(powerStrip(), [-0.1, 0, -1.2], 0.1)
  const onDesk = DESK_TOP + 0.004
  scene.add(cable([[0.55, 0.803, -0.73], [0.5, onDesk, -0.9], [0.3, onDesk, -0.94], [0.12, onDesk, -0.9], [-0.05, onDesk, -0.97], [-0.17, 0.8, -0.93]]))
  scene.add(cable([[-0.42, 0.799, -1.04], [-0.43, onDesk, -1.12], [-0.45, onDesk, -1.262], [-0.45, 0.74, -1.3], [-0.42, 0.3, -1.33], [-0.34, 0.01, -1.3], [-0.22, 0.03, -1.24], [-0.216, 0.066, -1.2]]))
  scene.add(cable([[1.79, 1.026, -1.29], [1.8, 1.018, -1.4], [1.8, 1.0, -1.5], [1.72, 0.6, -1.51], [1.5, 0.12, -1.49], [1.2, 0.005, -1.44], [0.7, 0.005, -1.4], [0.35, 0.005, -1.34], [0.02, 0.04, -1.24], [-0.02, 0.066, -1.2]]))
  scene.add(cable([[-1.62, 0.09, -0.92], [-1.68, 0.02, -1.1], [-1.5, 0.005, -1.34], [-1.1, 0.005, -1.42], [-0.6, 0.005, -1.4], [-0.3, 0.02, -1.24]], 0x101216, 0.0045))
  scene.add(barrierTape(new THREE.Vector3(-2.74, 0.96, 1.35), new THREE.Vector3(2.74, 0.9, 1.05), 0.17))

  // The laptop's screen is a flat panel without texture coordinates of its own: lay them across it from its own box.
  const hex = hexScreen()
  laptop.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || (child.material as THREE.Material).name !== "classic_laptop_screen") return
    const geometry = child.geometry as THREE.BufferGeometry
    const at = geometry.attributes.position
    const bounds = new THREE.Box3().setFromBufferAttribute(at as THREE.BufferAttribute)
    const uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) {
      uv[i * 2] = (at.getX(i) - bounds.min.x) / (bounds.max.x - bounds.min.x)
      uv[i * 2 + 1] = (at.getY(i) - bounds.min.y) / (bounds.max.y - bounds.min.y)
    }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
    child.material = new THREE.MeshBasicMaterial({ map: hex.texture, side: THREE.DoubleSide, toneMapped: false })
    child.castShadow = false
  })

  const markers = STOPS.map(({ marker, turn }, i) => {
    const tent = evidenceMarker(i + 1)
    rest(tent.group, marker, turn, i === 3 ? 0.8 : 1, 0.6)
    return tent
  })

  // Prints and footprints that only answer to the flashlight
  const traces = ([
    ["finger", 0.09, [-0.12, DESK_TOP + 0.002, -0.46], 0.3], ["finger", 0.09, [0.02, DESK_TOP + 0.002, -0.48], -0.2], ["finger", 0.08, [0.72, DESK_TOP + 0.002, -0.48], 0.5],
    ["shoe", 0.12, [1.75, 0.004, 0.75], 0.9], ["shoe", 0.12, [1.38, 0.004, 0.78], 1.05], ["shoe", 0.12, [0.95, 0.004, 0.45], 1.2], ["shoe", 0.12, [-0.12, 0.004, 0.42], 1.0], ["shoe", 0.12, [-0.45, 0.004, 0.14], 1.15],
  ] as ["finger" | "shoe", number, Vec, number][]).map(([kind, size, at, turn]) => {
    const trace = latentTrace(kind, size)
    trace.position.set(...at)
    trace.rotation.z = turn
    scene.add(trace)
    return trace
  })

  return { blinds, tower, drive, stick, net, hex, markers, traces }
}
