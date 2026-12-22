import { useEffect, useRef, useState } from "react"
import AboutChapters, { CHAPTERS, PORTAL_LENGTH } from "@/components/about-chapters"
import GlyphPortal, { type GlyphPortalStyle } from "@/components/ui/glyph-portal"

// The dev title: "Software developer", on two lines, cut out of a flat blue sheet with coloured discs sliding under it.
// The yellow one follows the pointer. Scrolling flies the camera into one letter (hover or arrow keys choose which) until
// the sheet fills the screen and the chapters inside appear on it (about-chapters.tsx). Styling: css/main.css (.name-portal, .portal-field).
export const TITLE_WORD = "Software\ndeveloper"

const STYLE: GlyphPortalStyle = {
  "--gp-paper": "transparent", // the page's own pink shows around the words
  "--gp-ink": "#121212",
  "--gp-field": "#1f3bff", // the same blue behind the plain copy with reduced motion
  "--gp-foreground": "#ffffff",
  fontFamily: "var(--font-copy)",
}

export default function NamePortal({ fontFamily }: { fontFamily: string }) {
  const [chapter, setChapter] = useState(0)
  const field = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const follow = ({ clientX, clientY }: PointerEvent) => {
      field.current?.style.setProperty("--x", `${clientX}px`)
      field.current?.style.setProperty("--y", `${clientY}px`)
    }
    window.addEventListener("pointermove", follow, { passive: true })
    return () => window.removeEventListener("pointermove", follow)
  }, [])

  return (
    <GlyphPortal
      word={TITLE_WORD}
      fontFamily={fontFamily}
      fontWeight={900}
      scrollLength={PORTAL_LENGTH}
      enterLabel=""
      className="name-portal"
      style={STYLE}
      background={<div className="portal-field" ref={field} data-chapter={CHAPTERS[chapter].id}><i /><i /><i /></div>}
      front={
        <>
          <p className="portal-hello">Hello, I’m <strong>Hans Santos</strong></p>
          <p className="portal-quote">“You must do the thing you think you cannot do.”</p>
        </>
      }
    >
      <AboutChapters chapter={chapter} onChapter={setChapter} />
    </GlyphPortal>
  )
}
