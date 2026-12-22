// Loads the room's models and textures. All from Poly Haven (CC0), shrunk into models/crime-scene/.
import * as THREE from "three"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { IN_PAGE, sketch } from "./props/kit"

const MODELS = ["desk", "laptop", "lamp", "box", "camera", "board", "shelves", "chair", "clipboard", "books", "clock", "crate", "meter", "plant", "radio", "screwdrivers", "thermos"] as const

export type Assets = Awaited<ReturnType<typeof loadAssets>>

/** Rejects if any file is missing. */
export async function loadAssets(files: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // A worker has no <img>, so there pictures arrive as bitmaps. Those cannot be flipped later, only while they are decoded.
  const picture = (name: string, imageOrientation: "flipY" | "none"): Promise<ImageBitmap | HTMLImageElement> => {
    const loader = IN_PAGE ? new THREE.ImageLoader() : new THREE.ImageBitmapLoader().setOptions({ imageOrientation, premultiplyAlpha: "none" })
    return loader.loadAsync(`${files}${name}.webp`)
  }

  const model = async (name: (typeof MODELS)[number]) => {
    const { scene: object } = await loader.loadAsync(`${files}${name}.glb`)
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      child.castShadow = child.receiveShadow = true
      const material = child.material as THREE.MeshPhysicalMaterial
      if (!material.transmission) return
      // Real refraction would draw the whole room a second time for the sake of a clock and a lens. Thin glass looks the same here.
      child.castShadow = false
      child.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, transparent: true, opacity: 0.08, depthWrite: false })
    })
    return [name, object] as const
  }
  const surface = async (name: string, repeat: [number, number], color = false) => {
    const map = new THREE.Texture(await picture(name, "flipY"))
    map.flipY = IN_PAGE
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(...repeat)
    map.anisotropy = 4
    if (color) map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    return map
  }

  /** The light that comes from all around, ready blurred for every roughness by tools/bake-light.py, which explains the picture. */
  const softLight = async () => {
    const atlas = await picture("light-baked", "none")
    const context = sketch(atlas.width, atlas.height).context
    context.drawImage(atlas, 0, 0)
    const side = atlas.width / 6
    const faces = (size: number, top: number) => Array.from({ length: 6 }, (_, face) => context.getImageData(face * size, top, size, size))
    const cube = new THREE.CubeTexture(faces(side, 0))
    // three.js reads the size of the first level and the number of all levels off this list, though it starts at the second.
    // So the first entry says how large the level before it is, and one level that is never looked at brings up the count.
    const levels: { width: number; image: ImageData[] }[] = []
    let top = side
    for (let size = side / 2; size >= 4; size /= 2) {
      levels.push({ width: levels.length ? size : side, image: faces(size, top) })
      top += size
    }
    cube.mipmaps = levels as unknown as typeof cube.mipmaps
    cube.colorSpace = THREE.SRGBColorSpace
    cube.minFilter = THREE.LinearMipmapLinearFilter
    cube.generateMipmaps = false
    cube.isPMREMTexture = true
    cube.needsUpdate = true
    return cube
  }

  const [models, floor, floorBumps, floorGloss, wall, wallBumps, light] = await Promise.all([
    Promise.all(MODELS.map(model)),
    surface("floor", [4, 3.1], true), surface("floor-n", [4, 3.1]), surface("floor-r", [4, 3.1]),
    surface("wall", [6, 2.3], true), surface("wall-n", [6, 2.3]),
    softLight(),
  ])
  return {
    models: Object.fromEntries(models) as Record<(typeof MODELS)[number], THREE.Group>,
    surfaces: { floor, floorBumps, floorGloss, wall, wallBumps, light },
  }
}
