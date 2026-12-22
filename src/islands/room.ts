// The portfolio happens in the 3D room of the Investigate chapter. Sections marked data-shot are windows onto it: the
// room is drawn on #room, behind the page, and scrolling walks the camera from one shot to the next. Each shot also has
// a still of the same view (tools/room-stills.py), which is all that phones, reduced motion and slow machines get.
import { holdRoom, loadRoom, releaseRoom } from "@/crime-scene/room"
import type { CrimeScene, Pose } from "@/crime-scene/scene"
import SHOTS from "@/data/room-shots.json"

const layer = document.getElementById("room")
const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-shot]"))
// The same condition gives the hero its extra length in css/main.css.
const live = window.matchMedia("(min-width: 821px) and (hover: hover) and (prefers-reduced-motion: no-preference)")

/** One stretch of the walk: scroll positions, and the camera at each end. */
type Leg = { from: number; to: number; start: Pose; end: Pose }

const mix = (a: number[], b: number[], t: number) => a.map((value, i) => value + (b[i] - value) * t) as Pose["eye"]
const between = (a: Pose, b: Pose, t: number): Pose => ({ eye: mix(a.eye, b.eye, t), look: mix(a.look, b.look, t), light: mix([a.light ?? 1.9], [b.light ?? 1.9], t)[0] })

function measure(): Leg[] {
  const screen = window.innerHeight
  const stops = sections.flatMap((section) => {
    const shot = (SHOTS as unknown as Record<string, { start: Pose; end: Pose }>)[section.dataset.shot!]
    const top = section.getBoundingClientRect().top + window.scrollY
    return [{ at: top, pose: shot.start }, { at: top + Math.max(0, section.offsetHeight - screen), pose: shot.end }]
  })
  return stops.slice(1).map((stop, i) => ({ from: stops[i].at, to: stop.at, start: stops[i].pose, end: stop.pose }))
}

function walk(host: HTMLElement, room: CrimeScene) {
  let legs = measure()
  let holding = false
  const seen = new Set<Element>()

  const place = () => {
    const y = window.scrollY
    const leg = legs.find(({ to }) => y <= to) ?? legs[legs.length - 1]
    const t = leg.to > leg.from ? Math.min(1, Math.max(0, (y - leg.from) / (leg.to - leg.from))) : 1
    room.tour(between(leg.start, leg.end, t * t * (3 - 2 * t)))
  }
  const update = () => {
    const wanted = live.matches && seen.size > 0
    if (wanted) place()
    if (wanted === holding) return
    holding = wanted
    if (wanted) holdRoom(host, room)
    else releaseRoom(host, room)
  }
  const stop = () => {
    document.documentElement.classList.remove("room-on")
    seen.clear()
    watch.disconnect()
    update()
  }
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) isIntersecting ? seen.add(target) : seen.delete(target)
    update()
    if (holding && !tested) test()
  })

  // A machine that cannot keep up gets the stills back.
  let tested = false
  const test = () => {
    tested = true
    let frames = 0, from = 0
    const count = (now: number) => {
      if (!holding || document.hidden) return void (tested = false)
      // The first frames still pay for moving in.
      if (++frames === 20) from = now
      if (frames < 60) return void requestAnimationFrame(count)
      if ((now - from) / 40 > 55) stop()
    }
    requestAnimationFrame(count)
  }

  document.documentElement.classList.add("room-on")
  sections.forEach((section) => watch.observe(section))
  window.addEventListener("scroll", () => holding && place(), { passive: true })
  new ResizeObserver(() => { legs = measure(); if (holding) place() }).observe(document.body)
  window.addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (holding && pointerType === "mouse") room.aim({ x: clientX / window.innerWidth, y: clientY / window.innerHeight })
  }, { passive: true })
  document.documentElement.addEventListener("pointerleave", () => holding && room.aim(null))
  live.addEventListener("change", update)
  return stop
}

if (layer && sections.length) {
  // Two screens ahead of the first shot is time enough to load without the visitor seeing the change.
  const near = new IntersectionObserver((entries) => {
    if (!live.matches || !entries.some(({ isIntersecting }) => isIntersecting)) return
    near.disconnect()
    let stop = () => {}
    loadRoom(() => stop()).then((room) => { stop = walk(layer, room) }, () => { /* the stills stay */ })
  }, { rootMargin: "200% 0px" })
  sections.forEach((section) => near.observe(section))
}
