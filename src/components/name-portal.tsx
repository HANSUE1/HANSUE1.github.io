import { useState } from "react"
import AboutChapters, { PORTAL_LENGTH } from "@/components/about-chapters"
import GlyphPortal, { type GlyphPortalStyle } from "@/components/ui/glyph-portal"
import Iridescence from "@/components/ui/Iridescence"

// The dev title: "Software developer", on two lines, cut out of a live surface of wet ink (React Bits Iridescence). Scrolling flies
// the camera into one letter (hover or arrow keys choose which) until the surface fills the screen and the chapters
// inside appear on it (about-chapters.tsx). The surface still follows the pointer and swirls on click. Styling: css/main.css (.name-portal).
export const TITLE_WORD = "Software\ndeveloper"

const STYLE: GlyphPortalStyle = {
  "--gp-paper": "transparent", // the page's own paper shows around the words
  "--gp-ink": "#15181b",
  "--gp-field": "#22272b", // flat ink under the surface: shown without WebGL, and behind the copy with reduced motion
  "--gp-foreground": "#f4f6f7", // the plain copy sits on that flat ink
  fontFamily: "var(--font-copy)",
}

// The surface's mood in each chapter, in CHAPTERS order. It glides between these (LOOK in Iridescence.jsx).
const RED_INK = [1, 0.2, 0.27]
const LOOKS = [
  { hueShift: 0, saturation: 1.05, brightness: 0.62, contrast: 1.35, warp: 1, scale: 1.4, sheen: 0.5, color: RED_INK }, // wet ink, black into red
  { hueShift: 0, saturation: 1, brightness: 0.2, contrast: 1.15, warp: 1.2, scale: 1.1, sheen: 1.6, color: RED_INK }, // a dark room and a searchlight
  { hueShift: 205, saturation: 0.15, brightness: 1.5, contrast: 0.25, warp: 1.8, scale: 2.2, sheen: 0.1, color: [1, 1, 1] }, // pale steel
  { hueShift: 70, saturation: 0.2, brightness: 1.5, contrast: 0.28, warp: 0.7, scale: 1.1, sheen: 0.1, color: [1, 1, 1] }, // paper
]

export default function NamePortal({ fontFamily }: { fontFamily: string }) {
  const [chapter, setChapter] = useState(0)
  return (
    <GlyphPortal
      word={TITLE_WORD}
      fontFamily={fontFamily}
      fontWeight={800}
      scrollLength={PORTAL_LENGTH}
      enterLabel=""
      className="name-portal"
      style={STYLE}
      background={
        // Inside GlyphPortal's inert field; the wrapper keeps the component's slow push-in (--gp-field-scale) on scroll.
        <div className="portal-field">
          <Iridescence
            speed={1}
            detail={8}
            rotation={0}
            mouseReact={true}
            amplitude={0.1}
            stir={0.35}
            clickSwirl={true}
            grain={0}
            fade={0}
            resolution={0.75}
            {...LOOKS[chapter]}
          />
        </div>
      }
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
