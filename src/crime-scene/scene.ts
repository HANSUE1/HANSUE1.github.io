// The 3D room: a place at night where somebody's devices are being seized. You hold the flashlight. The Investigate
// chapter looks for evidence in it (src/components/chapters/investigate.tsx), and the page below walks the camera through
// it (src/islands/room.ts). It runs in a worker (worker.ts), so there is no document or window here.
import * as THREE from "three"
import { loadAssets } from "./assets"
import { createCamera } from "./camera"
import { furnish, STOPS } from "./furniture"
import { lightRoom } from "./lighting"
import type { Box, Controls, Reply, Start } from "./messages"
import { createPace } from "./pace"

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Resolves once everything is loaded, compiled and drawn once. Rejects when WebGL or a file is missing. */
export async function createCrimeScene({ canvas, files, small, pixelRatio, ...size }: Start, reply: (message: Reply) => void): Promise<Controls> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(pixelRatio)
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x050506)
  const { blinds, tower, drive, stick, net, hex, markers, traces } = furnish(scene, await loadAssets(files))
  const lights = lightRoom(scene, small)
  const camera = createCamera(renderer)
  const visited = STOPS.map(() => false)

  let { width, height } = size
  let resized = true, share = 1
  let raf = 0, last = 0, time = 0, tick = 0, running = false, gone = false

  // Both of these clear the canvas, so they wait for a frame that draws it again.
  const applySize = () => {
    if (!resized) return
    resized = false
    renderer.setPixelRatio(pixelRatio * share)
    renderer.setSize(width, height, false)
    camera.resize(width, height)
  }
  const pace = createPace((next) => { share = next; resized = true }, () => reply(["slow"]))

  /** The buttons on the page ride on the evidence: each frames its marker and its object together, never under 48px. */
  const probe = new THREE.Vector3()
  const spotBoxes = () => STOPS.map(({ at, marker }): Box => {
    probe.set(marker[0], marker[1] + 0.06, marker[2]).project(camera.view)
    const [mx, my] = [probe.x, probe.y]
    probe.set(...at).project(camera.view)
    const pad = Math.max(24, height * 0.034)
    const w = (Math.abs(probe.x - mx) / 2) * width + pad * 2
    const h = (Math.abs(probe.y - my) / 2) * height + pad * 2
    const x = Math.min(width - w - 4, Math.max(4, ((probe.x + mx) / 4 + 0.5) * width - w / 2))
    const y = (0.5 - (probe.y + my) / 4) * height - h / 2
    return [x, y, w, h].map((value) => Math.round(value * 10) / 10) as Box
  })

  const update = (dt: number) => {
    time += dt
    camera.update(time, dt)
    lights.pointFlashlight(camera.eye, camera.towards, camera.distance, camera.touring, traces)
    lights.driftDust(time, dt)
    lights.swingPatrol(time, blinds.glass)
    for (const fan of tower.fans) fan.rotation.z -= dt * 5
    net.lights.forEach((light, i) => { light.visible = i === 0 || Math.sin(time * (3 + i * 1.7) + i * 2) > -0.3 })
    drive.lights[1].visible = Math.sin(time * 7) > 0
    stick.lights[0].visible = Math.sin(time * 4) > 0
    markers.forEach(({ material }, i) => { material.emissiveIntensity = visited[i] ? 0.03 : 0.1 + 0.07 * Math.sin(time * 2.6 - i * 0.9) })
    if (time * 5 > tick) hex.draw(++tick)
  }

  const frame = (now: number) => {
    raf = 0
    if (!running || gone) return
    if (last) pace.frame(now - last)
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    applySize()
    update(dt)
    renderer.render(scene, camera.view)
    if (!camera.touring) reply(["spots", spotBoxes()])
    raf = requestAnimationFrame(frame)
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault()
    gone = true
    reply(["lost"])
  })

  /**
   * Gets everything onto the graphics card before anyone looks. The same card draws the page, one job at a time, so a big
   * job here would freeze the scrolling there: this hands over one small piece, then lets the page have a turn.
   */
  const warmUp = async () => {
    const turn = async (ms: number) => {
      renderer.getContext().flush()
      await pause(ms)
    }
    const things: (THREE.Mesh | THREE.Points)[] = []
    const looks = new Map<THREE.Material, THREE.Object3D>()
    const maps = new Set<THREE.Texture>([scene.environment!])
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
      things.push(object)
      for (const material of [object.material].flat() as THREE.Material[]) {
        looks.set(material, object)
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) maps.add(value)
      }
    })

    // Shaders compile in the background while the pictures go up.
    const pictures = [...maps]
    const wearers = [...new Set(looks.values())]
    for (let i = 0; i < Math.max(pictures.length, wearers.length); i++) {
      if (wearers[i]) renderer.compile(wearers[i], camera.view, scene)
      if (pictures[i]) renderer.initTexture(pictures[i])
      await turn(4)
    }
    await renderer.compileAsync(scene, camera.view)
    // Drawn whether in view or not: what is out of view would otherwise be sent when the camera first turns to it.
    for (const thing of things) thing.visible = false
    for (let i = 0; i < things.length; i += 12) {
      const batch = things.slice(i, i + 12)
      for (const thing of batch) { thing.visible = true; thing.frustumCulled = false }
      lights.castFixedShadows()
      renderer.render(scene, camera.view)
      for (const thing of batch) { thing.visible = false; thing.frustumCulled = true }
      await turn(12)
    }
    for (const thing of things) thing.visible = true
    lights.castFixedShadows()
    renderer.render(scene, camera.view)
  }

  applySize()
  camera.snap()
  update(0)
  await warmUp()

  return {
    run(on) {
      if (on && !running) camera.snap()
      running = on
      last = 0
      pace.restart()
      if (on && !raf) raf = requestAnimationFrame(frame)
    },
    resize(newWidth, newHeight) {
      if (newWidth === width && newHeight === height) return
      width = newWidth
      height = newHeight
      resized = true
    },
    focus: camera.focus,
    tour: camera.tour,
    aim: camera.aim,
    found(index, on) { visited[index] = on },
  }
}
