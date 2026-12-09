import { useLayoutEffect, useRef } from 'react'
import { useSite } from '../../context/SiteContext'
import { landRows } from './landRows'

type Vector = { x: number; y: number; z: number }
type Projected = Vector & { scale: number }

const radians = Math.PI / 180
const pointOnSphere = (latitude: number, longitude: number): Vector => {
  const lat = latitude * radians
  const lon = longitude * radians
  return { x: Math.cos(lat) * Math.sin(lon), y: -Math.sin(lat), z: Math.cos(lat) * Math.cos(lon) }
}

const points = landRows.flatMap(([latitude, count, mask]) =>
  Array.from({ length: count }, (_, index) => ({
    position: pointOnSphere(latitude, (index + 0.5 * (Math.abs(latitude) % 2)) * 360 / count - 180),
    land: Boolean(parseInt(mask[Math.floor(index / 4)], 16) & (1 << (index % 4))),
  })),
)

const parallels = Array.from({ length: 11 }, (_, index) =>
  Array.from({ length: 121 }, (_, step) => pointOnSphere(index * 15 - 75, step * 3)),
)
const meridians = Array.from({ length: 12 }, (_, index) =>
  Array.from({ length: 61 }, (_, step) => pointOnSphere(step * 3 - 90, index * 30)),
)
const graticule = [...parallels, ...meridians]

// Schematic connection points are shown without institution labels.
const nodes = [[46, 3], [34, -118], [41, -74], [-23, -47], [37, 138], [2, 104], [-32, 152], [-27, 28]]
  .map(([lat, lon]) => pointOnSphere(lat, lon))
const routes = [[0, 2], [0, 4], [0, 7], [1, 3], [2, 3], [0, 5], [5, 6], [5, 4]]
  .map(([from, to]) => {
    const a = nodes[from]
    const b = nodes[to]
    const angle = Math.acos(a.x * b.x + a.y * b.y + a.z * b.z)
    const divisor = Math.sin(angle)
    return Array.from({ length: 61 }, (_, index) => {
      const t = index / 60
      const start = Math.sin((1 - t) * angle) / divisor
      const end = Math.sin(t * angle) / divisor
      const altitude = 1 + 0.16 * Math.sin(Math.PI * t)
      return {
        x: (a.x * start + b.x * end) * altitude,
        y: (a.y * start + b.y * end) * altitude,
        z: (a.z * start + b.z * end) * altitude,
      }
    })
  })

