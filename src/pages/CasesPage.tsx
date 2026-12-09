import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../components/Arrow'
import { EvidenceViewer, ViewTools, blockCount, evidenceFolder, initialView } from '../components/evidence-lab/EvidenceViewer'
import { useSite } from '../context/SiteContext'
import evidence from '../data/bloodCellEvidence.json'
import { evidenceLabCopy, type EvidenceLabWords } from '../i18n/evidenceLab'
import './evidence-lab.css'

const { badBlocks, block, assets, manifest, referenceHash, modifiedHash, edit, source } = evidence
const names = ['compare', 'localize', 'review'] as const
const versions = ['reference', 'modified'] as const
const hashes = { reference: referenceHash, modified: modifiedHash }
const matches = (version: keyof typeof hashes) => hashes[version] === evidence.manifestHash
const files = [assets.reference, assets.modified, manifest, assets.blockData]

function HashStatus({ version, words: w }: { version: keyof typeof hashes; words: EvidenceLabWords }) {
  return <span className="evidence-status" data-match={matches(version)}>{matches(version) ? w.match : w.mismatch}</span>
}

function FileLinks({ words: w }: { words: EvidenceLabWords }) {
  return <ul className="evidence-file-links">
    {files.map((file, i) => <li key={file}><a href={`${evidenceFolder}${file}`} download>{w.downloads[i]} <span aria-hidden="true">↓</span></a></li>)}
  </ul>
}

function CaseLab({ words: w, locale, openMethod }: { words: EvidenceLabWords; locale: string; openMethod: () => void }) {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'pair' | 'slider'>('pair')
  const [view, setView] = useState(initialView)
  const [divide, setDivide] = useState(50)
  const [overlay, setOverlay] = useState(false)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const number = new Intl.NumberFormat(locale)
  const ratio = new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const stats = [`${block} × ${block} px`, number.format(blockCount), number.format(badBlocks.length), ratio.format(badBlocks.length / blockCount)]

  function select(next: number, focus = false) {
    setStep(next)
    if (focus) tabs.current[next]?.focus()
  }

  function tabKeys(event: KeyboardEvent, index: number) {
    const key = event.key
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    select(key === 'Home' ? 0 : key === 'End' ? names.length - 1 : (index + (key === 'ArrowRight' ? 1 : -1) + names.length) % names.length, true)
  }

  return <section className="evidence-lab evidence-wrap" aria-labelledby="evidence-lab-title">
    <div className="evidence-instrument">
      <header className="evidence-lab-header">
        <div><p className="evidence-index">{w.lab}</p><h2 id="evidence-lab-title">{w.caseTitle}</h2></div>
        <div className="evidence-lab-meta"><span>{w.demo}</span><a href="#evidence-method" onClick={openMethod}>{w.sourceMethod} <span aria-hidden="true">↓</span></a></div>
      </header>
      <div role="tablist" className="evidence-tabs" aria-label={w.lab}>
        {names.map((name, i) => <button key={name} type="button" role="tab" id={`evidence-tab-${name}`} aria-controls={`evidence-panel-${name}`}
          aria-selected={i === step} tabIndex={i === step ? 0 : -1} ref={element => { tabs.current[i] = element }}
          onClick={() => select(i)} onKeyDown={event => tabKeys(event, i)}><span aria-hidden="true">0{i + 1}</span>{w.steps[i]}</button>)}
      </div>

      {names.map((name, i) => <div key={name} className="evidence-step" role="tabpanel" id={`evidence-panel-${name}`} aria-labelledby={`evidence-tab-${name}`} hidden={step !== i}>
        {step === i && (i === 0 ? <>
          <div className="evidence-toolbar">
            <div className="evidence-segment">
              <button type="button" aria-pressed={mode === 'pair'} onClick={() => setMode('pair')}>{w.sideBySide}</button>
              <button type="button" aria-pressed={mode === 'slider'} onClick={() => setMode('slider')}>{w.slider}</button>
            </div>
            <ViewTools view={view} setView={setView} words={w} />
          </div>
          <div className={`evidence-compare evidence-compare--${mode}`}>
            {mode === 'pair' ? versions.map(version => <figure key={version} className="evidence-frame">
              <figcaption className="evidence-caption"><strong>{w[version]}</strong><HashStatus version={version} words={w} /></figcaption>
              <EvidenceViewer sample={version} view={view} setView={setView} words={w} />
            </figure>) : <figure className="evidence-frame evidence-slide-frame">
              <figcaption className="evidence-wipe-labels">
                {versions.map(version => <span key={version} className="evidence-caption"><strong>{w[version]}</strong><HashStatus version={version} words={w} /></span>)}
              </figcaption>
              <EvidenceViewer sample="modified" view={view} setView={setView} words={w} divider={{ value: divide, set: setDivide }} />
            </figure>}
          </div>
          <div className="evidence-step-foot"><p>{w.modifiedNote}</p><button type="button" className="evidence-next" onClick={() => select(1, true)}>{w.explore}<Arrow /></button></div>
        </> : i === 1 ? <>
          <div className="evidence-toolbar">
            <button type="button" className="evidence-toggle" aria-pressed={overlay} onClick={() => setOverlay(!overlay)}><span aria-hidden="true" />{w.overlay}</button>
            <ViewTools view={view} setView={setView} words={w} />
          </div>
          <div className="evidence-localize">
            <figure className="evidence-frame">
              <figcaption className="evidence-caption"><strong>{w.modified}</strong>{overlay && <span className="evidence-legend">{w.marked}</span>}</figcaption>
              <EvidenceViewer sample="modified" view={view} setView={setView} words={w} overlay={overlay} />
            </figure>
            <aside className="evidence-measurements">
              <h3>{w.result}</h3><dl>{stats.map((value, index) => <div key={w.metrics[index]}><dt>{w.metrics[index]}</dt><dd>{value}</dd></div>)}</dl>
            </aside>
          </div>
          <div className="evidence-step-foot"><p>{w.localizeLead}</p><button type="button" className="evidence-next" onClick={() => select(2, true)}>{w.toReview}<Arrow /></button></div>
        </> : <div className="evidence-review">
          <div className="evidence-review-head"><h3>{w.manifest}</h3><p>{w.reviewLead}</p></div>
          <dl className="evidence-hashes">
            {versions.map(version => <div key={version}>
              <dt>{w[version]} <HashStatus version={version} words={w} /></dt>
              <dd><span>{w.hashLabel}</span><code>{hashes[version]}</code></dd>
            </div>)}
          </dl>
          <div className="evidence-record"><p>{w.unsigned}</p><FileLinks words={w} /></div>
        </div>)}
      </div>)}
    </div>
    <p className="evidence-credit"><a href={source.url}>{source.author} · {source.archive} #{source.id}</a><span>{w.license}</span></p>
  </section>
}

