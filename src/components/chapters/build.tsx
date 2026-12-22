import BuildCity from "@/components/build-city"
import { BUILD, type PanelProps } from "./shared"

/** A city made of the real repos. */
export default function BuildPanel({ running }: PanelProps) {
  return (
    <div className="about-stage about-stage--build">
      <h3 className="about-verb">Build</h3>
      <p className="about-sentence">{BUILD}</p>
      <BuildCity running={running} />
    </div>
  )
}
