import { useEffect, useRef, useState } from "react"
import AboutPanel from "./about"
import BuildPanel from "./build"
import CollaboratePanel from "./collaborate"
import Dock from "./dock"
import InvestigatePanel from "./investigate"
import { BUILD, INVESTIGATE, STATEMENT } from "./shared"

// What you find inside the letter once the dev title's camera lands: four chapters, each with its verb built into the
// pointer. About is a magnifying lens, Investigate is a 3D crime scene with a flashlight (src/crime-scene), Build spins a city made of the real repos, Collaborate
// brings a second cursor. The dock at the bottom centre switches chapters with a fade; scrolling walks through them too,
// so nobody misses the copy. With reduced motion the plain copy below shows instead.
// Styling: css/components/about-chapters.css.

const CHAPTERS = [
  { id: "about", label: "About", Panel: AboutPanel },
  { id: "investigate", label: "Investigate", Panel: InvestigatePanel },
  { id: "build", label: "Build", Panel: BuildPanel },
  { id: "collaborate", label: "Collaborate", Panel: CollaboratePanel },
] as const

/** Must match scrollLength on the GlyphPortal. */
export const PORTAL_LENGTH = 1.3
/** Scroll per chapter, in screen heights. The spacer after .name-portal in about-chapters.css makes room for them. */
const CHAPTER_STEP = 0.5

/** One screen of the pinned title, the unit every chapter's scroll position is measured in. */
const screenOf = (section: HTMLElement) => section.querySelector<HTMLElement>("[data-gp-pin]")!.clientHeight

type ChaptersProps = { chapter: number; onChapter: (next: number) => void }

export default function AboutChapters({ chapter, onChapter }: ChaptersProps) {
  const root = useRef<HTMLDivElement>(null)
  const current = useRef(chapter)
  current.current = chapter
  const [live, setLive] = useState(false)
  const [onScreen, setOnScreen] = useState(false)

  // GlyphPortal decides in its first frames whether its motion runs. The chapters only run on top of that.
  useEffect(() => {
    const section = root.current?.closest<HTMLElement>(".name-portal")
    if (!section) return
    const sync = () => setLive(section.dataset.gpMotion === "on")
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(section, { attributes: true, attributeFilter: ["data-gp-motion"] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const host = root.current
    const section = host?.closest<HTMLElement>(".name-portal")
    if (!live || !host || !section) {
      onChapter(0)
      return
    }
    const seen = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 })
    seen.observe(host)
    const update = () => {
      const screen = screenOf(section)
      const landed = -section.getBoundingClientRect().top - screen * PORTAL_LENGTH
      const next = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(landed / (screen * CHAPTER_STEP))))
      if (next !== current.current) onChapter(next)
    }
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    update()
    return () => {
      seen.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [live, onChapter])

  // The screen is pinned here, so jumping the scroll position shows nothing but the chapter's fade.
  const select = (next: number, focus = false) => {
    const section = root.current?.closest<HTMLElement>(".name-portal")
    if (!section) return
    const screen = screenOf(section)
    const top = window.scrollY + section.getBoundingClientRect().top + screen * (PORTAL_LENGTH + next * CHAPTER_STEP) + 2
    window.scrollTo({ top, behavior: "instant" })
    onChapter(next)
    if (focus) document.getElementById(`about-tab-${CHAPTERS[next].id}`)?.focus({ preventScroll: true })
  }

  if (!live) {
    return (
      <div className="about" ref={root}>
        <div className="portal-copy">
          <h2>{STATEMENT}</h2>
          <div className="portal-points">
            <div><h3>Investigate</h3><p>{INVESTIGATE}</p></div>
            <div><h3>Build</h3><p>{BUILD}</p></div>
            <div><h3>Collaborate</h3><p>Open to internships, full-time roles and freelance work.</p></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="about about--live" ref={root} data-chapter={CHAPTERS[chapter].id}>
      {CHAPTERS.map(({ id, Panel }, i) => {
        const active = i === chapter
        return (
          <section
            className={`about-panel about-panel--${id}`} key={id} id={`about-panel-${id}`} role="tabpanel"
            aria-labelledby={`about-tab-${id}`} data-active={active} inert={!active}
          >
            <Panel running={active && onScreen} near={onScreen} />
          </section>
        )
      })}
      <Dock chapters={CHAPTERS} chapter={chapter} onSelect={select} />
    </div>
  )
}
