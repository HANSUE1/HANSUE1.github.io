import { useEffect, useRef, useState, type PointerEvent } from "react"
import { loadRoom, onTrouble, type Room } from "@/crime-scene/room"
import { EVIDENCE, type PanelProps } from "./shared"

const noHover = () => window.matchMedia("(hover: none)").matches

/** Loads the 3D room once the visitor is near it. The word "off" means it cannot run here, and the chapter does without. */
function useCrimeScene(near: boolean) {
  const host = useRef<HTMLDivElement>(null)
  const spots = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Room | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "off">("loading")
  const [wanted, setWanted] = useState(false)
  if (near && !wanted) setWanted(true)

  useEffect(() => {
    if (!wanted) return
    let left = false
    const off = () => { if (!left) { setScene(null); setState("off") } }
    onTrouble("lost", off)
    loadRoom().then((room) => {
      if (left) return
      setScene(room)
      setState("ready")
    }, off)
    return () => { left = true }
  }, [wanted])

  return { host, spots, scene, state }
}

/** The 3D crime scene (src/crime-scene): every piece of evidence you pick up gives back a piece of the sentence. */
export default function InvestigatePanel({ running, near }: PanelProps) {
  const { host, spots, scene, state } = useCrimeScene(near)
  const [found, setFound] = useState<number[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  const done = found.length === EVIDENCE.length

  useEffect(() => {
    if (!running) setOpen(null)
    if (!scene || !running) return
    // The page further down uses the same room, so take it back and set it up for this chapter.
    scene.tour(null)
    scene.spots(Array.from(spots.current!.children) as HTMLElement[])
    const place = host.current
    scene.hold(place!)
    return () => scene.release(place)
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
      onKeyDown={(event) => event.key === "Escape" && leave()}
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
        <h3 className="about-verb">Investigate</h3>
        <p className="about-sentence">
          {EVIDENCE.map(({ words }, i) => (
            <span key={i}>
              <span className="crime-words" data-number={i + 1} data-recovered={found.includes(i) || undefined}>{words}</span>{" "}
            </span>
          ))}
        </p>
        <p className="about-note" role="status">
          {open !== null ? EVIDENCE[open].device : done || state === "off" ? "" : `Pick up the numbered evidence to recover the text. ${found.length} of ${EVIDENCE.length}`}
        </p>
        <button className="crime-back" type="button" ref={back} hidden={open === null} onClick={leave}>Back to the room</button>
      </div>
    </div>
  )
}
