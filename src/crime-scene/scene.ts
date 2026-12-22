// The 3D room: a place at night where somebody's devices are being seized. You hold the flashlight. The Investigate
// chapter looks for evidence in it (about-chapters.tsx), and the page below walks the camera through it (islands/room.ts).
// Part of js/react/scenes.js (src/scenes.ts), loaded through room.ts once it is needed, so the page never waits for three.js.
// Models and textures: Poly Haven (CC0), shrunk into models/crime-scene/. The rest is built in props.ts.
import * as THREE from "three"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { baggedPhone, barrierTape, beamPattern, cable, contactShadow, evidenceLabel, evidenceMarker, hardDrive, hexScreen, latentTrace, nightWindow, openTower, paper, powerStrip, router, usbStick } from "./props"

const FILES = "models/crime-scene/"
// Measured on the models: the desk's top, the chair's seat and the five boards of the shelves.
const DESK_TOP = 0.7875
const SEAT = 0.502
const SHELVES = [0.117, 0.562, 1.0076, 1.453, 1.8743]
const WALL = -1.53

type Vec = [number, number, number]
/** Where the camera stands and what it looks at. `light` is the exposure. */
export type Pose = { eye: Vec; look: Vec; light?: number }
/** Where each piece of evidence is, in the order of EVIDENCE in about-chapters.tsx, and where the camera goes to read it. */
const STOPS: { at: Vec; marker: Vec; turn: number; eye: Vec }[] = [
  { at: [-0.36, 0.98, -0.9], marker: [-0.65, DESK_TOP, -0.62], turn: 0.25, eye: [-0.27, 1.2, 0.06] }, // laptop
  { at: [0.36, 0.8, -0.7], marker: [0.17, DESK_TOP, -0.56], turn: -0.1, eye: [0.4, 1.28, -0.22] }, // hard drive
  { at: [-0.72, 0.02, 0.3], marker: [-0.92, 0, 0.36], turn: 0.3, eye: [-0.62, 0.62, 0.82] }, // phone
  { at: [0.34, 0.02, 0.26], marker: [0.18, 0, 0.24], turn: -0.1, eye: [0.37, 0.36, 0.62] }, // usb stick
  { at: [1.73, 1.07, -1.2], marker: [1.49, SHELVES[2], -1.14], turn: -0.2, eye: [1.5, 1.3, -0.42] }, // router
]

export type CrimeScene = {
  /** Draws while true. */
  run: (on: boolean) => void
  /** Moves the camera to a piece of evidence, or back out to the room. */
  focus: (index: number | null) => void
  /** Walks the camera to a pose, or hands it back to the Investigate chapter with null. */
  tour: (pose: Pose | null) => void
  /** The buttons that ride on the evidence, in the order of STOPS. */
  spots: (elements: HTMLElement[]) => void
  /** Pointer position on the canvas, 0 to 1 from the top left; null lets the flashlight wander. */
  aim: (at: { x: number; y: number } | null) => void
  /** Marks a piece as examined: its marker stops calling for attention. */
  found: (index: number, on: boolean) => void
  dispose: () => void
}

const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt))

