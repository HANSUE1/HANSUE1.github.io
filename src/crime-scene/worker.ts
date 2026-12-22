// The 3D room's own thread, built into js/react/room-worker.js. Loading, building and drawing the room all happen here, so
// none of it can hold up the page while somebody scrolls. room.ts is its other end. Browsers without OffscreenCanvas cannot
// do that: there room.ts imports this file and runs the room on the page.
import type { Command, Controls, Reply, Start } from "./messages"
import { IN_PAGE } from "./props/kit"
import { createCrimeScene } from "./scene"

export { createCrimeScene }

const reply = (message: Reply) => self.postMessage(message)

if (!IN_PAGE) self.onmessage = async ({ data: start }: MessageEvent<Start>) => {
  try {
    const room: Controls = await createCrimeScene(start, reply)
    self.onmessage = ({ data: [name, ...values] }: MessageEvent<Command>) => (room[name] as (...values: unknown[]) => void)(...values)
    reply(["ready"])
  } catch (error) {
    reply(["failed", String(error)])
  }
}
