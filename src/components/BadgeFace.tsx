import { useEffect, useRef, type PointerEvent } from 'react'

type Position = { angle: number; pull: number }
type Grab = {
  pointer: number
  x: number
  y: number
  reach: number
  sideLimit: number
  pullLimit: number
  position: Position
  moved: boolean
}

type Props = {
  image: string
  name: string
  bandText: string
  label: string
  flipped: boolean
  onFlip: () => void
  onHeldChange: (held: boolean) => void
  onInteract: () => void
}

const resting = { angle: 0, pull: 0 }
const clampOffset = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

export function BadgeFace({ image, name, bandText, label, flipped, onFlip, onHeldChange, onInteract }: Props) {
  const face = useRef<HTMLDivElement>(null)
  const grab = useRef<Grab | null>(null)
  const position = useRef(resting)
  const frame = useRef(0)
  const wasDragged = useRef(false)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function paint(next: Position) {
    position.current = next
    face.current?.style.setProperty('--badge-angle', `${next.angle}rad`)
    face.current?.style.setProperty('--badge-pull', `${next.pull}px`)
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const holder = face.current
    const stage = holder?.parentElement?.getBoundingClientRect()
    if (!holder || !stage || !event.isPrimary || event.button > 0 || grab.current) return

    if (event.pointerType !== 'touch') {
      event.preventDefault()
      event.currentTarget.focus({ preventScroll: true })
    }
    cancelAnimationFrame(frame.current)
    wasDragged.current = false
    grab.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      reach: Math.max(72, event.clientY - stage.top),
      sideLimit: stage.width * 0.19,
      pullLimit: stage.height * 0.07,
      position: position.current,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    holder.dataset.held = 'true'
    onHeldChange(true)
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const held = grab.current
    if (!held || held.pointer !== event.pointerId) return
    const dx = event.clientX - held.x
    const dy = event.clientY - held.y
    if (!held.moved && Math.hypot(dx, dy) < 6) return

    held.moved = true
    const angle = Math.atan2(-clampOffset(dx, held.sideLimit), held.reach)
    const pull = clampOffset(held.position.pull + dy, held.pullLimit)
    paint({ angle: clampOffset(held.position.angle + angle, 0.29), pull })
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const held = grab.current
    if (!held || held.pointer !== event.pointerId) return
    grab.current = null
    wasDragged.current = held.moved || event.type !== 'pointerup' ||
      Math.hypot(event.clientX - held.x, event.clientY - held.y) >= 6
    face.current?.removeAttribute('data-held')
    const completed = event.type === 'pointerup'
    const release = () => {
      onHeldChange(false)
      if (completed) onInteract()
    }

    if (!held.moved || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paint(resting)
      release()
      return
    }

    const released = position.current
    const start = performance.now()
    const settle = (now: number) => {
      const seconds = (now - start) / 1000
      if (seconds >= 0.65) {
        paint(resting)
        release()
        return
      }
      const spring = Math.cos(seconds * 17) * Math.exp(-seconds * 7)
      paint({ angle: released.angle * spring, pull: released.pull * spring })
      frame.current = requestAnimationFrame(settle)
    }
    frame.current = requestAnimationFrame(settle)
  }

  return <div className="about-badge__fallback" ref={face}>
    <div className="about-badge__static" aria-hidden="true">
      <div className="about-badge__band-text">
        {Array.from(bandText, (letter, index) => <span key={index}>{letter}</span>)}
      </div>
      <div className="about-badge__hardware">
        <span className="about-badge__slot" />
        <span className="about-badge__ring" />
      </div>
    </div>
    <button className="about-badge__flip" type="button" aria-pressed={flipped} aria-label={label}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish}
      onClick={(event) => {
        if (event.detail === 0 || !wasDragged.current) onFlip()
      }}>
      <img className="about-badge__face" src={image} alt="" width="1024" height="1536"
        loading="lazy" decoding="async" draggable={false} data-back={flipped} />
      {!flipped && <span className="about-badge__photo-name" lang="en" aria-hidden="true">{name}</span>}
    </button>
  </div>
}
