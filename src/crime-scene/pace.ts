// Keeps the room smooth before it keeps it sharp: when frames take too long, the picture is drawn at a lower resolution.
const SAMPLE = 40 // frames that are averaged
const SETTLE = 12 // frames that pay for the last change, and don't count
const LATE = 23 // ms: clearly under 60 frames a second
const HOPELESS = 55
const STEPS = [1, 0.78, 0.6]

/** Calls `resolution` with a share of the full pixel ratio, and `slow` once if even the lowest is not enough. */
export function createPace(resolution: (share: number) => void, slow: () => void) {
  let step = 0, frames = 0, sum = 0, before = Infinity, done = false
  const restart = () => { frames = sum = 0 }
  return {
    restart,
    /** Call once a frame with the milliseconds since the last one. */
    frame(took: number) {
      if (done || ++frames <= SETTLE) return
      sum += took
      if (frames < SETTLE + SAMPLE) return
      const average = sum / SAMPLE
      restart()
      if (average < LATE) return void (before = Infinity)
      const helped = average < before * 0.88
      if (helped && step < STEPS.length - 1) {
        before = average
        // Far too slow: don't spend another second on finding out that one step was not enough.
        step = average > 40 ? STEPS.length - 1 : step + 1
        return resolution(STEPS[step])
      }
      done = true
      if (average > HOPELESS) return slow()
      // Fewer pixels made no difference, so pixels are not what it is short of (a screen capped at 30, say): give the last step back.
      if (!helped) resolution(STEPS[step - 1])
    },
  }
}
