import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ease } from '../../demos/introduce-experience/src/timeline'
import micrograph from '../assets/introduce/sample-017.png'
import wordmark from '../assets/introduce/sitas-wordmark.png'
import { useSite } from '../context/SiteContext'
import { paintTerminal, watchTerminal, type TerminalGuide } from './introduce-experience/terminalCanvas'
import './introduce-intro.css'

const motionPreference = '(prefers-reduced-motion: reduce)'
const readDuration = 2000
const brandStart = 5000
const exitDuration = 420
const gridDuration = 1850

const logs = {
  read: ['OPEN SAMPLE_017.TIF', 'PARSE TIFF HEADER', 'DECODE IMAGE PIXELS'],
  check: ['FILE READ COMPLETE', 'CHECK EMBEDDED WATERMARK', 'WATERMARK NOT FOUND'],
  brand: ['CAPTURE MICROGRAPH', 'EMBED DIGITAL WATERMARK', 'VERIFY IMAGE SOURCE'],
} as const

const firstFrame = { scene: 'read', line: 0, explore: false } as const
const lastFrame = { scene: 'brand', line: 1, explore: true } as const
type Frame = { scene: keyof typeof logs; line: number; explore: boolean; revealedThrough?: number }

const cues: ReadonlyArray<readonly [number, Frame]> = [
  [420, { ...firstFrame, line: 1 }],
  [630, { ...firstFrame, line: 1, revealedThrough: 2 }],
  [1230, { ...firstFrame, line: 2 }],
  [readDuration, { scene: 'check', line: 0, explore: false }],
  [2550, { scene: 'check', line: 1, explore: false }],
  [3350, { scene: 'check', line: 2, explore: false }],
  [brandStart, { ...lastFrame, explore: false }],
  [7100, lastFrame],
]

function FileReadProgress({ complete, hidden, exiting }: { complete: boolean; hidden: boolean; exiting: boolean }) {
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    if (complete || exiting) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start
      const value = Math.min(99, Math.floor(elapsed / readDuration * 100))
      // Hold the storyboard's 36% reading briefly as the header is parsed.
      setPercent(value >= 36 && value < 42 ? 36 : value)
    }, 24)
    return () => window.clearInterval(timer)
  }, [complete, exiting])

  const value = complete ? 100 : percent
  return (
    <div className="introduce-intro__file-read" aria-hidden={hidden}>
      <span className="introduce-intro__percentage" aria-hidden="true">( {value}% )</span>
      <span className="introduce-intro__status" aria-hidden="true">FILE READ</span>
      <progress className="introduce-intro__progress" aria-label="File read" max={100} value={value} />
    </div>
  )
}

function FrameCorners() {
  return (
    <span className="introduce-intro__corners" aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  )
}

function measureTerminalGuide(dialog: HTMLDialogElement, canvas: HTMLCanvasElement, stageHeight: number): TerminalGuide {
  const surface = canvas.getBoundingClientRect()
  const bounds = (part: string) => dialog.querySelector(`.introduce-intro__${part}`)?.getBoundingClientRect() ?? surface
  const center = (part: string) => {
    const rect = bounds(part)
    return { x: rect.left + rect.width / 2 - surface.left, y: rect.top + rect.height / 2 - surface.top }
  }
  const top = bounds('rule--top')
  const bottom = bounds('rule--bottom')
  return {
    left: top.left - surface.left,
    right: top.right - surface.left,
    top: top.top + top.height / 2 - surface.top,
    bottom: bottom.top + bottom.height / 2 - surface.top,
    stageHeight,
    sources: [center('logs'), center('process'), center('brand')],
  }
}

