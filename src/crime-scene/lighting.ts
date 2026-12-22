// Light: the desk lamp, the street, a police car outside, the laptop's glow, and the flashlight you hold.
import * as THREE from "three"
import { WALL } from "./furniture"
import type { Vec } from "./messages"
import type { latentTrace } from "./props/police"
import { drawn } from "./props/kit"

const PATROL = [new THREE.Color(0xff2436), new THREE.Color(0x2b52ff)]
const WHITE = new THREE.Color(0xffffff)

/** What a flashlight really throws: a hot middle, a dimmer ring, uneven glass. */
const beamPattern = () => drawn(256, 256, (c, w, h) => {
  const glow = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  for (const [at, level] of [[0, 255], [0.16, 240], [0.34, 168], [0.52, 116], [0.72, 78], [0.88, 34], [1, 0]]) glow.addColorStop(at, `rgb(${level},${level},${level})`)
  c.fillStyle = glow
  c.fillRect(0, 0, w, h)
  c.lineWidth = 9
  for (const [r, shade] of [[0.31, "rgba(255,255,255,.05)"], [0.43, "rgba(0,0,0,.05)"], [0.6, "rgba(255,255,255,.04)"]] as const) { c.strokeStyle = shade; c.beginPath(); c.arc(w * 0.505, h * 0.497, (r * w) / 2 * 1.2, 0.4, 5.6); c.stroke() }
})

export function lightRoom(scene: THREE.Scene, small: boolean) {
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

  const ray = new THREE.Vector3()
  const probe = new THREE.Vector3()
  return {
    /** Has the two fixed lights draw their shadows, in the next frame only. */
    castFixedShadows() {
      for (const light of [bulb, street]) light.shadow.needsUpdate = true
    },

    /** The flashlight sits by your right shoulder and points along `towards`, which is a unit vector. */
    pointFlashlight(eye: THREE.Vector3, towards: THREE.Vector3, distance: number, touring: boolean, traces: ReturnType<typeof latentTrace>[]) {
      beam.position.copy(eye).addScaledVector(towards, -0.15)
      beam.position.y -= 0.12
      beam.position.x += 0.14
      beam.target.position.copy(eye).addScaledVector(towards, distance)
      beam.target.updateMatrixWorld()
      const near = THREE.MathUtils.clamp(distance / 3.4, 0.12, 1)
      beam.intensity = 78 * near ** 1.75
      beam.angle = (touring ? 0.4 : 0.28) + (1 - near) * 0.22
      ray.copy(beam.target.position).sub(beam.position).normalize()
      for (const trace of traces) {
        const off = probe.copy(trace.position).sub(beam.position).normalize().angleTo(ray)
        trace.material.opacity = 0.34 * THREE.MathUtils.smoothstep(beam.angle - off, 0, beam.angle * 0.6)
      }
    },

    /** Call after pointFlashlight: only the dust inside its beam shows. */
    driftDust(time: number, dt: number) {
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
    },

    /** One slow swing from red to blue every two and a half seconds: police light, but nowhere near a strobe. */
    swingPatrol(time: number, glass: THREE.MeshBasicMaterial) {
      const swing = 0.5 + 0.5 * Math.sin(time * 2.5)
      patrol.color.lerpColors(PATROL[0], PATROL[1], swing)
      patrol.intensity = 0.03 + 0.06 * Math.abs(Math.cos(time * 2.5))
      glass.color.copy(patrol.color).lerp(WHITE, 0.86)
    },
  }
}
