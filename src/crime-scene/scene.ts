// The Investigate chapter's 3D scene: a room at night where somebody's devices are being seized. You hold the flashlight.
// Built on its own into js/react/crime-scene.js and loaded only when the title has been entered, so the page never waits
// for three.js. about-chapters.tsx owns the words and the buttons; this file owns the room.
// Models and textures: Poly Haven (CC0), shrunk into models/crime-scene/. The rest is built in props.ts.
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { baggedPhone, barrierTape, cable, evidenceLabel, evidenceMarker, hardDrive, hexScreen, latentTrace, nightWindow, openTower, router, usbStick } from "./props"

const FILES = "models/crime-scene/"
const DESK_TOP = 0.787
const SHELF = 1.137

type Vec = [number, number, number]
/** Where each piece of evidence is, in the order of EVIDENCE in about-chapters.tsx, and where the camera goes to read it. */
const STOPS: { at: Vec; marker: Vec; turn: number; eye: Vec }[] = [
  { at: [-0.36, 1.0, -0.86], marker: [-0.63, DESK_TOP, -0.52], turn: 0.25, eye: [-0.27, 1.2, 0.1] }, // laptop
  { at: [0.36, 0.8, -0.56], marker: [0.2, DESK_TOP, -0.38], turn: -0.1, eye: [0.4, 1.28, -0.08] }, // hard drive
  { at: [-0.72, 0.02, 0.3], marker: [-0.92, 0, 0.36], turn: 0.3, eye: [-0.62, 0.62, 0.82] }, // phone
  { at: [0.34, 0.02, 0.26], marker: [0.18, 0, 0.24], turn: -0.1, eye: [0.37, 0.36, 0.62] }, // usb stick
  { at: [1.72, 1.2, -1.0], marker: [1.46, SHELF, -0.92], turn: -0.3, eye: [1.45, 1.4, -0.18] }, // router
]

export type CrimeScene = {
  /** Draws while true. */
  run: (on: boolean) => void
  /** Moves the camera to a piece of evidence, or back out to the room. */
  focus: (index: number | null) => void
  /** Pointer position on the canvas, 0 to 1 from the top left; null lets the flashlight wander. */
  aim: (at: { x: number; y: number } | null) => void
  /** Marks a piece as examined: its marker stops calling for attention. */
  found: (index: number, on: boolean) => void
  dispose: () => void
}

const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt))

