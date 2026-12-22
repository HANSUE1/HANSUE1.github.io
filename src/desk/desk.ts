// The still lifes under the desk lamp: the portfolio's own 3D, next to the crime scene of the Investigate chapter.
// One renderer draws every scene into the 2D canvas the page gives it, so the page keeps a single WebGL context for all
// of them. js/desk.js decides what to draw and when; tools/desk-posters.py prints the still pictures in images/desk/.
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { hardDrive, usbStick } from "../crime-scene/props"

type Vec = [number, number, number]
type Thing = "laptop" | "lamp" | "camera" | "clipboard" | "board" | "drive" | "stick"
/** Where something lies: x, y, z, its turn, its size, and a tilt for what does not lie flat. */
type Spot = [x: number, y: number, z: number, turn: number, scale: number, tilt?: number]
type Shot = {
  size: [number, number] // of the printed picture; the camera is set up for this shape
  eye: Vec
  look: Vec
  fov: number
  bulb: Vec
  things: Partial<Record<Thing, Spot>>
  /** What turns as the page scrolls, and how far to either side. */
  turns?: [Thing, number]
  /** Where the camera goes for a closer look. */
  near?: { eye: Vec; look: Vec }
}

const laptop = (turn: number): Shot => ({
  size: [1200, 880], eye: [0.02, 0.36, 0.98], look: [0, 0.15, 0], fov: 31, bulb: [0.42, 0.66, 0.05],
  things: { laptop: [0, 0, 0, turn, 0.62] }, turns: ["laptop", 0.34], near: { eye: [0, 0.27, 0.6], look: [0, 0.205, -0.08] },
})

/** Named after their pictures in images/desk/. */
export const SHOTS: Record<string, Shot> = {
  hero: {
    size: [1920, 1200], eye: [-0.08, 0.42, 1.16], look: [0.05, 0.24, 0], fov: 38, bulb: [0.7, 0.66, -0.2],
    things: { laptop: [0.32, 0, -0.05, -0.28, 0.62], lamp: [0.86, 0, -0.36, 2.75, 0.95], camera: [-0.12, 0, 0.3, 0.7, 1.15] },
  },
  "hero-tall": {
    size: [900, 860], eye: [0.1, 0.44, 1.3], look: [0.38, 0.2, 0], fov: 36, bulb: [0.7, 0.66, -0.2],
    things: { laptop: [0.32, 0, -0.05, -0.2, 0.62], lamp: [0.78, 0, -0.36, 2.75, 0.95], camera: [0.1, 0, 0.36, 0.7, 1] },
  },
  barangay: laptop(0.28),
  scraper: laptop(-0.3),
  portfolio: laptop(0.22),
  clipboard: {
    size: [1000, 1000], eye: [0, 0.66, 0.66], look: [0, 0.02, 0.01], fov: 36, bulb: [0.22, 0.52, -0.12],
    things: { clipboard: [0, 0.005, 0, 0.3, 1] }, turns: ["clipboard", 0.25],
  },
  parts: {
    size: [1000, 900], eye: [0.02, 0.58, 0.62], look: [0.02, 0.02, 0.01], fov: 37, bulb: [0.2, 0.46, -0.14],
    things: { board: [-0.06, 0, -0.04, 0.4, 1], drive: [0.16, 0, 0.09, -0.3, 1], stick: [-0.02, 0, 0.17, 0.9, 1.3] }, turns: ["board", 0.12],
  },
  camera: {
    size: [1100, 860], eye: [0, 0.2, 0.52], look: [0, 0.055, 0], fov: 32, bulb: [0.34, 0.5, 0.02],
    things: { camera: [0, 0, 0, 0.55, 1.3] }, turns: ["camera", 0.4],
  },
  lamp: {
    size: [900, 1000], eye: [0, 0.44, 1.7], look: [0, 0.37, 0], fov: 33, bulb: [-0.1, 0.6, 0.1],
    things: { lamp: [0.1, 0, -0.05, 2.6, 1.05] }, turns: ["lamp", 0.2],
  },
}

const NIGHT = 0x0c0a08 // --night in css/main.css, so the pictures melt into the page
const FILES = "models/crime-scene/"
export type Draw = {
  shot: string
  /** The picture on the laptop's screen. */
  screen?: string
  /** Pointer, -1 to 1 across the window. */
  x: number
  y: number
  /** How far it has scrolled through the window, -1 to 1. */
  scroll: number
  /** 0 to 1: how close the camera has come to its `near`. */
  zoom: number
  /** The printed picture's shape, and the object-position it is cropped at (0 to 1): the drawing covers its box alike. */
  aspect: number
  crop: [number, number]
}

