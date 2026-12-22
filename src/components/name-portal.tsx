import { useState } from "react"
import AboutChapters, { PORTAL_LENGTH } from "@/components/about-chapters"
import GlyphPortal, { type GlyphPortalStyle } from "@/components/ui/glyph-portal"
import Iridescence from "@/components/ui/Iridescence"

// The dev title: "Software developer", on two lines, cut out of a live, lamp-lit surface (React Bits Iridescence). Scrolling flies
// the camera into one letter (hover or arrow keys choose which) until the surface fills the screen and the chapters
// inside appear on it (about-chapters.tsx). The surface still follows the pointer and swirls on click. Styling: css/main.css (.name-portal).
export const TITLE_WORD = "Software\ndeveloper"

const STYLE: GlyphPortalStyle = {
  "--gp-paper": "transparent", // the page's own dark shows around the words
  "--gp-ink": "#f3e9dc",
  "--gp-field": "#3a1a0a", // flat ember under the surface: shown without WebGL, and behind the copy with reduced motion
  "--gp-foreground": "#f3e9dc", // the plain copy sits on that
  fontFamily: "var(--font-copy)",
}

// The surface's mood in each chapter, in CHAPTERS order. It glides between these (LOOK in Iridescence.jsx).
const LOOKS = [
  { hueShift: 0, saturation: 0.35, brightness: 1.1, contrast: 1.15, warp: 1, scale: 1.4, sheen: 0.3, color: [1, 0.5, 0.2] }, // embers
  { hueShift: 0, saturation: 1, brightness: 0.2, contrast: 1.15, warp: 1.2, scale: 1.1, sheen: 1.6, color: [0.62, 0.46, 1] }, // the dark, while the 3D room loads
  { hueShift: 0, saturation: 0.15, brightness: 1.45, contrast: 0.4, warp: 1.8, scale: 2.2, sheen: 0.05, color: [1, 0.76, 0.48] }, // under the lamp
  { hueShift: 0, saturation: 0.25, brightness: 0.8, contrast: 1, warp: 0.7, scale: 1.1, sheen: 0.2, color: [0.95, 0.24, 0.13] }, // the lamp's red shade
]

export default function NamePortal({ fontFamily }: { fontFamily: string }) {
  const [chapter, setChapter] = useState(0)
  const [covered, setCovered] = useState(false) // the 3D room is in front, so the surface can rest
  return (
    <GlyphPortal
      word={TITLE_WORD}
      fontFamily={fontFamily}
      fontWeight={700}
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
            paused={covered}
            mouseReact={!covered}
            amplitude={0.1}
            stir={0.35}
            clickSwirl={!covered}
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
      <AboutChapters chapter={chapter} onChapter={setChapter} onCover={setCovered} />
    </GlyphPortal>
  )
}