/** Resolves once everything is loaded, compiled and drawn once. Rejects when WebGL or a file is missing. */
export async function createCrimeScene(canvas: HTMLCanvasElement, hotspots: HTMLElement[], onLost: () => void): Promise<CrimeScene> {
  const small = Math.min(innerWidth, innerHeight) < 600
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x070a14)
  scene.fog = new THREE.Fog(0x070a14, 4.5, 9)
  const studio = new THREE.PMREMGenerator(renderer)
  const environment = studio.fromScene(new RoomEnvironment(), 0.04)
  studio.dispose()
  scene.environment = environment.texture
  scene.environmentIntensity = 0.075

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
    object.traverse((child) => { child.castShadow = child.receiveShadow = true })
    return object
  }
  const names = ["desk", "laptop", "lamp", "box", "camera", "board", "shelves", "stool", "clipboard"] as const
  let models: THREE.Group[], floorMap: THREE.Texture, floorBumps: THREE.Texture, wallMap: THREE.Texture, wallBumps: THREE.Texture
  try {
    [models, floorMap, floorBumps, wallMap, wallBumps] = await Promise.all([
      Promise.all(names.map(model)), surface("floor", [3.4, 2.6], true), surface("floor-n", [3.4, 2.6]), surface("wall", [3, 1.4], true), surface("wall-n", [3, 1.4]),
    ])
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const [desk, laptop, lamp, box, camera35, board, shelves, stool, clipboard] = models
  const place = (object: THREE.Object3D, [x, y, z]: Vec, turn = 0, scale = 1) => {
    object.position.set(x, y, z)
    object.rotation.y = turn
    object.scale.setScalar(scale)
    scene.add(object)
    return object
  }

  // The room
  const plane = (width: number, height: number, material: THREE.Material, at: Vec, rotation: Vec) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
    mesh.position.set(...at)
    mesh.rotation.set(...rotation)
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const plaster = new THREE.MeshStandardMaterial({ map: wallMap, normalMap: wallBumps, color: 0x8d9ac4, roughness: 0.92 })
  plane(9, 7, new THREE.MeshStandardMaterial({ map: floorMap, normalMap: floorBumps, color: 0xb4b9cc, roughness: 0.42 }), [0, 0, 1.2], [-Math.PI / 2, 0, 0])
  plane(9, 3.4, plaster, [0, 1.7, -1.45], [0, 0, 0])
  plane(7, 3.4, plaster, [-2.75, 1.7, 1.6], [0, Math.PI / 2, 0])
  plane(7, 3.4, plaster, [2.75, 1.7, 1.6], [0, -Math.PI / 2, 0])
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(9, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: 0x20263a, roughness: 0.7 }))
  skirting.position.set(0, 0.05, -1.44)
  scene.add(skirting)
  const blinds = nightWindow(1.25, 1.0)
  place(blinds.group, [0.42, 1.88, -1.4])

  // The furniture and the police kit
  place(desk, [0, 0, -0.8])
  place(laptop, [-0.36, DESK_TOP, -0.86], 0.14, 0.62)
  place(lamp, [0.9, DESK_TOP, -1.12], 2.2, 0.9)
  place(camera35, [-0.86, DESK_TOP, -0.62], 0.5, 1.15)
  place(shelves, [1.86, 0, -1.12], 0, 0.088)
  place(stool, [1.12, 0, 0.02], 0.4)
  place(clipboard, [1.12, 0.462, 0.02], -0.5)
  place(box, [-1.72, 0, 0.3], 0.35, 1.2)
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshStandardMaterial({ map: evidenceLabel(), roughness: 0.8 }))
  label.position.set(0, 0.17, 0.236)
  box.add(label)

  const tower = openTower()
  place(tower.group, [-1.52, 0, -0.62], -1.15)
  board.scale.setScalar(0.86)
  board.rotation.y = Math.PI / 2
  tower.tray.add(board)

  const drive = hardDrive()
  place(drive.group, [0.33, DESK_TOP, -0.56], 0.08)
  const phone = baggedPhone()
  place(phone.group, [-0.71, 0, 0.3], 0.3, 1.25)
  const stick = usbStick()
  place(stick.group, [0.34, 0, 0.26], 0.7, 1.5)
  const net = router()
  place(net.group, [1.74, SHELF, -1.02], -0.12)
  scene.add(cable([[0.53, 0.804, -0.6], [0.47, 0.792, -0.76], [0.16, 0.792, -0.93], [-0.05, 0.792, -0.86], [-0.17, 0.806, -0.87]]))
  scene.add(cable([[1.7, 1.16, -1.12], [1.5, 0.9, -1.3], [1.2, 0.3, -1.36], [0.9, 0.03, -1.3], [0.3, 0.02, -1.36]]))
  scene.add(barrierTape(new THREE.Vector3(-2.7, 0.86, 1.3), new THREE.Vector3(2.7, 1.0, 1.05), 0.13))
  scene.add(barrierTape(new THREE.Vector3(1.05, 2.66, -1.38), new THREE.Vector3(2.7, 1.72, -0.9), 0.05))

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
    place(tent.group, marker, turn, i === 3 ? 0.8 : 1)
    return tent
  })

  // Prints and footprints that only answer to the flashlight
  const traces = ([
    ["finger", 0.09, [-0.12, DESK_TOP + 0.002, -0.4], 0.3], ["finger", 0.09, [0.02, DESK_TOP + 0.002, -0.42], -0.2], ["finger", 0.08, [0.72, DESK_TOP + 0.002, -0.46], 0.5],
    ["shoe", 0.12, [1.75, 0.004, 0.75], 0.9], ["shoe", 0.12, [1.38, 0.004, 0.78], 1.05], ["shoe", 0.12, [0.95, 0.004, 0.45], 1.2], ["shoe", 0.12, [-0.12, 0.004, 0.42], 1.0], ["shoe", 0.12, [-0.45, 0.004, 0.14], 1.15],
  ] as ["finger" | "shoe", number, Vec, number][]).map(([kind, size, at, turn]) => {
    const trace = latentTrace(kind, size)
    trace.position.set(...at)
    trace.rotation.z = turn
    scene.add(trace)
    return trace
  })

  // Light: moonlight, the desk lamp, a police car outside, the laptop's glow, and the flashlight you hold
  scene.add(new THREE.HemisphereLight(0x5a6fd0, 0x0c0d18, 0.5))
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
  const bulb = spot(0xffb45e, 4, [0.66, 1.38, -0.95], [0.5, 0.7, -0.78], 1.0, 0.7, 3)
  bulb.shadow.mapSize.setScalar(512)
  const patrol = spot(0xff3040, 26, [1.0, 2.3, -4.2], [-0.5, 0.2, 0.9], 0.42, 0.5, 11)
  patrol.shadow.mapSize.setScalar(small ? 512 : 1024)
  const glow = new THREE.PointLight(0x8fd8ff, 0.35, 1.6, 1.8)
  glow.position.set(-0.32, 1.05, -0.55)
  scene.add(glow)
  const beam = spot(0xfff1d6, 34, [0, 1.4, 2.6], [0, 0.6, -0.6], 0.2, 0.55, 9)
  beam.shadow.mapSize.setScalar(small ? 512 : 1024)
  // Nothing these two shine on ever moves, so their shadows are drawn once.
  for (const light of [bulb, patrol]) light.shadow.autoUpdate = false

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
  let width = 0, height = 0, raf = 0, last = 0, time = 0, tick = 0, running = false, gone = false

  const resize = () => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    if (clientWidth === width && clientHeight === height) return
    width = clientWidth
    height = clientHeight
    renderer.setSize(width, height, false)
    view.aspect = width / height
    // A tall screen sees a narrow slice of the room, so step back and look a little lower to keep all five pieces in it.
    const tall = THREE.MathUtils.clamp((1.35 - view.aspect) / 0.9, 0, 1)
    // On a short, wide one the dock would cover the evidence on the floor, so look down until that clears it.
    const short = tall ? 0 : THREE.MathUtils.clamp((640 - height) / 250, 0, 1)
    view.fov = 40 + tall * 20 + short * 7
    home.eye.set(0.05, 1.72 + tall * 0.4, 3.3 + tall * 1.4)
    home.look.set(-0.02 + tall * 0.2, 0.72 - tall * 0.34 - short * 0.42, -0.5)
    renderer.toneMappingExposure = 1.15 + tall * 0.45
    view.updateProjectionMatrix()
  }

  const pose = () => {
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
    const target = { x: 0.5 + 0.3 * Math.sin(time * 0.42), y: 0.58 + 0.17 * Math.sin(time * 0.67 + 1), ...wanted }
    if (focused !== null) {
      // Up close the light stays on the evidence and only leans towards the pointer.
      const [x, y] = view.aspect > 1 ? [0.62, 0.55] : [0.5, 0.4]
      target.x = x + (wanted ? (wanted.x - x) * 0.3 : 0)
      target.y = y + (wanted ? (wanted.y - y) * 0.3 : 0)
    }
    aim.x = damp(aim.x, target.x, wanted ? 9 : 2, dt)
    aim.y = damp(aim.y, target.y, wanted ? 9 : 2, dt)
    pose()
    const pace = focused === null ? 2.6 : 3.2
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
    beam.intensity = 34 * near ** 1.75
    beam.angle = 0.2 + (1 - near) * 0.22
    ray.copy(beam.target.position).sub(beam.position).normalize()
    for (const trace of traces) {
      const off = probe.copy(trace.position).sub(beam.position).normalize().angleTo(ray)
      trace.material.opacity = 0.6 * THREE.MathUtils.smoothstep(beam.angle - off, 0, beam.angle * 0.6)
    }

    // One slow swing from red to blue every two and a half seconds: police light, but nowhere near a strobe.
    const swing = 0.5 + 0.5 * Math.sin(time * 2.5)
    patrol.color.lerpColors(PATROL[0], PATROL[1], swing)
    patrol.intensity = 16 + 16 * Math.abs(Math.cos(time * 2.5))
    blinds.glass.color.lerpColors(PATROL[0], PATROL[1], swing).lerp(new THREE.Color(0xffffff), 0.55)
    for (const fan of tower.fans) fan.rotation.z -= dt * 5
    net.lights.forEach((light, i) => { light.visible = i === 0 || Math.sin(time * (3 + i * 1.7) + i * 2) > -0.3 })
    drive.lights[1].visible = Math.sin(time * 7) > 0
    stick.lights[0].visible = Math.sin(time * 4) > 0
    markers.forEach(({ material }, i) => { material.emissiveIntensity = visited[i] ? 0.1 : 0.34 + 0.2 * Math.sin(time * 2.6 - i * 0.9) })
    if (time * 5 > tick) hex.draw(++tick)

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

  // First picture before anyone sees it, so the chapter never opens on a half-drawn room.
  resize()
  pose()
  eye.copy(goalEye)
  look.copy(goalLook)
  update(0)
  for (const light of [bulb, patrol]) light.shadow.needsUpdate = true
  await renderer.compileAsync(scene, view)
  renderer.render(scene, view)

  return {
    run(on) {
      running = on
      last = 0
      if (on && !raf) raf = requestAnimationFrame(frame)
    },
    focus(index) { focused = index },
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
      environment.dispose()
      renderer.dispose()
    },
  }
}