export function CasesPage() {
  const { lang } = useSite()
  const w = evidenceLabCopy[lang]
  const method = useRef<HTMLDetailsElement>(null)
  return <article className="evidence-page" id="cases">
    <section className="evidence-intro evidence-wrap" aria-labelledby="evidence-title">
      <div className="evidence-intro-main"><p className="evidence-index">{w.features}</p><h1 id="evidence-title">{w.title}</h1><p className="evidence-intro-lead">{w.subtitle}</p></div>
      <div className="evidence-intro-case"><div className="evidence-index">{w.caseLabel} <span>{w.demo}</span></div><h2>{w.caseTitle}</h2><p>{w.caseIntro}</p></div>
    </section>
    <CaseLab words={w} locale={lang === 'zh' ? 'zh-CN' : 'en-US'} openMethod={() => { if (method.current) method.current.open = true }} />
    <section className="evidence-understanding evidence-wrap" aria-labelledby="evidence-understanding">
      <h2 id="evidence-understanding">{w.understanding}</h2>
      <dl className="evidence-reading">{w.evidenceNotes.map(([title, detail]) => <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>
      <details ref={method} id="evidence-method" className="evidence-method">
        <summary>{w.sourceMethod}</summary>
        <div className="evidence-method-body">
          <div><h3>{w.sourceTitle}</h3><a href={source.url}>{source.author} · CDC PHIL #{source.id}</a><p>{w.license} · {evidence.width} × {evidence.height} px</p></div>
          <div><h3>{w.methodTitle}</h3><p>{w.methodLead}</p><p>{w.methodPixels} <code>{edit.x}, {edit.y}, {edit.width} × {edit.height}</code></p></div>
          <div><h3>{w.dataTitle}</h3><p>{w.previews}</p><FileLinks words={w} /></div>
        </div>
      </details>
    </section>
    <section className="evidence-experience" aria-labelledby="evidence-experience-title">
      <div className="evidence-wrap evidence-experience-inner">
        <div><p className="evidence-index">{w.experience}</p><h2 id="evidence-experience-title">{w.ctaTitle}</h2><p>{w.ctaBody}</p></div>
        <Link className="evidence-next" to="/try-sitas#verification-workspace">{w.cta}<Arrow /></Link>
      </div>
    </section>
  </article>
}
