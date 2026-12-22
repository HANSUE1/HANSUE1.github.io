import { useEffect, useRef } from "react"
import { STATEMENT, usePointer, type PanelProps } from "./shared"

/** A magnifying lens over the statement. */
export default function AboutPanel({ running }: PanelProps) {
  const root = useRef<HTMLDivElement>(null)
  const pointer = usePointer(root, running)

  useEffect(() => {
    const host = root.current
    if (!running || !host) return
    const started = performance.now()
    let x = host.clientWidth * 0.5
    let y = host.clientHeight * 0.5
    let raf = 0
    const frame = (now: number) => {
      const t = (now - started) / 1000
      const { seen, x: px, y: py, movedAt } = pointer.current
      // Until the pointer takes over, and again once it rests or goes down to the dock, the lens drifts across the statement.
      const free = !seen || now - movedAt > 3500 || py > host.clientHeight - 120
      const tx = free ? host.clientWidth * (0.5 + 0.2 * Math.sin(t * 0.55)) : px
      const ty = free ? host.clientHeight * (0.48 + 0.12 * Math.sin(t * 0.83 + 1)) : py
      const follow = free ? 0.025 : 0.16
      x += (tx - x) * follow
      y += (ty - y) * follow
      host.style.setProperty("--lens-x", `${x.toFixed(1)}px`)
      host.style.setProperty("--lens-y", `${y.toFixed(1)}px`)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, pointer])

  return (
    <div className="about-lens-host" ref={root}>
      <div className="about-stage about-stage--about">
        <h2 className="about-statement">{STATEMENT}</h2>
      </div>
      <div className="about-lens" aria-hidden="true">
        <div className="about-lens-view">
          <div className="about-stage about-stage--about">
            <p className="about-statement">{STATEMENT}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