export function IntroduceIntro({ expandGrid = true, onExitStart, onComplete }: { expandGrid?: boolean; onExitStart?: () => void; onComplete: () => void }) {
  const { theme } = useSite()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<HTMLCanvasElement>(null)
  const [frame, setFrame] = useState<Frame>(() =>
    window.matchMedia(motionPreference).matches ? lastFrame : firstFrame,
  )
  const [exit, setExit] = useState<'fade' | 'grid' | null>(null)
  const exiting = exit !== null
  const expandingGrid = exit === 'grid'
  const completeExit = useEffectEvent(finishExit)

  function finishExit() {
    const dialog = dialogRef.current
    if (!dialog?.open) return
    dialog.close()
    onComplete()
  }

  function beginExit(action: 'skip' | 'explore') {
    if (exiting) {
      if (expandingGrid && action === 'skip') finishExit()
      return
    }
    onExitStart?.()
    if (action === 'explore' && expandGrid && !window.matchMedia(motionPreference).matches) {
      canvasRef.current?.focus({ preventScroll: true })
      setExit('grid')
    } else {
      setExit('fade')
    }
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    canvasRef.current?.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  useEffect(() => {
    if (exiting) return
    const preference = window.matchMedia(motionPreference)
    const timers = preference.matches ? [] : cues.map(([time, next]) =>
      window.setTimeout(() => setFrame(next), time),
    )
    const onMotionChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return
      timers.forEach(timer => window.clearTimeout(timer))
      setFrame(lastFrame)
    }
    preference.addEventListener('change', onMotionChange)
    return () => {
      timers.forEach(timer => window.clearTimeout(timer))
      preference.removeEventListener('change', onMotionChange)
    }
  }, [exiting])

  useEffect(() => {
    if (exit !== 'fade') return
    const preference = window.matchMedia(motionPreference)
    const timer = window.setTimeout(() => completeExit(), preference.matches ? 0 : exitDuration)
    return () => window.clearTimeout(timer)
  }, [exit])

  useLayoutEffect(() => {
    if (!expandingGrid) return
    const dialog = dialogRef.current
    const surface = terminalRef.current
    if (!dialog || !surface?.getContext('2d')) {
      completeExit()
      return
    }

    const preference = window.matchMedia(motionPreference)
    const stageGrid = document.querySelector<HTMLCanvasElement>('.phase04-origin-grid')
    const stage = stageGrid?.parentElement
    let progress = 0
    let guide: TerminalGuide
    const unwatch = watchTerminal(surface, () => {
      guide = measureTerminalGuide(dialog, surface, stageGrid?.clientHeight || surface.clientHeight)
      paintTerminal(surface, theme, progress, guide)
    })
    const onMotionChange = () => { if (preference.matches) completeExit() }
    preference.addEventListener('change', onMotionChange)

    const start = performance.now()
    let animation = 0
    const tick = (now: number) => {
      progress = Math.min(1, (now - start) / gridDuration)
      const gridBlend = ease(progress, .86, 1)
      dialog.style.setProperty('--intro-story-opacity', String(1 - ease(progress, 0, .34)))
      dialog.style.setProperty('--intro-background-opacity', String(1 - ease(progress, .22, .95)))
      surface.style.opacity = String(1 - gridBlend)
      stage?.style.setProperty('--intro-stage-opacity', String(gridBlend))
      paintTerminal(surface, theme, progress, guide)
      if (progress < 1) animation = requestAnimationFrame(tick)
      else completeExit()
    }
    animation = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(animation)
      preference.removeEventListener('change', onMotionChange)
      unwatch()
      stage?.style.removeProperty('--intro-stage-opacity')
    }
  }, [expandingGrid, theme])

  const { scene, line, explore, revealedThrough = line } = frame
  const hasWarning = scene === 'check' && line === 2
  const showWarning = hasWarning || scene === 'brand'

  return (
    <dialog
      ref={dialogRef}
      className="introduce-intro"
      aria-label="SITAS introduction"
      aria-describedby="introduce-intro-description"
      lang="en"
      data-scene={scene}
      data-exiting={exiting}
      data-expanding-grid={expandingGrid}
      style={{ '--read-duration': `${readDuration}ms`, '--exit-duration': `${exitDuration}ms` } as CSSProperties}
      onCancel={event => {
        event.preventDefault()
        beginExit('skip')
      }}
    >
      <div className="introduce-intro__canvas" ref={canvasRef} tabIndex={-1}>
        <p id="introduce-intro-description" className="sr-only">A sample micrograph and a fictional article illustrate a watermark check.</p>
        <button type="button" className="introduce-intro__skip" onClick={() => beginExit('skip')}>
          Skip intro
        </button>

        <div className="introduce-intro__stage" inert={expandingGrid}>
          <div className="introduce-intro__rule introduce-intro__rule--top" aria-hidden="true"><i /></div>
          <ul className="introduce-intro__logs" aria-label="Demo log">
            {logs[scene].map((entry, index) => (
              <li key={entry} data-current={index === line} data-pending={scene !== 'brand' && index > revealedThrough}>
                // {entry}
              </li>
            ))}
          </ul>

          <div className="introduce-intro__center">
            <FileReadProgress complete={scene !== 'read'} hidden={scene === 'brand'} exiting={exiting} />
            {scene === 'brand' && <p className="introduce-intro__process">CAPTURE → VERIFY</p>}
          </div>

          <div className="introduce-intro__visual">
            <figure className="introduce-intro__original" aria-hidden={scene !== 'read'}>
              <figcaption>ORIGINAL MICROGRAPH</figcaption>
              <div className="introduce-intro__scan-frame">
                <img src={micrograph} width="328" height="132" alt="Green cell-like structures under a microscope" />
                <img className="introduce-intro__scan-reveal" src={micrograph} width="328" height="132" alt="" />
                <span className="introduce-intro__scan-line" aria-hidden="true" />
                <FrameCorners />
              </div>
              <span className="introduce-intro__filename">sample_017.tif</span>
            </figure>

            <div className="introduce-intro__check" aria-hidden={scene !== 'check'}>
              <figure className="introduce-intro__article">
                <div className="introduce-intro__paper">
                  <p>ARTICLE PREVIEW</p>
                  <span className="introduce-intro__paper-lines" aria-hidden="true" />
                  <div className="introduce-intro__paper-photo" data-flagged={showWarning}>
                    <img src={micrograph} width="328" height="132" alt="A crop of the same micrograph in a fictional article" />
                    <FrameCorners />
                  </div>
                  <span className="introduce-intro__paper-tail" aria-hidden="true" />
                </div>
                <figcaption>REPUBLISHED COPY</figcaption>
              </figure>

              <div className="introduce-intro__warning" data-visible={showWarning} role="status">
                {showWarning && <>
                  <p>SOURCE UNVERIFIED</p>
                  <p>No embedded watermark found.</p>
                </>}
              </div>
            </div>

            <div className="introduce-intro__brand" aria-hidden={scene !== 'brand'}>
              <img className="introduce-intro__wordmark" src={wordmark} width="252" height="59" alt="SITAS" />
              <p className="introduce-intro__tagline">
                Protect research images<br />
                from the moment of capture.
              </p>
              <div className="introduce-intro__explore-slot">
                {explore && (
                  <button className="introduce-intro__explore" type="button" onClick={() => beginExit('explore')}>
                    Explore SITAS <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="introduce-intro__rule introduce-intro__rule--bottom" aria-hidden="true"><i /></div>
        </div>
      </div>
      {expandingGrid && <canvas className="introduce-intro__terminal" ref={terminalRef} aria-hidden="true" />}
    </dialog>
  )
}
