import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import evidence from '../../data/bloodCellEvidence.json'
import type { EvidenceLabWords } from '../../i18n/evidenceLab'

export const evidenceFolder = `${import.meta.env.BASE_URL}samples/blood-cell/`
type Sample = 'reference' | 'modified'
export type View = { zoom: number; x: number; y: number }
export const initialView: View = { zoom: 1, x: 0, y: 0 }
const [rows, columns] = evidence.grid

function blockOutline() {
  const { block, width, height } = evidence
  return evidence.badBlocks.map(index => {
    const x = index % columns * block
    const y = Math.floor(index / columns) * block
    return `M${x} ${y}h${Math.min(block, width - x)}v${Math.min(block, height - y)}H${x}z`
  }).join('')
}

const outline = blockOutline()
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

function move(view: View, x: number, y: number): View {
  const edge = (view.zoom - 1) * 50
  return { ...view, x: clamp(x, -edge, edge), y: clamp(y, -edge, edge) }
}

export function ViewTools({ view, setView, words: w }: { view: View; setView: (view: View) => void; words: EvidenceLabWords }) {
  const zoom = (direction: number) => {
    const level = clamp(view.zoom + direction * .5, 1, 4)
    return move({ ...view, zoom: level }, view.x, view.y)
  }
  const pan = [[-12, 0, '←'], [0, -12, '↑'], [0, 12, '↓'], [12, 0, '→']] as const
  return <div className="evidence-view-tools">
    <div className="evidence-segment evidence-zoom">
      <button type="button" aria-label={w.zoomOut} disabled={view.zoom === 1} onClick={() => setView(zoom(-1))}>−</button>
      <output>{Math.round(view.zoom * 100)}%</output>
      <button type="button" aria-label={w.zoomIn} disabled={view.zoom === 4} onClick={() => setView(zoom(1))}>+</button>
    </div>
    {view.zoom > 1 && <div className="evidence-segment evidence-pan" role="group" aria-label={w.pan}>
      {pan.map(([x, y, arrow], i) => <button key={arrow} type="button" aria-label={w.panDirections[i]} onClick={() => setView(move(view, view.x + x, view.y + y))}>{arrow}</button>)}
    </div>}
    <button className="evidence-quiet" type="button" disabled={view.zoom === 1} onClick={() => setView(initialView)}>{w.reset}</button>
  </div>
}

function SampleImage({ sample, words: w }: { sample: Sample; words: EvidenceLabWords }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <p className="evidence-image-error" role="status">{w.imageLoadError}</p>
  return <img src={`${evidenceFolder}display/${sample}.webp`} alt={sample === 'reference' ? w.referenceAlt : w.modifiedAlt}
    width={evidence.width} height={evidence.height} draggable={false} onError={() => setFailed(true)} />
}

type Divider = { value: number; set: (value: number) => void }
type Drag = { kind: 'pan'; startX: number; startY: number; bounds: DOMRect; view: View } | { kind: 'wipe'; bounds: DOMRect }

export function EvidenceViewer({ sample, view, setView, words: w, divider, overlay = false }: {
  sample: Sample; view: View; setView: (view: View) => void; words: EvidenceLabWords; divider?: Divider; overlay?: boolean
}) {
  const drag = useRef<Drag | null>(null)
  const viewStyle = { transform: `translate(${view.x}%, ${view.y}%) scale(${view.zoom})` }
  const sliderStyle = { '--evidence-divider': `${divider?.value ?? 50}%`, aspectRatio: `${evidence.width} / ${evidence.height}` } as CSSProperties
  const setWipe = (x: number, bounds: DOMRect) => divider?.set(clamp(Math.round((x - bounds.x) / bounds.width * 100), 0, 100))

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const handle = (event.target as HTMLElement).closest<HTMLElement>('.evidence-wipe-handle')
    if (divider && (handle || view.zoom === 1)) {
      handle?.focus({ preventScroll: true })
      drag.current = { kind: 'wipe', bounds }
      if (!handle) setWipe(event.clientX, bounds)
    } else if (view.zoom > 1) {
      drag.current = { kind: 'pan', startX: event.clientX, startY: event.clientY, bounds, view }
    } else return
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function update(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || !event.isPrimary) return
    if (state.kind === 'wipe') {
      setWipe(event.clientX, state.bounds)
    } else {
      setView(move(state.view,
        state.view.x + (event.clientX - state.startX) / state.bounds.width * 100,
        state.view.y + (event.clientY - state.startY) / state.bounds.height * 100))
    }
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (!divider) return
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }
    const value = event.key === 'Home' ? 0 : event.key === 'End' ? 100 : divider.value + (keys[event.key] ?? 0)
    if (!(event.key in keys || event.key === 'Home' || event.key === 'End')) return
    event.preventDefault()
    divider.set(clamp(value, 0, 100))
  }

  return <div className="evidence-viewer" style={sliderStyle} data-zoomed={view.zoom > 1} data-wipe={Boolean(divider)}
    onPointerDown={start} onPointerMove={update} onLostPointerCapture={() => { drag.current = null }}>
    <div className="evidence-image-plane" style={viewStyle}>
      <SampleImage key={sample} sample={sample} words={w} />
      {overlay && <svg className="evidence-difference-overlay" viewBox={`0 0 ${evidence.width} ${evidence.height}`} aria-hidden="true">
        <path d={outline} />
      </svg>}
    </div>
    {divider && <>
      <div className="evidence-wipe-clip"><div className="evidence-image-plane" style={viewStyle}>
        <SampleImage sample="reference" words={w} />
      </div></div>
      <span className="evidence-wipe-line" aria-hidden="true" />
      <button type="button" className="evidence-wipe-handle" role="slider" aria-label={w.divider} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={divider.value} aria-valuetext={`${divider.value}%`} onKeyDown={keyboard}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 8-4 4 4 4m8-8 4 4-4 4" />
        </svg>
      </button>
    </>}
  </div>
}

export const blockCount = rows * columns
