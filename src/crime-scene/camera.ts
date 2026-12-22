// The camera: where it wants to be, and how it gets there.
import * as THREE from "three"
import { STOPS } from "./furniture"
import type { Pose } from "./messages"

const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt))

export function createCamera(renderer: THREE.WebGLRenderer) {
  const view = new THREE.PerspectiveCamera(38, 1, 0.05, 20)
  const home = { eye: new THREE.Vector3(), look: new THREE.Vector3() }
  const eye = new THREE.Vector3()
  const look = new THREE.Vector3()
  const goalEye = new THREE.Vector3()
  const goalLook = new THREE.Vector3()
  const towards = new THREE.Vector3()
  const aim = { x: 0.5, y: 0.5 }
  let wanted: { x: number; y: number } | null = null
  let focused: number | null = null
  let touring: Pose | null = null
  let height = 1

  const lens = () => {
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

  const setGoal = () => {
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
      goalEye.sub(goalLook).multiplyScalar(Math.max(1, 1.15 / view.aspect)).add(goalLook)
      // Keep the object clear of the words: they sit at the top left, or along the bottom of a tall screen.
      if (view.aspect > 1) goalLook.x -= goalEye.distanceTo(goalLook) * 0.13
      else goalLook.z += goalEye.distanceTo(goalLook) * 0.16
    }
    const sway = stop ? 0.03 : 0.16
    goalEye.x += (aim.x - 0.5) * sway * 2
    goalEye.y -= (aim.y - 0.5) * sway
  }

  /** Puts the camera where it should be at once, for when nobody saw it get there. */
  const snap = () => {
    setGoal()
    eye.copy(goalEye)
    look.copy(goalLook)
  }

  /** Where the flashlight points on the screen: at the pointer, or wandering when there is none. */
  const steer = (time: number, dt: number) => {
    let { x, y } = wanted ?? (touring
      ? { x: 0.56 + 0.12 * Math.sin(time * 0.42), y: 0.42 + 0.06 * Math.sin(time * 0.67 + 1) }
      : { x: 0.5 + 0.3 * Math.sin(time * 0.42), y: 0.58 + 0.17 * Math.sin(time * 0.67 + 1) })
    if (focused !== null) {
      // Up close the light stays on the evidence and only leans towards the pointer.
      const [restX, restY] = view.aspect > 1 ? [0.62, 0.55] : [0.5, 0.4]
      x = restX + (wanted ? (wanted.x - restX) * 0.3 : 0)
      y = restY + (wanted ? (wanted.y - restY) * 0.3 : 0)
    }
    aim.x = damp(aim.x, x, wanted ? 9 : 2, dt)
    aim.y = damp(aim.y, y, wanted ? 9 : 2, dt)
  }

  return {
    view, eye, towards, snap,
    get touring() { return touring !== null },
    /** How far away the thing it looks at is. */
    get distance() { return eye.distanceTo(look) },
    resize(width: number, newHeight: number) {
      height = newHeight
      view.aspect = width / height
      lens()
    },
    update(time: number, dt: number) {
      steer(time, dt)
      setGoal()
      const pace = touring ? 6 : focused === null ? 2.6 : 3.2
      for (const axis of ["x", "y", "z"] as const) {
        eye[axis] = damp(eye[axis], goalEye[axis], pace, dt)
        look[axis] = damp(look[axis], goalLook[axis], pace, dt)
      }
      view.position.copy(eye)
      view.lookAt(look)
      view.updateMatrixWorld()
      towards.set(aim.x * 2 - 1, 1 - aim.y * 2, 0.5).unproject(view).sub(eye).normalize()
    },
    aim(at: { x: number; y: number } | null) { wanted = at },
    focus(index: number | null) { focused = index },
    tour(pose: Pose | null) {
      const changed = !touring !== !pose
      touring = pose
      if (!changed) return
      lens()
      snap()
    },
  }
}
