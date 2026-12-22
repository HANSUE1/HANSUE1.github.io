import * as React from "react"
import GlassFolder, { type ArtRecipe, type FolderFile } from "@/components/ui/glass-folder-cards"
import { cn } from "@/lib/utils"

// The page's own black, grey and yellow.
const BLACK: ArtRecipe = { style: "streak", colors: ["#1c1c1c", "#121212", "#333333", "#1c1c1c", "#000000", "#6b6b6b"], scale: 0.7, warp: 1.6, angle: 0.35, gloss: 0.1, veins: 0 }
const GREY: ArtRecipe = { style: "streak", colors: ["#9a9a9a", "#b4b4b4", "#808080", "#9a9a9a", "#5e5e5e", "#e0e0e0"], scale: 0.7, warp: 1.4, angle: -0.62, gloss: 0.1, veins: 0 }
const YELLOW: ArtRecipe = { style: "streak", colors: ["#ffcf0d", "#ffd83d", "#f0bf00", "#ffcf0d", "#c99c00", "#ffeb99"], scale: 0.7, warp: 1.5, angle: 0.1, gloss: 0.1, veins: 0 }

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
  { name: "Digital Forensics Project", meta: "Python", art: BLACK, url: "https://github.com/HANSUE1/LAB-ACT-DF" },
  { name: "Northstar ATM System", meta: "Java", art: GREY, url: "https://github.com/HANSUE1/Test-Bank-system" },
  { name: "React Fundamentals", meta: "JavaScript", art: YELLOW, url: "https://github.com/HANSUE1/React.js-Fundamentals" },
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
        art={BLACK}
        seed={7}
        action="more"
        width={width}
        files={projects}
        menu={allRepositories}
      />
      <GlassFolder
        label="Labs"
        tone="light"
        art={GREY}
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
        art={YELLOW}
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
