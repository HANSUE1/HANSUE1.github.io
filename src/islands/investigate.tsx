// The way into the 3D crime scene: a button at its stop opens it over the page. Until then none of it is loaded, so the
// ride never waits for it.
import { createRoot, type Root } from "react-dom/client"
import InvestigatePanel from "@/components/investigate"

const button = document.getElementById("enter-scene")
const dialog = document.getElementById("scene-dialog") as HTMLDialogElement | null
const host = document.getElementById("scene")

if (button && dialog && host) {
  let root: Root | null = null
  const show = (running: boolean) => (root ??= createRoot(host)).render(<InvestigatePanel running={running} />)
  button.addEventListener("click", () => {
    dialog.showModal()
    show(true)
  })
  dialog.querySelector(".dialog-close")!.addEventListener("click", () => dialog.close())
  dialog.addEventListener("close", () => show(false))
  button.hidden = false
}
