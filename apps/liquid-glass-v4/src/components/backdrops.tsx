import { useEffect, useRef, useState } from "react"
import type { BackdropId } from "@/lib/deck-state"

function usePrefersReducedMotion(): boolean {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setPaused(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  return paused
}

function MeshBackdrop({ paused }: { paused: boolean }) {
  return (
    <div className={`mesh-backdrop ${paused ? "is-paused" : ""}`}>
      <span className="mesh-blob mesh-blob-a" />
      <span className="mesh-blob mesh-blob-b" />
      <span className="mesh-blob mesh-blob-c" />
      <span className="mesh-blob mesh-blob-d" />
    </div>
  )
}

function SceneBackdrop({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let raf = 0
    const shapes = [
      { x: 0.18, y: 0.28, r: 90, hue: 198, speed: 0.35 },
      { x: 0.72, y: 0.22, r: 120, hue: 32, speed: 0.22 },
      { x: 0.48, y: 0.68, r: 150, hue: 280, speed: 0.18 },
      { x: 0.82, y: 0.74, r: 70, hue: 160, speed: 0.4 },
    ]

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (time: number) => {
      const w = window.innerWidth
      const h = window.innerHeight
      const t = paused ? 0 : time / 1000
      const pan = paused ? 0 : (t * 18) % 80

      const sky = ctx.createLinearGradient(0, 0, w, h)
      sky.addColorStop(0, "#10243d")
      sky.addColorStop(0.5, "#1b3b4a")
      sky.addColorStop(1, "#2a1d3d")
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.globalAlpha = 0.18
      ctx.strokeStyle = "#f8fafc"
      ctx.lineWidth = 10
      for (let x = -80 + pan; x < w + 80; x += 80) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x + h * 0.35, h)
        ctx.stroke()
      }
      ctx.restore()

      for (const shape of shapes) {
        const cx = (shape.x + Math.sin(t * shape.speed) * 0.08) * w
        const cy = (shape.y + Math.cos(t * shape.speed * 1.3) * 0.07) * h
        const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, shape.r)
        glow.addColorStop(0, `hsla(${shape.hue} 90% 70% / 0.95)`)
        glow.addColorStop(1, `hsla(${shape.hue} 80% 40% / 0)`)
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(cx, cy, shape.r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!paused) {
        raf = requestAnimationFrame(draw)
      }
    }

    const onResize = () => {
      resize()
      if (paused) {
        draw(performance.now())
      }
    }

    resize()
    window.addEventListener("resize", onResize)
    draw(performance.now())

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
    }
  }, [paused])

  return <canvas ref={canvasRef} className="scene-backdrop" />
}

function GridBackdrop({ paused }: { paused: boolean }) {
  return (
    <div className={`grid-backdrop ${paused ? "is-paused" : ""}`}>
      <div className="grid-lines" />
      <span className="grid-dot grid-dot-a" />
      <span className="grid-dot grid-dot-b" />
      <span className="grid-dot grid-dot-c" />
      <span className="grid-scan" />
    </div>
  )
}

export function BackdropLayer({ backdrop }: { backdrop: BackdropId }) {
  const paused = usePrefersReducedMotion()

  return (
    <div className="backdrop-layer" aria-hidden="true">
      {backdrop === "mesh" ? <MeshBackdrop paused={paused} /> : null}
      {backdrop === "scene" ? <SceneBackdrop paused={paused} /> : null}
      {backdrop === "grid" ? <GridBackdrop paused={paused} /> : null}
    </div>
  )
}
