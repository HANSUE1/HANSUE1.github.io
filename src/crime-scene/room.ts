import type { CrimeScene } from "./scene"

// There is one 3D room on the page, on one canvas. The Investigate chapter and the page below it take turns: whoever
// needs it holds it, which moves the canvas into their element.

const canvas = document.createElement("canvas")
const onLost = new Set<() => void>()
let loading: Promise<CrimeScene> | null = null
let holder: HTMLElement | null = null

/** Loads the room, once. Rejects where it cannot run; `lost` is called if the graphics card drops it later. */
export function loadRoom(lost: () => void): Promise<CrimeScene> {
  onLost.add(lost)
  return (loading ??= start())
}

async function start() {
  const file = document.querySelector<HTMLLinkElement>("link[data-scenes]")?.href
  const { saveData } = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection ?? {}
  if (!file || saveData) throw new Error("The 3D room is not loaded here.")
  // A whole separate file, not one of Vite's lazy chunks: those would load this bundle a second time.
  const { createCrimeScene }: typeof import("@/scenes") = await import(/* @vite-ignore */ file)
  return createCrimeScene(canvas, () => onLost.forEach((tell) => tell()))
}

export function holdRoom(host: HTMLElement, room: CrimeScene) {
  holder = host
  if (canvas.parentElement !== host) host.append(canvas)
  room.run(true)
}

/** Stops drawing, unless somebody else has taken the room in the meantime. */
export function releaseRoom(host: HTMLElement | null, room: CrimeScene) {
  if (holder !== host) return
  holder = null
  room.run(false)
}
