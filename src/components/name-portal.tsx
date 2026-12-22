import { useEffect, useRef, useState } from "react"
import AboutChapters, { PORTAL_LENGTH } from "@/components/about-chapters"
import GlyphPortal, { type GlyphPortalStyle } from "@/components/ui/glyph-portal"

// The dev title: "Software developer", on two lines, cut out of the dark. The room of the Investigate chapter shows
// through the letters, and a light in it follows the pointer. Scrolling flies the camera into one letter (hover or arrow keys choose which) until
// the room fills the screen, it goes dark, and the chapters inside appear on it (about-chapters.tsx). Styling: css/main.css (.name-portal, .portal-field).
export const TITLE_WORD = "Software\ndeveloper"

const STYLE: GlyphPortalStyle = {
  "--gp-paper": "var(--ground)",
  "--gp-ink": "var(--light)",
  "--gp-field": "var(--ground)",
  "--gp-foreground": "var(--light)",
  fontFamily: "var(--font)",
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
      fontWeight={700}
      scrollLength={PORTAL_LENGTH}
      enterLabel=""
      className="name-portal"
      style={STYLE}
      background={<div className="portal-field" ref={field}><img src="images/room/title.webp" alt="" /><i /></div>}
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