export function PartnershipGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { theme } = useSite()

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !canvas.parentElement) return
    const frame = canvas.parentElement
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const style = getComputedStyle(canvas)
    const color = style.getPropertyValue('--accent-primary').trim()
    const nodeColor = style.getPropertyValue('--accent-ink').trim()
    const light = theme === 'light'
    const narrow = window.matchMedia('(max-width: 720px)')

    let width = 0
    let height = 0
    let raf = 0
    let elapsed = 0
    let previous = 0
    let visible = false
    let pointerX = 0
    let pointerY = 0
    let xTilt = 0
    let yTilt = 0

    const paint = () => {
      if (!width || !height) return
      const size = Math.min(width, height)
      const radius = size * 0.392
      const originX = width * 0.5
      const originY = height * 0.5
      const spin = -0.29 + elapsed * 0.000075 + xTilt * 0.19
      const pitch = -0.41 + yTilt * 0.16
      const sinSpin = Math.sin(spin)
      const cosSpin = Math.cos(spin)
      const sinPitch = Math.sin(pitch)
      const cosPitch = Math.cos(pitch)
      const depth = 5.6
      const horizon = 1 / depth
      const project = ({ x, y, z }: Vector): Projected => {
        const turnedX = x * cosSpin + z * sinSpin
        const turnedZ = z * cosSpin - x * sinSpin
        const projectedZ = y * sinPitch + turnedZ * cosPitch
        const scale = depth / (depth - projectedZ)
        return {
          x: originX + turnedX * radius * scale,
          y: originY + (y * cosPitch - turnedZ * sinPitch) * radius * scale,
          z: projectedZ,
          scale,
        }
      }
      const trace = (lines: Vector[][], front: boolean) => {
        context.beginPath()
        for (const line of lines) {
          let drawing = false
          for (const point of line) {
            const p = project(point)
            if (front ? p.z < horizon : p.z >= horizon) {
              drawing = false
              continue
            }
            if (drawing) context.lineTo(p.x, p.y)
            else context.moveTo(p.x, p.y)
            drawing = true
          }
        }
        context.stroke()
      }

      context.clearRect(0, 0, width, height)
      context.strokeStyle = color
      context.fillStyle = color
      context.lineWidth = 0.65
      context.globalAlpha = light ? 0.12 : 0.10
      trace(graticule, false)
      context.globalAlpha = light ? 0.27 : 0.24
      trace(graticule, true)

      context.beginPath()
      context.arc(originX, originY, radius / Math.sqrt(1 - horizon * horizon), 0, Math.PI * 2)
      context.globalAlpha = light ? 0.57 : 0.48
      context.stroke()
      for (let ring = 1; ring <= 2; ring++) {
        context.globalAlpha = ring === 1 ? 0.24 : 0.13
        context.beginPath()
        context.arc(originX, originY, radius * (1.08 + ring * 0.058), 0, Math.PI * 2)
        context.stroke()
      }

      const dotSize = narrow.matches ? 0.8 : 1.05
      for (const { position, land } of points) {
        const p = project(position)
        if (p.z < horizon) continue
        const emphasis = (p.z - horizon) / (1 - horizon)
        const dot = (land ? dotSize * 1.15 : dotSize * 0.54) * p.scale
        context.globalAlpha = land ? 0.35 + emphasis * 0.48 : 0.09 + emphasis * 0.16
        context.beginPath()
        context.arc(p.x, p.y, dot, 0, Math.PI * 2)
        context.fill()
      }

      context.strokeStyle = nodeColor
      context.fillStyle = nodeColor
      context.globalAlpha = light ? 0.55 : 0.46
      context.lineWidth = 0.9
      trace(routes, true)
      for (const position of nodes) {
        const p = project(position)
        if (p.z < horizon) continue
        context.beginPath()
        context.arc(p.x, p.y, 4.1, 0, Math.PI * 2)
        context.globalAlpha = 0.54
        context.stroke()
        context.beginPath()
        context.arc(p.x, p.y, 1.75, 0, Math.PI * 2)
        context.globalAlpha = 0.93
        context.fill()
      }
      routes.forEach((route, index) => {
        const tick = Math.floor((elapsed * 0.012 + 13 * index) % route.length)
        const p = project(route[tick])
        if (p.z < horizon) return
        context.globalAlpha = 0.96
        context.beginPath()
        context.arc(p.x, p.y, 1.65, 0, Math.PI * 2)
        context.fill()
      })
      context.globalAlpha = 1
    }

    const tick = (now: number) => {
      raf = 0
      elapsed += previous ? Math.min(now - previous, 50) : 0
      previous = now
      xTilt += (pointerX - xTilt) * 0.045
      yTilt += (pointerY - yTilt) * 0.045
      paint()
      syncAnimation()
    }
    const syncAnimation = () => {
      if (!motion.matches && visible && !document.hidden) {
        if (!raf) raf = requestAnimationFrame(tick)
      } else {
        cancelAnimationFrame(raf)
        raf = 0
        previous = 0
        if (motion.matches) {
          elapsed = 0
          xTilt = yTilt = 0
          paint()
        }
      }
    }
    const resize = () => {
      const rect = frame.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75)
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      paint()
    }
    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const rect = frame.getBoundingClientRect()
      pointerX = 2 * (event.clientX - rect.left) / rect.width - 1
      pointerY = 2 * (event.clientY - rect.top) / rect.height - 1
    }
    const resetPointer = () => { pointerX = pointerY = 0 }
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncAnimation()
    })
    const sizing = new ResizeObserver(resize)
    resize()
    sizing.observe(frame)
    viewport.observe(frame)
    frame.addEventListener('pointermove', handlePointer)
    frame.addEventListener('pointerleave', resetPointer)
    motion.addEventListener('change', syncAnimation)
    document.addEventListener('visibilitychange', syncAnimation)
    return () => {
      cancelAnimationFrame(raf)
      sizing.disconnect()
      viewport.disconnect()
      frame.removeEventListener('pointermove', handlePointer)
      frame.removeEventListener('pointerleave', resetPointer)
      motion.removeEventListener('change', syncAnimation)
      document.removeEventListener('visibilitychange', syncAnimation)
    }
  }, [theme])

  return <div className="partner-globe" aria-hidden="true">
    <div className="partner-globe__axis" />
    <canvas ref={canvasRef} />
  </div>
}
