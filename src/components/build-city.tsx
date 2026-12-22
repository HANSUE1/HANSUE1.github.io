import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import history from "@/data/build-history.json"
import { createCityScene } from "./city-scene"

// Every public repo as a building, its height the real line count, one floor per language. The city
// rises through the actual git history when it comes into view, the timeline rewinds it, dragging spins it, and pointing
// at a building pulls its floors apart. Drawn by city-scene.ts without perspective, so a height means the same anywhere on
// the block. The numbers come from tools/build-history.py. Styling: css/components/build-city.css.

type Project = { name: string; url: string; lines: Record<string, number[]>; commits: number[] }

const projects = history.projects as unknown as Project[]
const { weeks, measured } = history
const LAST = weeks.length - 1
const STEP_MS = 420

/** A language keeps its slot whatever else is on screen. The colours are the town's. */
const LANGUAGES = ["JavaScript", "Python", "HTML", "TypeScript", "CSS", "Java", "C++", "SQL"]
const COLORS = ["#d3b36b", "#4a7596", "#c8281e", "#25364a", "#7d9c69", "#8fa0a8", "#8d6b4c", "#c3cbcf"]
const shown = LANGUAGES.filter((language) => projects.some((project) => project.lines[language]))
const color = (language: string) => COLORS[LANGUAGES.indexOf(language)]

/** Back of the block to the front. Projects are sorted by size, so the tallest never hide the smallest. */
const LOTS = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [2, 1], [1, 2], [2, 2]]

const linesAt = (project: Project, week: number) => Object.values(project.lines).reduce((sum, series) => sum + series[week], 0)
const commitsTo = (project: Project, week: number) => project.commits.slice(0, week + 1).reduce((sum, count) => sum + count, 0)
const sumOf = (read: (project: Project) => number) => projects.reduce((sum, project) => sum + read(project), 0)
const weekCommits = weeks.map((_, week) => sumOf((project) => project.commits[week]))
const longest = Math.max(...projects.flatMap((project) => weeks.map((_, week) => linesAt(project, week))))
const busiest = Math.max(...weekCommits)

const numbers = new Intl.NumberFormat("en-US")
const number = (value: number) => numbers.format(value)
const plural = (count: number, word: string) => `${number(count)} ${word}${count === 1 ? "" : "s"}`
// Made once: making a formatter costs far more than using it, and the timeline alone prints two dates for every week.
const dayFormat = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options })
  return (date: string) => formatter.format(new Date(`${date}T00:00:00Z`))
}
const shortDay = dayFormat({ month: "short", day: "numeric" })
const longDay = dayFormat({ month: "short", day: "numeric", year: "numeric" })
const month = dayFormat({ month: "short" })
const SOURCE = `Measured from git history on ${longDay(measured)}. Lockfiles, build output and generated files aren't counted. e-Barangay was uploaded in one commit, so it lands in a single week.`

