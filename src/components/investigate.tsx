import { useEffect, useRef, useState, type PointerEvent } from "react"
import { loadRoom, onLost, type Room } from "@/crime-scene/room"

/** The sentence, in five pieces: each one is recovered from a device in the 3D scene (STOPS in src/crime-scene/furniture.ts). */
const EVIDENCE = [
  { device: "Laptop", words: "Digital forensics," },
  { device: "Hard drive", words: "and Python tools" },
  { device: "Phone", words: "that pull data" },
  { device: "USB stick", words: "out of the web" },
  { device: "Router", words: "responsibly." },
]

const noHover = () => window.matchMedia("(hover: none)").matches

/** Loads the 3D room. The word "off" means it cannot run here, and the panel does without. */
function useCrimeScene() {
  const host = useRef<HTMLDivElement>(null)
  const spots = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Room | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "off">("loading")

  useEffect(() => {
    let left = false
    const off = () => { if (!left) { setScene(null); setState("off") } }
    onLost(off)
    loadRoom().then((room) => {
      if (left) return
      setScene(room)
      setState("ready")
    }, off)
    return () => { left = true }
  }, [])

  return { host, spots, scene, state }
}

/** The 3D crime scene (src/crime-scene): every piece of evidence you pick up gives back a piece of the sentence. */
export default function InvestigatePanel({ running }: { running: boolean }) {
  const { host, spots, scene, state } = useCrimeScene()
  const [found, setFound] = useState<number[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  const done = found.length === EVIDENCE.length

  useEffect(() => {
    if (!running) setOpen(null)
    if (!scene || !running) return
    scene.spots(Array.from(spots.current!.children) as HTMLElement[])
    scene.hold(host.current!)
    return () => scene.release()
  }, [scene, running, host, spots])
  useEffect(() => scene?.focus(open), [scene, open])
  useEffect(() => EVIDENCE.forEach((_, i) => scene?.found(i, found.includes(i))), [scene, found])

  // Nothing stays hidden: left alone, or without the room, the bars lift by themselves one after another.
  useEffect(() => {
    if (!running || done || state === "loading") return
    let timer = 0
    const sweep = () => setFound((now) => {
      const next = EVIDENCE.findIndex((_, i) => !now.includes(i))
      return next < 0 ? now : [...now, next]
    })
    const wait = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(function step() {
        sweep()
        timer = window.setTimeout(step, 450)
      }, state === "off" ? 900 : open !== null || found.length ? 20000 : noHover() ? 7000 : 10000)
    }
    wait()
    window.addEventListener("pointermove", wait, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pointermove", wait)
    }
    // `found` is left out on purpose: each lifted bar would restart the wait.
  }, [running, done, state, open])

  const examine = (index: number) => {
    setOpen(index)
    setFound((now) => (now.includes(index) ? now : [...now, index]))
    requestAnimationFrame(() => back.current?.focus({ preventScroll: true }))
  }
  const leave = () => {
    if (open === null) return
    const from = spots.current?.children[open] as HTMLElement | undefined
    setOpen(null)
    requestAnimationFrame(() => from?.focus({ preventScroll: true }))
  }
  const aim = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    scene?.aim({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height })
  }

  return (
    <div
      className="crime" data-state={state} data-open={open !== null || undefined}
      onPointerMove={aim} onPointerDown={aim} onPointerLeave={() => scene?.aim(null)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || open === null) return
        event.preventDefault() // steps back to the room first; the next Escape closes the dialog
        leave()
      }}
    >
      <div className="crime-room" ref={host} aria-hidden="true" onClick={leave} />
      <div className="crime-spots" ref={spots} inert={state !== "ready" || open !== null}>
        {EVIDENCE.map(({ device }, i) => (
          <button className="crime-spot" type="button" key={device} aria-label={`Examine evidence ${i + 1}: ${device}`} onClick={() => examine(i)}>
            <span aria-hidden="true">{device}</span>
          </button>
        ))}
      </div>
      <div className="crime-copy">
        <h2 className="crime-title">Investigate</h2>
        <p className="crime-sentence">
          {EVIDENCE.map(({ words }, i) => (
            <span key={i}>
              <span className="crime-words" data-number={i + 1} data-recovered={found.includes(i) || undefined}>{words}</span>{" "}
            </span>
          ))}
        </p>
        <p className="crime-note" role="status">
          {open !== null ? EVIDENCE[open].device : done || state === "off" ? "" : state === "loading" ? "Opening the room…" : `Pick up the numbered evidence to recover the text. ${found.length} of ${EVIDENCE.length}`}
        </p>
        <button className="crime-back" type="button" ref={back} hidden={open === null} onClick={leave}>Back to the room</button>
      </div>
    </div>
  )
}
