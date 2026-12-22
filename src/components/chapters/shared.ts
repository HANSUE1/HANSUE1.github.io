// What the chapters have in common, and their words, which the plain version in index.tsx shows too.
import { useEffect, useRef, type RefObject } from "react"

export const STATEMENT = "Computer Science at National University, specializing in Digital Forensics."
/** The Investigate sentence, in five pieces: each one is recovered from a device in the 3D scene (STOPS in src/crime-scene/furniture.ts). */
export const EVIDENCE = [
  { device: "Laptop", words: "Digital forensics," },
  { device: "Hard drive", words: "and Python tools" },
  { device: "Phone", words: "that pull data" },
  { device: "USB stick", words: "out of the web" },
  { device: "Router", words: "responsibly." },
]
export const INVESTIGATE = EVIDENCE.map(({ words }) => words).join(" ")
export const BUILD = "Full-stack web apps in React on Supabase, like e-Barangay."

export type PanelProps = {
  running: boolean
  /** The chapters are on screen, so what they need next can load. */
  near: boolean
}

/** Tracks the pointer in `host`'s coordinates; `seen` stays false until it first moves. */
export function usePointer(host: RefObject<HTMLElement | null>, running: boolean) {
  const pointer = useRef({ x: 0, y: 0, seen: false, movedAt: 0 })
  useEffect(() => {
    if (!running) return
    const state = pointer.current
    state.seen = false
    const move = (event: PointerEvent) => {
      const rect = host.current?.getBoundingClientRect()
      if (!rect) return
      state.x = event.clientX - rect.left
      state.y = event.clientY - rect.top
      state.seen = true
      state.movedAt = performance.now()
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [host, running])
  return pointer
}
