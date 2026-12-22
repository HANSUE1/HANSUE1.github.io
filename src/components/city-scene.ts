// Draws the city of repositories on one flat canvas: boxes seen from above without perspective, back to front. It is a few
// hundred filled shapes, only while something moves, so it costs a frame next to nothing.

export type Floor = { name: string; color: string; height: number }
export type Lot = { name: string; col: number; row: number; floors: Floor[] }
export type View = { lots: Lot[]; stamp: string; open: number | null; language: string | null }

const INK = "#1c2126"
const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
const mix = (hex: string, to: number, share: number) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - share) + to * share)).join()})`

export function createCityScene(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d")!
  const font = (px: number, weight: number) => `${weight} ${px}px ${getComputedStyle(canvas).fontFamily}`
  let view: View = { lots: [], stamp: "", open: null, language: null }
  let shown: { height: number; alpha: number }[][] = [] // where every floor is now, on its way to its height
  let gaps: number[] = []
  let width = 0, height = 0, plate = 0, dense = 1
  let intro = -85, angle = 0, speed = 0, yaw = -40, tilt = 60, leanX = 0, leanY = 0
  let held: { x: number; moved: number } | null = null
  let running = false, raf = 0, last = 0

  // ---- From the block to the screen. x and y lie on the ground from its middle, z is up. All in shares of the block's side.
  let sin = 0, cos = 1, flat = 0.5, rise = 0.86
  const turn = () => {
    const [a, b] = [(yaw * Math.PI) / 180, (tilt * Math.PI) / 180]
    ;[sin, cos, flat, rise] = [Math.sin(a), Math.cos(a), Math.cos(b), Math.sin(b)]
  }
  const at = (x: number, y: number, z: number) => [width / 2 + (x * cos - y * sin) * plate, height / 2 + 0.32 * plate + ((x * sin + y * cos) * flat - z * rise) * plate]
  /** From here on, one unit right and one down draw along the ground's x and y at height z. */
  const onGround = (x: number, y: number, z: number) => {
    const [ox, oy] = at(x, y, z)
    pen.setTransform(cos * plate * dense, sin * flat * plate * dense, -sin * plate * dense, cos * flat * plate * dense, ox * dense, oy * dense)
  }
  const SIDES = [[0, 1, 1, 0], [0, -1, -1, 0], [1, 0, 0, -1], [-1, 0, 0, 1]] // which way each wall faces, and runs
  const walls = (x: number, y: number, half: number, z: number, tall: number, paint: (side: number, wide: number, tall: number) => void) => {
    SIDES.forEach(([nx, ny, rx, ry], i) => {
      if (nx * sin + ny * cos <= 0) return // looks away from us
      const [ox, oy] = at(x + (nx - rx) * half, y + (ny - ry) * half, z + tall)
      // Along the wall in pixels, and down it.
      pen.setTransform((rx * cos - ry * sin) * dense, (rx * sin + ry * cos) * flat * dense, 0, rise * dense, ox * dense, oy * dense)
      paint(i, half * 2 * plate, tall * plate)
    })
  }

  const HALF = 0.11 // half a building's side
  const place = ({ col, row }: Lot) => [(col + 0.5) / 3 - 0.5, (row + 0.5) / 3 - 0.5]
  const order = () => view.lots.map((_, i) => i).sort((a, b) => depth(view.lots[a]) - depth(view.lots[b]))
  const depth = (lot: Lot) => { const [x, y] = place(lot); return x * sin + y * cos }
  const topOf = (i: number) => shown[i].reduce((sum, floor) => sum + floor.height + (floor.height > 0.004 ? gaps[i] : 0), 0)

  const label = (text: string, x: number, y: number, bold = "") => {
    pen.setTransform(dense, 0, 0, dense, 0, 0)
    pen.font = font(13, 700)
    const first = bold ? pen.measureText(`${bold} `).width : 0
    pen.font = font(13, 500)
    const wide = first + pen.measureText(text).width + 16
    const left = Math.min(width - wide - 2, Math.max(2, x - (bold ? 0 : wide / 2)))
    pen.fillStyle = INK
    pen.fillRect(left, y - 12, wide, 24)
    pen.fillStyle = "#fff"
    pen.textBaseline = "middle"
    pen.fillText(text, left + 8 + first, y + 1)
    if (!bold) return
    pen.font = font(13, 700)
    pen.fillText(bold, left + 8, y + 1)
  }

  const draw = () => {
    turn()
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = "#a9b2b5"
    walls(0, 0, 0.5, -0.05, 0.05, (_, wide, tall) => pen.fillRect(0, 0, wide, tall))
    onGround(-0.5, -0.5, 0)
    pen.fillStyle = "#b9c7a4"
    pen.fillRect(0, 0, 1, 1)
    pen.fillStyle = "#e9edee"
    for (const line of [1 / 3, 2 / 3]) { pen.fillRect(0, line - 0.012, 1, 0.024); pen.fillRect(line - 0.012, 0, 0.024, 1) }
    pen.fillStyle = "rgba(28,33,38,.75)"
    pen.textAlign = "right"
    pen.font = font(1, 700)
    pen.save(); pen.translate(0.96, 0.93); pen.scale(0.085, 0.085); pen.textBaseline = "alphabetic"; pen.fillText(view.stamp, 0, 0); pen.restore()
    pen.textAlign = "left"

    for (const i of order()) {
      const [x, y] = place(view.lots[i])
      if (view.open === i) {
        onGround(x, y, 0)
        pen.fillStyle = "rgba(255,255,255,.7)"
        pen.fillRect(-0.145, -0.145, 0.29, 0.29)
      }
      let z = 0
      view.lots[i].floors.forEach(({ color }, f) => {
        const floor = shown[i][f]
        if (floor.height < 0.001) return
        pen.globalAlpha = floor.alpha
        walls(x, y, HALF, z, floor.height, (side, wide, tall) => {
          pen.fillStyle = side < 2 ? color : mix(color, 0, 0.28)
          pen.fillRect(0, 0, wide, tall)
          // Windows, in the wall's own tone.
          pen.fillStyle = "rgba(21,18,10,.16)"
          for (let down = tall - 8; down > 0; down -= 8) pen.fillRect(0, down, wide, 2)
          for (let along = 7; along < wide; along += 9) pen.fillRect(along, 0, 2, tall)
        })
        z += floor.height
        onGround(x, y, z)
        pen.fillStyle = mix(color, 255, 0.26)
        pen.fillRect(-HALF, -HALF, HALF * 2, HALF * 2)
        z += gaps[i]
      })
      pen.globalAlpha = 1
    }

    // Names go on last, in front of every wall.
    for (const i of order()) {
      const [x, y] = place(view.lots[i])
      if (view.open === i) {
        let z = 0
        view.lots[i].floors.forEach(({ name, height: goal }, f) => {
          if (goal) {
            const [lx, ly] = at(x, y, z + shown[i][f].height / 2)
            label(name, lx + plate * 0.17, ly, lineCounts(i, f))
          }
          z += shown[i][f].height + (goal ? gaps[i] : 0)
        })
      } else if (view.open === null && topOf(i) > 0.002 && (plate >= 260 || i < 3)) {
        const [lx, ly] = at(x, y, topOf(i))
        label(view.lots[i].name, lx, ly - 24)
      }
    }
  }
  let lineCounts: (lot: number, floor: number) => string = () => ""

  // ---- Movement
  const frame = (now: number) => {
    raf = 0
    const dt = Math.min(0.05, (now - (last || now - 16)) / 1000)
    last = now
    const ease = (rate: number) => (calm.matches ? 1 : 1 - Math.exp(-rate * dt))
    intro *= calm.matches ? 0 : Math.exp(-2.8 * dt)
    if (!held) { angle += speed; speed *= Math.exp(-3.7 * dt) }
    let rest = Math.abs(intro) + Math.abs(speed)
    const toward = (from: number, to: number, rate: number, weight: number) => {
      const next = from + (to - from) * ease(rate)
      rest += Math.abs(to - next) * weight
      return Math.abs(to - next) * weight < 0.02 ? to : next
    }
    const lean = calm.matches ? 0 : 1
    yaw = toward(yaw, 45 + intro + angle + leanX * 24 * lean, 5, 1)
    tilt = toward(tilt, 60 - leanY * 9 * lean, 5, 1)
    view.lots.forEach((lot, i) => {
      gaps[i] = toward(gaps[i], view.open === i ? 0.055 : 0, 7, 400)
      lot.floors.forEach((floor, f) => {
        const now = shown[i][f]
        now.height = toward(now.height, floor.height, 7, 400)
        now.alpha = toward(now.alpha, view.language && view.language !== floor.name ? 0.1 : view.open !== null && view.open !== i ? 0.28 : 1, 12, 20)
      })
    })
    draw()
    if (running && (rest > 0.05 || held)) raf = requestAnimationFrame(frame)
    else last = 0
  }
  const wake = () => { if (running && plate) raf ||= requestAnimationFrame(frame) }

  // ---- Pointer
  const move = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      leanX = (event.clientX / innerWidth - 0.5) * 2
      leanY = (event.clientY / innerHeight - 0.5) * 2
    }
    if (held) {
      const dx = event.clientX - held.x
      held.x = event.clientX
      held.moved += Math.abs(dx)
      speed = dx * 0.35
      angle += speed
    }
    wake()
  }
  const release = () => { held = null; wake() }
  window.addEventListener("pointermove", move, { passive: true })
  window.addEventListener("pointerup", release)
  window.addEventListener("pointercancel", release)
  const observer = new ResizeObserver(() => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    dense = Math.min(2, devicePixelRatio)
    plate = Math.max(110, Math.min(width / 1.5, height / 1.5))
    canvas.width = Math.round(width * dense)
    canvas.height = Math.round(height * dense)
    if (shown.length) draw()
    wake()
  })
  observer.observe(canvas)

  return {
    show(next: View, counts: typeof lineCounts) {
      if (shown.length !== next.lots.length) {
        shown = next.lots.map(({ floors }) => floors.map(() => ({ height: 0, alpha: 1 })))
        gaps = next.lots.map(() => 0)
      }
      view = next
      lineCounts = counts
      wake()
    },
    run(on: boolean) {
      running = on
      if (on) { intro = -85; angle = speed = 0; wake() } else { cancelAnimationFrame(raf); raf = last = 0; held = null }
    },
    grab(x: number) { held = { x, moved: 0 }; speed = 0 },
    /** True while the pointer has dragged the city instead of pressing on it. */
    dragged: () => (held?.moved ?? 0) > 6,
    /** The building under a point on the canvas, nearest first. */
    find(px: number, py: number) {
      turn()
      const edge = (HALF * (Math.abs(sin) + Math.abs(cos))) * plate
      return order().reverse().find((i) => {
        const [x, y] = place(view.lots[i])
        const [sx, base] = at(x, y, 0)
        return Math.abs(px - sx) < edge && py < base + edge * flat && py > at(x, y, topOf(i))[1] - edge * flat
      }) ?? null
    },
    destroy() {
      cancelAnimationFrame(raf)
      running = false
      observer.disconnect()
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", release)
      window.removeEventListener("pointercancel", release)
    },
  }
}
