// The page's side of the 3D room. There is one room, on one canvas, drawn by a worker (worker.ts). The Investigate chapter
// and the page below it take turns: whoever needs the room holds it, which moves the canvas into their element.
import type { Box, Command, Controls, Reply, Start } from "./messages"

export type Room = Omit<Controls, "run" | "resize"> & {
  /** Moves the room into `host` and starts drawing. */
  hold: (host: HTMLElement) => void
  /** Stops drawing, unless somebody else has taken the room in the meantime. */
  release: (host: HTMLElement | null) => void
  /** The buttons that ride on the evidence, in the order of STOPS in furniture.ts. */
  spots: (elements: HTMLElement[]) => void
}
type Trouble = "lost" | "slow"

const listeners: Record<Trouble, Set<() => void>> = { lost: new Set(), slow: new Set() }
let loading: Promise<Room> | null = null

/** Tells you when the graphics card has dropped the room, or when it turns out to be too much for this machine. */
export function onTrouble(kind: Trouble, tell: () => void) {
  listeners[kind].add(tell)
}

/** Loads the room, once. Rejects where it cannot run. */
export function loadRoom(): Promise<Room> {
  return (loading ??= start())
}

type Send = (...command: Command) => void
type Answer = (reply: Reply) => void

/** The room on a thread of its own. */
async function startWorker(file: string, first: Start, canvas: HTMLCanvasElement, answer: Answer): Promise<Send> {
  const worker = new Worker(file, { type: "module" })
  try {
    await new Promise<void>((ready, fail) => {
      worker.onerror = () => fail(new Error("The 3D room's worker did not start."))
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data[0] === "ready") ready()
        else if (data[0] === "failed") fail(new Error(data[1]))
        else answer(data)
      }
      const offscreen = canvas.transferControlToOffscreen()
      worker.postMessage({ ...first, canvas: offscreen }, [offscreen])
    })
  } catch (error) {
    worker.terminate()
    throw error
  }
  return (...command) => worker.postMessage(command)
}

/** The room on the page's own thread, for browsers without OffscreenCanvas, such as older Safari. */
async function startInPage(file: string, first: Start, answer: Answer): Promise<Send> {
  // A whole separate file, not one of Vite's lazy chunks: those would load this bundle a second time.
  const { createCrimeScene }: typeof import("./worker") = await import(/* @vite-ignore */ file)
  const room = await createCrimeScene(first, answer)
  return (name, ...values) => (room[name] as (...values: unknown[]) => void)(...values)
}

async function start(): Promise<Room> {
  const file = document.querySelector<HTMLLinkElement>("link[data-room]")?.href
  const { saveData } = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection ?? {}
  if (!file || saveData) throw new Error("The 3D room is not loaded here.")

  let buttons: HTMLElement[] = []
  const answer: Answer = ([name, boxes]) => {
    if (name === "lost" || name === "slow") listeners[name].forEach((tell) => tell())
    if (name !== "spots") return
    boxes!.forEach(([x, y, width, height], i) => {
      if (buttons[i]) buttons[i].style.cssText = `width:${width}px;height:${height}px;transform:translate(${x}px,${y}px)`
    })
  }

  const canvas = document.createElement("canvas")
  const small = Math.min(innerWidth, innerHeight) < 600
  const first: Start = { canvas, files: new URL("models/crime-scene/", document.baseURI).href, width: innerWidth, height: innerHeight, pixelRatio: Math.min(devicePixelRatio, small ? 1.25 : 1.5), small }
  const send = "OffscreenCanvas" in window && "transferControlToOffscreen" in canvas ? await startWorker(file, first, canvas, answer) : await startInPage(file, first, answer)

  new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientHeight) send("resize", canvas.clientWidth, canvas.clientHeight) }).observe(canvas)

  let holder: HTMLElement | null = null
  return {
    hold(host) {
      holder = host
      if (canvas.parentElement !== host) host.append(canvas)
      send("run", true)
    },
    release(host) {
      if (holder !== host) return
      holder = null
      send("run", false)
    },
    spots(elements) { buttons = elements },
    focus: (index) => send("focus", index),
    tour: (pose) => send("tour", pose),
    aim: (at) => send("aim", at),
    found: (index, on) => send("found", index, on),
  }
}
