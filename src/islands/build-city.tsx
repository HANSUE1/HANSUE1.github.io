// The city of repositories, mounted into #build-city once the page has nothing better to do, so that it never costs a frame of
// the ride. It moves only while it is in view.
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import BuildCity from "@/components/build-city"

function City({ host }: { host: HTMLElement }) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 })
    watch.observe(host)
    return () => watch.disconnect()
  }, [host])
  return <BuildCity running={inView} />
}

const host = document.getElementById("build-city")
if (host) {
  const mount = () => createRoot(host).render(<City host={host} />)
  // Safari has no requestIdleCallback.
  const whenIdle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(mount, { timeout: 3000 }) : setTimeout(mount, 600))
  if (document.readyState === "complete") whenIdle()
  else window.addEventListener("load", whenIdle, { once: true })
}