/** The same numbers as a table, for screen readers. They never change, so neither does this. */
const CityTable = memo(function CityTable() {
  return (
    <div className="sr-only">
      <table>
        <caption>Lines of code per public repository as of {shortDay(weeks[LAST])}. {SOURCE}</caption>
        <thead><tr><th scope="col">Project</th>{shown.map((name) => <th scope="col" key={name}>{name}</th>)}<th scope="col">Commits</th></tr></thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.name}>
              <th scope="row"><a href={project.url}>{project.name}</a></th>
              {shown.map((name) => <td key={name}>{number(project.lines[name]?.[LAST] ?? 0)}</td>)}
              <td>{commitsTo(project, LAST)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
})

export default memo(function BuildCity({ running }: { running: boolean }) {
  const [week, setWeek] = useState(0)
  const [language, setLanguage] = useState<string | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createCityScene>>(null)
  const timer = useRef(0)
  const at = useRef(0)
  at.current = week

  const stop = useCallback(() => window.clearTimeout(timer.current), [])
  // Builds forward from a week to today. Also how the city recovers after being rewound.
  const play = useCallback((from: number, wait = STEP_MS) => {
    window.clearTimeout(timer.current)
    const step = (next: number) => {
      setWeek(next)
      if (next < LAST) timer.current = window.setTimeout(() => step(next + 1), STEP_MS)
    }
    timer.current = window.setTimeout(() => step(from), wait)
  }, [])

  useEffect(() => {
    scene.current = createCityScene(canvas.current!)
    return () => scene.current?.destroy()
  }, [])
  useEffect(() => {
    if (!running) return
    scene.current?.run(true)
    play(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? LAST : 0, 750)
    return () => {
      scene.current?.run(false)
      stop()
      setWeek(0)
      setHovered(null)
      setPinned(null)
    }
  }, [running, play, stop])

  /** The building under the pointer. */
  const under = (event: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect()
    return scene.current?.find(event.clientX - box.left, event.clientY - box.top) ?? null
  }
  const press = (event: PointerEvent) => {
    if (scene.current?.dragged()) return
    const lot = under(event)
    setPinned((current) => (lot === current ? null : lot))
  }

  const scrub = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" && !event.buttons) return
    const rect = event.currentTarget.getBoundingClientRect()
    stop()
    setWeek(Math.max(0, Math.min(LAST, Math.floor(((event.clientX - rect.left) / rect.width) * weeks.length))))
  }
  const resume = () => {
    if (at.current < LAST) play(at.current + 1)
  }
  const onTimeKey = (event: KeyboardEvent) => {
    const next = { ArrowLeft: week - 1, ArrowDown: week - 1, ArrowRight: week + 1, ArrowUp: week + 1, Home: 0, End: LAST }[event.key]
    if (next === undefined) return
    event.preventDefault()
    stop()
    setWeek(Math.max(0, Math.min(LAST, next)))
  }

  const active = language ? null : hovered ?? pinned // a language filter looks across the whole city
  const lines = sumOf((project) => linesAt(project, week))
  const commits = sumOf((project) => commitsTo(project, week))
  const started = projects.filter((project) => linesAt(project, week) > 0).length
  const picked = active === null ? null : projects[active]

  useEffect(() => {
    const floors = projects.map((project) => shown.filter((name) => project.lines[name]))
    scene.current?.show({
      stamp: shortDay(weeks[week]), open: active, language,
      lots: projects.map((project, i) => ({
        name: project.name, col: LOTS[i][0], row: LOTS[i][1],
        floors: floors[i].map((name) => {
          const count = project.lines[name][week]
          return { name, color: color(name), height: count && Math.max(0.006, (count / longest) * 0.66) }
        }),
      })),
    }, (lot, floor) => number(projects[lot].lines[floors[lot][floor]][week]))
  }, [week, active, language])

  return (
    <figure className="city" aria-label={`A city of ${projects.length} public repositories. Building height is lines of code, floors are languages`}>
      <div
        className="city-scene" onPointerDown={(event) => scene.current?.grab(event.clientX)} onPointerUp={press}
        onPointerMove={(event) => { if (event.pointerType === "mouse" && !event.buttons) setHovered(under(event)) }} onPointerLeave={() => setHovered(null)}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {/* The same buildings for the keyboard: the one that has the focus opens. */}
        {projects.map((project, i) => (
          <button
            className="sr-only" type="button" key={project.name} aria-pressed={pinned === i} aria-label={`${project.name}: ${plural(linesAt(project, week), "line")}, ${plural(commitsTo(project, week), "commit")}`}
            onClick={() => setPinned((current) => (current === i ? null : i))} onFocus={() => setHovered(i)} onBlur={() => setHovered(null)}
          />
        ))}
      </div>

      <p className="city-readout">
        {picked ? (
          <>
            <strong>{number(linesAt(picked, week))}</strong> lines in {picked.name}, {plural(commitsTo(picked, week), "commit")}
            {pinned === active && <> · <a href={picked.url} target="_blank" rel="noopener noreferrer">View repo</a></>}
          </>
        ) : (
          <><strong>{number(lines)}</strong> lines, {plural(commits, "commit")}, {plural(started, "public repo")} by {shortDay(weeks[week])}</>
        )}
      </p>

      <ul className="city-legend" aria-label="Languages">
        {shown.map((name) => (
          <li key={name}>
            <button
              type="button" data-on={language === name || undefined} onPointerEnter={(event) => { if (event.pointerType === "mouse") setLanguage(name) }} onPointerLeave={() => setLanguage(null)}
              onFocus={() => setLanguage(name)} onBlur={() => setLanguage(null)}
            >
              <i style={{ background: color(name) }} />{name}
            </button>
          </li>
        ))}
      </ul>

      <div className="city-controls">
        <button className="city-replay" type="button" aria-label="Replay" onClick={() => play(0, 0)}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" /></svg>
        </button>
        <div
          className="city-time" role="slider" tabIndex={0} aria-label="Week shown" aria-valuemin={0} aria-valuemax={LAST} aria-valuenow={week}
          aria-valuetext={`Week of ${shortDay(weeks[week])}: ${plural(lines, "line")}, ${plural(weekCommits[week], "commit")} that week`}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); scrub(event) }} onPointerMove={scrub} onPointerUp={resume} onPointerLeave={resume} onKeyDown={onTimeKey}
        >
          {weeks.map((date, i) => {
            const fresh = i === 0 || month(date) !== month(weeks[i - 1])
            return (
              <div className="city-week" key={date} data-past={i <= week || undefined} data-now={i === week || undefined}>
                <span className="city-week-bar" style={{ height: `${(weekCommits[i] / busiest) * 100}%` }}>
                  <span className="city-week-count">{weekCommits[i]}</span>
                </span>
                <span className="city-week-month">{fresh ? month(date) : ""}</span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="city-hint">Drag to spin. Point at a building to open it. Slide the commits to rewind. Heights are to scale.</p>

      <CityTable />
    </figure>
  )
})