/** Resolves once everything is loaded, compiled and drawn once. Rejects when WebGL or a file is missing. */
export async function createCrimeScene(canvas: HTMLCanvasElement, onLost: () => void): Promise<CrimeScene> {
  const small = Math.min(innerWidth, innerHeight) < 600
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5))
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x050506)

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const textures = new THREE.TextureLoader()
  const surface = async (name: string, repeat: [number, number], color = false) => {
    const map = await textures.loadAsync(`${FILES}${name}.webp`)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(...repeat)
    map.anisotropy = 4
    if (color) map.colorSpace = THREE.SRGBColorSpace
    return map
  }
  const model = async (name: string) => {
    const { scene: object } = await loader.loadAsync(`${FILES}${name}.glb`)
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      child.castShadow = child.receiveShadow = true
      const material = child.material as THREE.MeshPhysicalMaterial
      if (!material.transmission) return
      // Real refraction would draw the whole room a second time for the sake of a clock and a lens. Thin glass looks the same here.
      child.castShadow = false
      child.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.08, depthWrite: false })
    })
    return object
  }
  const names = ["desk", "laptop", "lamp", "box", "camera", "board", "shelves", "chair", "clipboard", "books", "clock", "crate", "meter", "plant", "radio", "screwdrivers", "thermos"] as const
  let models: THREE.Group[], floorMap: THREE.Texture, floorBumps: THREE.Texture, floorGloss: THREE.Texture, wallMap: THREE.Texture, wallBumps: THREE.Texture, bounce: THREE.Texture
  try {
    [models, floorMap, floorBumps, floorGloss, wallMap, wallBumps, bounce] = await Promise.all([
      Promise.all(names.map(model)), surface("floor", [4, 3.1], true), surface("floor-n", [4, 3.1]), surface("floor-r", [4, 3.1]), surface("wall", [6, 2.3], true), surface("wall-n", [6, 2.3]), surface("light", [1, 1], true),
    ])
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const [desk, laptop, lamp, box, camera35, board, shelves, chair, clipboard, books, clock, crate, meter, plant, radio, screwdrivers, thermos] = models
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

  // The room lights itself: light.webp is the lit room seen all the way round from its middle, baked once because doing
  // it here took ten seconds. It gives soft light and reflections; a small change to the room does not need a new one.
  bounce.mapping = THREE.EquirectangularReflectionMapping
  scene.environment = bounce

  // The room
  const plane = (width: number, height: number, material: THREE.Material, at: Vec, rotation: Vec) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
    mesh.position.set(...at)
    mesh.rotation.set(...rotation)
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const plaster = new THREE.MeshStandardMaterial({ map: wallMap, normalMap: wallBumps, color: 0xb3ab99, roughness: 0.95 })
  plane(9, 7, new THREE.MeshStandardMaterial({ map: floorMap, normalMap: floorBumps, roughnessMap: floorGloss, color: 0xf2e6d8 }), [0, 0, 1.2], [-Math.PI / 2, 0, 0])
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
  rest(camera35, [-0.78, DESK_TOP, -1.0], 0.5)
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

  // Light: the desk lamp, the street, a police car outside, the laptop's glow, and the flashlight you hold
  scene.add(new THREE.HemisphereLight(0x9aa3b4, 0x3a2f26, 0.5))
  const spot = (color: number, power: number, at: Vec, target: Vec, angle: number, softness: number, reach: number) => {
    const light = new THREE.SpotLight(color, power, reach, angle, softness, 1.6)
    light.position.set(...at)
    light.target.position.set(...target)
    light.castShadow = true
    light.shadow.bias = -0.0006
    light.shadow.normalBias = 0.015
    scene.add(light, light.target)
    return light
  }
  const bulb = spot(0xffb978, 4.4, [0.75, 1.27, -0.98], [0.62, 0.7, -0.9], 1.05, 0.55, 3.4)
  bulb.shadow.mapSize.setScalar(1024)
  const street = spot(0xffcf9e, 80, [1.2, 4.18, -3.98], [0.38, 1.9, -1.48], 0.3, 0.3, 12)
  street.shadow.mapSize.setScalar(small ? 1024 : 2048)
  street.shadow.radius = 2
  const patrol = new THREE.PointLight(0xff3040, 0.5, 3.4, 1.7)
  patrol.position.set(0.2, 1.9, WALL + 0.35)
  const glow = new THREE.PointLight(0xcfe2ff, 0.22, 1.5, 1.8)
  glow.position.set(-0.32, 1.03, -0.62)
  scene.add(patrol, glow)
  const beam = spot(0xfff0d8, 78, [0, 1.4, 2.6], [0, 0.6, -0.6], 0.2, 0.5, 9)
  beam.map = beamPattern()
  beam.shadow.mapSize.setScalar(small ? 512 : 1024)
  beam.shadow.radius = 2.5
  // Nothing these two shine on ever moves, so their shadows are drawn once.
  for (const light of [bulb, street]) light.shadow.autoUpdate = false

  // Dust in the air, seen only where the flashlight crosses it
  const motes = small ? 90 : 220
  const air = new THREE.BufferGeometry()
  air.setAttribute("position", new THREE.BufferAttribute(Float32Array.from({ length: motes * 3 }, (_, i) => [Math.random() * 4 - 2, Math.random() * 2, Math.random() * 3 - 1][i % 3]), 3))
  air.setAttribute("color", new THREE.BufferAttribute(new Float32Array(motes * 3), 3))
  scene.add(new THREE.Points(air, new THREE.PointsMaterial({ map: beam.map, size: 0.009, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })))

  const view = new THREE.PerspectiveCamera(38, 1, 0.05, 20)
  const home = { eye: new THREE.Vector3(), look: new THREE.Vector3() }
  const eye = new THREE.Vector3()
  const look = new THREE.Vector3()
  const goalEye = new THREE.Vector3()
  const goalLook = new THREE.Vector3()
  const ray = new THREE.Vector3()
  const probe = new THREE.Vector3()
  const PATROL = [new THREE.Color(0xff2436), new THREE.Color(0x2b52ff)]
  const visited = STOPS.map(() => false)
  const aim = { x: 0.5, y: 0.5 }
  let wanted: { x: number; y: number } | null = null
  let focused: number | null = null
  let touring: Pose | null = null
  let hotspots: HTMLElement[] = []
  let width = 0, height = 0, raf = 0, last = 0, time = 0, tick = 0, running = false, gone = false

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    if (clientWidth === width && clientHeight === height) return
    width = clientWidth
    height = clientHeight
    renderer.setSize(width, height, false)
    lens()
  }

  const lens = () => {
    if (!width) return
    view.aspect = width / height
    if (touring) {
      // A narrower window keeps the width of the picture and shows more ceiling and floor.
      view.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.344 * Math.max(1, 1.6 / view.aspect)))
      view.updateProjectionMatrix()
      return
    }
    // A tall screen sees a narrow slice of the room, so step back and look a little lower to keep all five pieces in it.
    const tall = THREE.MathUtils.clamp((1.35 - view.aspect) / 0.9, 0, 1)
    // On a short, wide one the dock would cover the evidence on the floor, so look down until that clears it.
    const short = tall ? 0 : THREE.MathUtils.clamp((640 - height) / 250, 0, 1)
    view.fov = 40 + tall * 20 + short * 7
    home.eye.set(0.05, 1.72 + tall * 0.4, 3.3 + tall * 1.4)
    home.look.set(-0.02 + tall * 0.2, 0.72 - tall * 0.34 - short * 0.42, -0.5)
    renderer.toneMappingExposure = 1.5 + tall * 0.5
    view.updateProjectionMatrix()
  }

  const pose = () => {
    if (touring) {
      goalEye.set(...touring.eye)
      goalLook.set(...touring.look)
      goalEye.x += (aim.x - 0.5) * 0.09
      goalEye.y -= (aim.y - 0.5) * 0.05
      renderer.toneMappingExposure = touring.light ?? 1.9
      return
    }
    const stop = focused === null ? null : STOPS[focused]
    goalEye.copy(home.eye)
    goalLook.copy(home.look)
    if (stop) {
      goalLook.set(...stop.at)
      goalEye.set(...stop.eye)
      // Narrow screens need more distance for the same object.
      const room = Math.max(1, 1.15 / view.aspect)
      goalEye.sub(goalLook).multiplyScalar(room).add(goalLook)
      // Keep the object clear of the words: they sit at the top left, or along the bottom of a tall screen.
      if (view.aspect > 1) goalLook.x -= goalEye.distanceTo(goalLook) * 0.13
      else goalLook.z += goalEye.distanceTo(goalLook) * 0.16
    }
    const sway = stop ? 0.03 : 0.16
    goalEye.x += (aim.x - 0.5) * sway * 2
    goalEye.y -= (aim.y - 0.5) * sway
  }

  const update = (dt: number) => {
    time += dt
    const target = touring
      ? { x: 0.56 + 0.12 * Math.sin(time * 0.42), y: 0.42 + 0.06 * Math.sin(time * 0.67 + 1), ...wanted }
      : { x: 0.5 + 0.3 * Math.sin(time * 0.42), y: 0.58 + 0.17 * Math.sin(time * 0.67 + 1), ...wanted }
    if (focused !== null) {
      // Up close the light stays on the evidence and only leans towards the pointer.
      const [x, y] = view.aspect > 1 ? [0.62, 0.55] : [0.5, 0.4]
      target.x = x + (wanted ? (wanted.x - x) * 0.3 : 0)
      target.y = y + (wanted ? (wanted.y - y) * 0.3 : 0)
    }
    aim.x = damp(aim.x, target.x, wanted ? 9 : 2, dt)
    aim.y = damp(aim.y, target.y, wanted ? 9 : 2, dt)
    pose()
    const pace = touring ? 6 : focused === null ? 2.6 : 3.2
    for (const axis of ["x", "y", "z"] as const) {
      eye[axis] = damp(eye[axis], goalEye[axis], pace, dt)
      look[axis] = damp(look[axis], goalLook[axis], pace, dt)
    }
    view.position.copy(eye)
    view.lookAt(look)
    view.updateMatrixWorld()

    // The flashlight sits by your right shoulder and points wherever the pointer does.
    ray.set(aim.x * 2 - 1, 1 - aim.y * 2, 0.5).unproject(view).sub(eye).normalize()
    beam.position.copy(eye).addScaledVector(ray, -0.15)
    beam.position.y -= 0.12
    beam.position.x += 0.14
    beam.target.position.copy(eye).addScaledVector(ray, eye.distanceTo(look))
    beam.target.updateMatrixWorld()
    const near = THREE.MathUtils.clamp(eye.distanceTo(look) / 3.4, 0.12, 1)
    beam.intensity = 78 * near ** 1.75
    beam.angle = (touring ? 0.4 : 0.28) + (1 - near) * 0.22
    ray.copy(beam.target.position).sub(beam.position).normalize()
    for (const trace of traces) {
      const off = probe.copy(trace.position).sub(beam.position).normalize().angleTo(ray)
      trace.material.opacity = 0.34 * THREE.MathUtils.smoothstep(beam.angle - off, 0, beam.angle * 0.6)
    }

    const drift = air.attributes.position as THREE.BufferAttribute
    const lit = air.attributes.color as THREE.BufferAttribute
    for (let i = 0; i < motes; i++) {
      drift.setXYZ(i, drift.getX(i) + Math.sin(time * 0.3 + i) * 0.03 * dt, (drift.getY(i) + 0.012 * dt * (1 + (i % 3))) % 2, drift.getZ(i))
      probe.fromBufferAttribute(drift, i).sub(beam.position)
      const reach = probe.length()
      const level = 0.55 * THREE.MathUtils.smoothstep(beam.angle * 0.8 - probe.normalize().angleTo(ray), 0, beam.angle * 0.6) / Math.max(1, reach * reach * 0.5)
      lit.setXYZ(i, level, level * 0.94, level * 0.85)
    }
    drift.needsUpdate = lit.needsUpdate = true

    // One slow swing from red to blue every two and a half seconds: police light, but nowhere near a strobe.
    const swing = 0.5 + 0.5 * Math.sin(time * 2.5)
    patrol.color.lerpColors(PATROL[0], PATROL[1], swing)
    patrol.intensity = 0.03 + 0.06 * Math.abs(Math.cos(time * 2.5))
    blinds.glass.color.lerpColors(PATROL[0], PATROL[1], swing).lerp(new THREE.Color(0xffffff), 0.86)
    for (const fan of tower.fans) fan.rotation.z -= dt * 5
    net.lights.forEach((light, i) => { light.visible = i === 0 || Math.sin(time * (3 + i * 1.7) + i * 2) > -0.3 })
    drive.lights[1].visible = Math.sin(time * 7) > 0
    stick.lights[0].visible = Math.sin(time * 4) > 0
    markers.forEach(({ material }, i) => { material.emissiveIntensity = visited[i] ? 0.03 : 0.1 + 0.07 * Math.sin(time * 2.6 - i * 0.9) })
    if (time * 5 > tick) hex.draw(++tick)

    if (touring) return
    // The buttons ride on the evidence: each one frames its marker and its object together, never under 48px.
    hotspots.forEach((spot, i) => {
      const { at, marker } = STOPS[i]
      probe.set(marker[0], marker[1] + 0.06, marker[2]).project(view)
      const [mx, my] = [probe.x, probe.y]
      probe.set(...at).project(view)
      const pad = Math.max(24, height * 0.034)
      const w = (Math.abs(probe.x - mx) / 2) * width + pad * 2
      const h = (Math.abs(probe.y - my) / 2) * height + pad * 2
      const x = Math.min(width - w - 4, Math.max(4, ((probe.x + mx) / 4 + 0.5) * width - w / 2))
      const y = (0.5 - (probe.y + my) / 4) * height - h / 2
      spot.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
    })
  }

  const frame = (now: number) => {
    raf = 0
    if (!running || gone) return
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    resize()
    update(dt)
    renderer.render(scene, view)
    raf = requestAnimationFrame(frame)
  }

  const lost = (event: Event) => { event.preventDefault(); gone = true; onLost() }
  canvas.addEventListener("webglcontextlost", lost)

  /** Puts the camera where it should be at once, for when nobody saw it get there. */
  const snap = () => {
    pose()
    eye.copy(goalEye)
    look.copy(goalLook)
  }

  // First picture before anyone sees it, so the chapter never opens on a half-drawn room.
  resize()
  snap()
  update(0)
  for (const light of [bulb, street]) light.shadow.needsUpdate = true
  await renderer.compileAsync(scene, view)
  renderer.render(scene, view)

  return {
    run(on) {
      if (on && !running) snap()
      running = on
      last = 0
      if (on && !raf) raf = requestAnimationFrame(frame)
    },
    focus(index) { focused = index },
    tour(pose) {
      const changed = !touring !== !pose
      touring = pose
      if (!changed) return
      lens()
      snap()
    },
    spots(elements) { hotspots = elements },
    aim(at) { wanted = at },
    found(index, on) { visited[index] = on },
    dispose() {
      gone = true
      cancelAnimationFrame(raf)
      canvas.removeEventListener("webglcontextlost", lost)
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        object.geometry.dispose()
        for (const material of [object.material].flat() as THREE.MeshStandardMaterial[]) {
          for (const map of [material.map, material.normalMap, material.roughnessMap, material.emissiveMap]) map?.dispose()
          material.dispose()
        }
      })
      bounce.dispose()
      renderer.dispose()
    },
  }
}
