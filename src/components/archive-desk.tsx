import * as React from "react"
import GlassFolder, { type ArtRecipe, type FolderFile } from "@/components/ui/glass-folder-cards"
import { cn } from "@/lib/utils"

// The page's own blue, orange and green.
const BLUE: ArtRecipe = { style: "streak", colors: ["#1f3bff", "#1a2fd6", "#4a63ff", "#1f3bff", "#0f1d8f", "#8fa0ff"], scale: 0.7, warp: 1.6, angle: 0.35, gloss: 0.1, veins: 0 }
const ORANGE: ArtRecipe = { style: "streak", colors: ["#ff4b1f", "#ff6a3d", "#e23a10", "#ff4b1f", "#b32a08", "#ffb08f"], scale: 0.7, warp: 1.4, angle: -0.62, gloss: 0.1, veins: 0 }
const GREEN: ArtRecipe = { style: "streak", colors: ["#0a7f4f", "#0e9a61", "#076340", "#0a7f4f", "#054a30", "#7fd9b0"], scale: 0.7, warp: 1.5, angle: 0.1, gloss: 0.1, veins: 0 }

// The Projects folder holds what index.html already shows, read from its cards once at mount, so every project is
// written in one place only.
function readProjects(): FolderFile[] {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>(".project-card")).map((card) => ({
    name: card.querySelector("h3")?.textContent ?? "Project",
    meta: card.querySelector(".project-tags li")?.textContent ?? undefined,
    image: card.querySelector<HTMLImageElement>(".project-image img")?.src,
    href: card.href,
  }))
}

// Public work that has no card on the page: coursework and practice.
const LABS = [
  { name: "Digital Forensics Project", meta: "Python", art: "dusk", url: "https://github.com/HANSUE1/LAB-ACT-DF" },
  { name: "Northstar ATM System", meta: "Java", art: "ember", url: "https://github.com/HANSUE1/Test-Bank-system" },
  { name: "React Fundamentals", meta: "JavaScript", art: "verdant", url: "https://github.com/HANSUE1/React.js-Fundamentals" },
] as const
const labFiles: FolderFile[] = LABS.map(({ name, meta, art }) => ({ name, meta, art }))

// Printed from tools/resume/ by its build.py. Without an image, a file is drawn as a sheet of paper.
const DOCUMENTS = [
  { name: "Resume", meta: "PDF · 1 page", url: "files/Hans-Santos-Resume.pdf" },
  { name: "CV", meta: "PDF · 2 pages", url: "files/Hans-Santos-CV.pdf" },
]
const documentFiles: FolderFile[] = DOCUMENTS.map(({ name, meta }) => ({ name, meta }))
const openInTab = (url: string) => window.open(url, "_blank", "noopener")
const allRepositories = [{ label: "All repositories on GitHub", onSelect: () => openInTab("https://github.com/HANSUE1?tab=repositories") }]

// All three folders in a row where they fit at a readable size, then two, then one; never wider than the component's drawn
// 340px. Rounded to 10px so a window resize does not repaint the art for every pixel.
const GAP = 32 // tw:gap-x-8 below
function useFolderWidth(ref: React.RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = React.useState(300)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const room = entry.contentRect.width
      const perRow = room >= 740 ? 3 : room >= 460 ? 2 : 1
      const each = (room - GAP * (perRow - 1)) / perRow
      setWidth(Math.min(430, Math.floor(each / 10) * 10))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

export default function ArchiveDesk({ className }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const width = useFolderWidth(ref)
  const [projects] = React.useState(readProjects)

  return (
    <div ref={ref} className={cn("tw:flex tw:flex-wrap tw:items-end tw:gap-x-8 tw:gap-y-6", className)}>
      <GlassFolder
        label="Projects"
        tone="light"
        art={BLUE}
        seed={7}
        action="more"
        width={width}
        files={projects}
        menu={allRepositories}
      />
      <GlassFolder
        label="Labs"
        tone="light"
        art={ORANGE}
        seed={11}
        action="more"
        width={width}
        appearDelay={140}
        files={labFiles}
        onFileSelect={(_, index) => openInTab(LABS[index].url)}
        menu={allRepositories}
      />
      <GlassFolder
        label="Resume & CV"
        tone="light"
        art={GREEN}
        seed={3}
        action="more"
        width={width}
        appearDelay={280}
        files={documentFiles}
        // Opens in a new tab, so reading a PDF never takes anyone off the site.
        onFileSelect={(_, index) => openInTab(DOCUMENTS[index].url)}
        menu={DOCUMENTS.map(({ name, url }) => ({ label: `Open ${name}`, onSelect: () => openInTab(url) }))}
      />
    </div>
  )
}
