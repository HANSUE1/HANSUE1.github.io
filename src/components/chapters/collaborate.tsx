import { useEffect, useRef } from "react"
import { usePointer, type PanelProps } from "./shared"

/** A second cursor, which goes where yours does. */
export default function CollaboratePanel({ running }: PanelProps) {
  const root = useRef<HTMLDivElement>(null)
  const peer = useRef<HTMLDivElement>(null)
  const pointer = usePointer(root, running)

  useEffect(() => {
    const host = root.current
    const cursor = peer.current
    if (!running || !host || !cursor) return
    const roles = Array.from(host.querySelectorAll<HTMLElement>(".about-role"))
    const invite = host.querySelector<HTMLElement>(".about-invite")!
    const stops = [...roles, invite]
    const started = performance.now()
    const anchor = (el: HTMLElement, box: DOMRect) => {
      const rect = el.getBoundingClientRect()
      return { x: rect.right - box.left - Math.min(26, rect.width / 3), y: rect.bottom - box.top - 8 }
    }
    let x = host.clientWidth / 2
    let y = host.clientHeight
    let lean = 0
    let raf = 0
    const frame = (now: number) => {
      const { seen, x: px, y: py, movedAt } = pointer.current
      const resting = !seen || now - movedAt > 2200
      // Beside your cursor while you move; left alone, Hans walks the roles and ends on the invite.
      const stop = stops[Math.floor((now - started) / 1500) % stops.length]
      const box = host.getBoundingClientRect()
      const hovered = seen && !resting ? stops.find((el) => {
        const rect = el.getBoundingClientRect()
        return px + box.left > rect.left && px + box.left < rect.right && py + box.top > rect.top && py + box.top < rect.bottom
      }) : undefined
      const goal = hovered ?? (resting ? stop : undefined)
      const target = goal ? anchor(goal, box) : { x: px + 40, y: py + 34 }
      const dx = (target.x - x) * 0.085
      const dy = (target.y - y) * 0.085
      x += dx
      y += dy
      lean += (Math.max(-14, Math.min(14, dx * 1.1)) - lean) * 0.14
      cursor.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${lean.toFixed(2)}deg)`
      const arrived = goal && Math.hypot(target.x - x, target.y - y) < 60 ? goal : undefined
      for (const el of stops) el.toggleAttribute("data-selected", el === arrived)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      for (const el of stops) el.removeAttribute("data-selected")
    }
  }, [running, pointer])

  return (
    <div className="about-stage about-stage--collaborate" ref={root}>
      <h3 className="about-verb">Collaborate</h3>
      <p className="about-sentence">
        Open to <span className="about-role">internships</span>, <span className="about-role">full-time roles</span> and{" "}
        <span className="about-role">freelance work</span>.
      </p>
      <a className="about-invite" href="#contact">
        Get in touch
        <svg className="icon" aria-hidden="true"><use href="#i-arrow-ne" /></svg>
      </a>
      <div className="about-peer" ref={peer} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 3.2 20.4 10a.9.9 0 0 1-.06 1.68l-6.5 2.1-2.1 6.5A.9.9 0 0 1 10.05 20.3L3.2 4a.62.62 0 0 1 .8-.8Z" /></svg>
        <span>Hans</span>
      </div>
    </div>
  )
}
