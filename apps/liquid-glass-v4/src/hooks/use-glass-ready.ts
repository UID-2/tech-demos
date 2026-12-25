import { useEffect, useState } from "react"

export function useGlassReady(): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const check = () => {
      setReady(document.querySelectorAll("[data-glass-ready]").length > 0)
    }
    check()
    const timer = window.setInterval(check, 300)
    const observer = new MutationObserver(check)
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-glass-ready"],
      childList: true,
    })
    return () => {
      window.clearInterval(timer)
      observer.disconnect()
    }
  }, [])

  return ready
}
