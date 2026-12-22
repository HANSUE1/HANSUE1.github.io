// The portfolio happens in the 3D room of the Investigate chapter. Sections marked data-shot are windows onto it: the
// room is drawn on #room, behind the page, and scrolling walks the camera from one shot to the next. Each shot also has
// a still of the same view (tools/room-stills.py), which is all that phones, reduced motion and slow machines get.
import type { Pose } from "@/crime-scene/messages"
import { loadRoom, onTrouble, type Room } from "@/crime-scene/room"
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

function walk(host: HTMLElement, room: Room) {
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
    if (wanted) room.hold(host)
    else room.release(host)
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
  })

  document.documentElement.classList.add("room-on")
  sections.forEach((section) => watch.observe(section))
  window.addEventListener("scroll", () => holding && place(), { passive: true })
  new ResizeObserver(() => { legs = measure(); if (holding) place() }).observe(document.body)
  window.addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (holding && pointerType === "mouse") room.aim({ x: clientX / window.innerWidth, y: clientY / window.innerHeight })
  }, { passive: true })
  document.documentElement.addEventListener("pointerleave", () => holding && room.aim(null))
  live.addEventListener("change", update)
  // The stills take over again.
  onTrouble("lost", stop)
  onTrouble("slow", stop)
}

/** Runs `start` once the page itself has loaded and has nothing better to do. */
function whenIdle(start: () => void) {
  const wait = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 300))
  if (document.readyState === "complete") wait()
  else window.addEventListener("load", wait, { once: true })
}

if (layer && sections.length) {
  // The room loads on its own thread, so it can start while the visitor is still reading the title, and be there in time.
  const begin = () => {
    if (!live.matches) return
    live.removeEventListener("change", begin)
    whenIdle(() => loadRoom().then((room) => walk(layer, room), () => { /* the stills stay */ }))
  }
  live.addEventListener("change", begin)
  begin()
}