export function createDesk(onLost: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.domElement.addEventListener("webglcontextlost", onLost)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT)
  scene.fog = new THREE.Fog(NIGHT, 2.4, 4.6)
  const studio = new THREE.PMREMGenerator(renderer)
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture
  studio.dispose()
  scene.environmentIntensity = 0.12

  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.42, dithering: true }))
  table.rotation.x = -Math.PI / 2
  table.receiveShadow = true
  scene.add(table)

  const light = (color: number, power: number, at: Vec, angle: number, softness: number) => {
    const spot = new THREE.SpotLight(color, power, 8, angle, softness, 1.6)
    spot.position.set(...at)
    spot.castShadow = true
    spot.shadow.mapSize.setScalar(1024)
    spot.shadow.bias = -0.0012
    spot.shadow.radius = 5
    scene.add(spot, spot.target)
    return spot
  }
  const bulb = light(0xffb066, 9, [0, 1, 0], 1, 0.9)
  light(0x9db4ff, 5, [-2.4, 1.8, -1.2], 0.5, 1) // a cold window far behind
  light(0xffd9b0, 4, [0.2, 2.2, 2.2], 0.45, 1) // the room

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const textures = new THREE.TextureLoader()
  const things = new Map<Thing, Promise<THREE.Object3D>>()
  const here = new Map<Thing, THREE.Object3D>()
  const screens = new Map<string, THREE.Texture>()
  const display = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })
  let displayShape = 4 / 3

  const fetchThing = (name: Thing) => {
    let ready = things.get(name)
    if (!ready) {
      ready = (async () => {
        const object = name === "drive" ? hardDrive().group : name === "stick" ? usbStick().group : (await loader.loadAsync(`${FILES}${name}.glb`)).scene
        object.traverse((child) => {
          child.castShadow = child.receiveShadow = true
          if (child instanceof THREE.Mesh && (child.material as THREE.Material).name === "classic_laptop_screen") fitDisplay(child)
        })
        // Around it, so a turn or tilt set per scene keeps the model's own.
        const holder = new THREE.Group().add(object)
        holder.visible = false
        scene.add(holder)
        here.set(name, holder)
        return holder
      })()
      things.set(name, ready)
    }
    return ready
  }

  // The laptop's screen is a flat panel without texture coordinates of its own: lay them across it from its own box.
  const fitDisplay = (panel: THREE.Mesh) => {
    const geometry = panel.geometry as THREE.BufferGeometry
    const at = geometry.attributes.position as THREE.BufferAttribute
    const { min, max } = new THREE.Box3().setFromBufferAttribute(at)
    const uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) {
      uv[i * 2] = (at.getX(i) - min.x) / (max.x - min.x)
      uv[i * 2 + 1] = (at.getY(i) - min.y) / (max.y - min.y)
    }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
    displayShape = (max.x - min.x) / (max.y - min.y)
    panel.material = display
    panel.castShadow = false
  }

  /** Loads what a scene needs. Drawing it before this has resolved is an error. */
  const prepare = async (shot: string, screen?: string) => {
    await Promise.all((Object.keys(SHOTS[shot].things) as Thing[]).map(fetchThing))
    if (screen && !screens.has(screen)) {
      const map = await textures.loadAsync(screen)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      // Fill the screen, cropping whichever side is too long.
      const shape = map.image.width / map.image.height / displayShape
      if (shape < 1) { map.repeat.y = shape; map.offset.y = (1 - shape) * 0.3 } else { map.repeat.x = 1 / shape; map.offset.x = (1 - 1 / shape) / 2 }
      screens.set(screen, map)
    }
    if (screen) display.map = screens.get(screen)!
    stage(shot)
    await renderer.compileAsync(scene, camera)
  }

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 20)
  let staged = ""
  const stage = (name: string) => {
    if (staged === name) return
    staged = name
    const { things: placed, bulb: at, look } = SHOTS[name]
    here.forEach((object, thing) => {
      const spot = placed[thing]
      object.visible = Boolean(spot)
      if (!spot) return
      object.position.set(spot[0], spot[1], spot[2])
      object.rotation.set(spot[5] ?? 0, spot[3], 0)
      object.scale.setScalar(spot[4])
    })
    bulb.position.set(...at)
    bulb.target.position.set(look[0], 0, look[2] + 0.1)
  }

  const draw = (target: HTMLCanvasElement, { shot: name, screen, x, y, scroll, zoom, aspect, crop }: Draw) => {
    const { width, height } = target
    const paint = target.getContext("2d")
    if (!width || !height || !paint) return
    const shot = SHOTS[name]
    stage(name)
    if (screen) display.map = screens.get(screen) ?? null
    // Coming closer, it also turns to face the camera.
    if (shot.turns) here.get(shot.turns[0])!.rotation.y = (shot.things[shot.turns[0]]![3] + shot.turns[1] * scroll) * (1 - zoom)
    const mix = (from: Vec, to: Vec | undefined) => from.map((side, i) => side + ((to?.[i] ?? side) - side) * zoom) as Vec
    const eye = mix(shot.eye, shot.near?.eye), look = mix(shot.look, shot.near?.look)
    // The lamp leans a little towards the pointer, and so does whoever is looking.
    bulb.target.position.set(shot.look[0] + x * 0.12, 0, shot.look[2] + 0.1 + y * 0.1)
    const reach = Math.hypot(eye[0] - look[0], eye[2] - look[2])
    camera.position.set(eye[0] + x * 0.07 * reach, eye[1] - y * 0.04 * reach, eye[2])
    camera.lookAt(...look)
    camera.fov = shot.fov
    // The same as object-fit: cover on the printed picture.
    const full = Math.max(width, height * aspect)
    camera.aspect = aspect
    camera.setViewOffset(full, full / aspect, (full - width) * crop[0], (full / aspect - height) * crop[1], width, height)
    // Scenes of different sizes share the drawing buffer, which only ever grows.
    const buffer = renderer.domElement
    if (buffer.width < width || buffer.height < height) renderer.setSize(Math.max(buffer.width, width), Math.max(buffer.height, height), false)
    renderer.setViewport(0, 0, width, height)
    renderer.render(scene, camera)
    paint.drawImage(buffer, 0, buffer.height - height, width, height, 0, 0, width, height)
  }

  return { prepare, draw }
}
export type Desk = ReturnType<typeof createDesk>
