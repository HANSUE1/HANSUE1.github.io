// What the hand-made props share: a canvas to draw labels and screens on, a few materials, and two shapes. Sizes are in
// metres, small things a little larger than life.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

export const LABEL_FONT = '"Arial Narrow", Arial, sans-serif'

export type Draw = (context: OffscreenCanvasRenderingContext2D, width: number, height: number) => void

/** Not in the worker but on the page itself, which is how browsers without OffscreenCanvas run the room (room.ts). */
export const IN_PAGE = typeof document !== "undefined"

/** A canvas to draw on that stays off the graphics card, where painting these held up the page while it loaded. */
export function sketch(width: number, height: number) {
  const canvas = IN_PAGE ? Object.assign(document.createElement("canvas"), { width, height }) : new OffscreenCanvas(width, height)
  return { canvas, context: canvas.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D }
}

export function drawn(width: number, height: number, draw: Draw) {
  const { canvas, context } = sketch(width, height)
  draw(context, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export const plastic = (color: number, roughness = 0.55) => new THREE.MeshStandardMaterial({ color, roughness })
export const metal = (color: number, roughness = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.9 })
export const led = (color: number) => new THREE.MeshBasicMaterial({ color, toneMapped: false })

export function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

export const box = (w: number, h: number, d: number, radius = 0.003) => new RoundedBoxGeometry(w, h, d, 2, radius)

export function cable(points: [number, number, number][], color = 0x101216, radius = 0.004) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 10, radius, 7), plastic(color, 0.6))
  mesh.castShadow = true
  return mesh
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
