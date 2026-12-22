import { useLayoutEffect, useRef, type KeyboardEvent } from "react"

type DockProps = { chapters: readonly { id: string; label: string }[]; chapter: number; onSelect: (next: number, focus?: boolean) => void }

/** The tabs at the bottom centre. */
export default function Dock({ chapters, chapter, onSelect }: DockProps) {
  const dock = useRef<HTMLDivElement>(null)

  // The light thumb slides under the current tab. Tabs change width on phones, so it is measured, not computed.
  useLayoutEffect(() => {
    const host = dock.current
    if (!host) return
    const place = () => {
      const tab = host.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!tab) return
      host.style.setProperty("--thumb-x", `${tab.offsetLeft}px`)
      host.style.setProperty("--thumb-w", `${tab.offsetWidth}px`)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(host)
    document.fonts?.ready.then(place)
    return () => observer.disconnect()
  }, [chapter])

  const onKeyDown = (event: KeyboardEvent) => {
    const last = chapters.length - 1
    const next = { ArrowLeft: Math.max(0, chapter - 1), ArrowRight: Math.min(last, chapter + 1), Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onSelect(next, true)
  }

  return (
    <div className="about-dock" role="tablist" aria-label="About Hans" ref={dock} onKeyDown={onKeyDown}>
      <span className="about-thumb" aria-hidden="true" />
      {chapters.map(({ id, label }, i) => (
        <button
          className="about-tab" type="button" role="tab" key={id} id={`about-tab-${id}`} aria-label={label}
          aria-selected={i === chapter} aria-controls={`about-panel-${id}`} tabIndex={i === chapter ? 0 : -1} onClick={() => onSelect(i)}
        >
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}
