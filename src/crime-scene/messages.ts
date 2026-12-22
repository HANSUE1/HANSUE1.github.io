// What the page and the room's worker say to each other. Types only: the two are built into separate files and share no code.

export type Vec = [number, number, number]
/** Where the camera stands and what it looks at. `light` is the exposure. */
export type Pose = { eye: Vec; look: Vec; light?: number }

/** What the page can ask of the room. Each call travels as a message: ["focus", 2]. */
export type Controls = {
  /** Draws while true. */
  run: (on: boolean) => void
  resize: (width: number, height: number) => void
  /** Moves the camera to a piece of evidence, or back out to the room. */
  focus: (index: number | null) => void
  /** Walks the camera to a pose, or hands it back to the Investigate chapter with null. */
  tour: (pose: Pose | null) => void
  /** Pointer position on the canvas, 0 to 1 from the top left; null lets the flashlight wander. */
  aim: (at: { x: number; y: number } | null) => void
  /** Marks a piece as examined: its marker stops calling for attention. */
  found: (index: number, on: boolean) => void
}
export type Command = { [Name in keyof Controls]: [Name, ...Parameters<Controls[Name]>] }[keyof Controls]

/** The first message, which hands the canvas over. `files` is the address of models/crime-scene/. */
export type Start = { canvas: OffscreenCanvas | HTMLCanvasElement; files: string; width: number; height: number; pixelRatio: number; small: boolean }

/** x, y, width and height on the canvas, in pixels. */
export type Box = [number, number, number, number]
export type Reply =
  | ["ready"]
  | ["failed", string]
  /** The graphics card dropped the room. */
  | ["lost"]
  /** This machine cannot draw it smoothly, even at the lowest resolution. */
  | ["slow"]
  /** Where each piece of evidence is on the screen now, for the buttons that ride on them. */
  | ["spots", Box[]]
