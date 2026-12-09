import { useId, useState } from 'react'
import { TamperOverlay } from '../TamperOverlay'
import { Reveal } from '../Reveal'
import { featuresMicroscopy } from '../../data/featuresMicroscopy'
import type { ScienceCopy } from '../../i18n/features'
import manifestSource from '../../../public/samples/features/algae-micrograph.sitas.json?raw'

const manifest = JSON.parse(manifestSource) as {
  file: string
  contentHash: string
  width: number
  height: number
  capturedAt: string | null
  algorithm: string
  signature: { alg: string }
  source: { author: string; url: string }
}

const sampleDirectory = '/samples/features/'
const manifestFile = 'algae-micrograph.sitas.json'
const referenceImage = sampleDirectory + manifest.file
const comparisonImage = sampleDirectory + featuresMicroscopy.comparison
const shortHash = `${manifest.contentHash.slice(0, 12)}…${manifest.contentHash.slice(-8)}`

function SampleImage({ label, eager = false }: { label: string; eager?: boolean }) {
  return <img src={referenceImage} width={manifest.width} height={manifest.height} alt={label}
    loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
}

function CaptureTime({ words: w }: { words: ScienceCopy }) {
  return manifest.capturedAt
    ? <time dateTime={manifest.capturedAt}>{manifest.capturedAt.replace('T', ' ').replace('Z', '')}</time>
    : w.captureTimeUnavailable
}

export function EvidenceHero({ words: w }: { words: ScienceCopy }) {
  return <figure className="science-hero-visual">
    <figcaption className="science-instrument-label"><span className="science-signal" aria-hidden="true" />{w.sample}</figcaption>
    <div className="science-hero-visual__image">
      <SampleImage label={w.sampleImage} eager />
      <span>{w.original}</span>
    </div>
    <svg className="science-hero-visual__trace" viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true">
      <path d="M532 170h56v112h-78M74 362H38v88h166" />
      <circle cx="532" cy="170" r="4" />
      <circle cx="74" cy="362" r="4" />
      <circle cx="204" cy="450" r="4" />
    </svg>
    <div className="science-hero-visual__hash">
      <span>{w.imageHash} · {manifest.algorithm}</span>
      <code dir="ltr">{shortHash}</code>
    </div>
    <div className="science-hero-visual__manifest">
      <div className="science-file-label"><span className="science-file-symbol" aria-hidden="true" />.sitas.json</div>
      <p>{w.manifest}</p>
      <dl>
        <div><dt>{w.signature}</dt><dd>{manifest.signature.alg}</dd></div>
        <div><dt>{w.captureTime}</dt><dd><CaptureTime words={w} /></dd></div>
      </dl>
    </div>
  </figure>
}

export function AttestCard({ words: w, label }: { words: ScienceCopy; label: string }) {
  return <Reveal as="article" className="science-card science-card--attest">
    <div className="science-card__heading">
      <p className="science-label">{label}</p>
      <h3>{w.attestTitle}</h3>
      <p>{w.attestBody}</p>
    </div>
    <div className="science-attest-pair">
      <figure className="science-image-file">
        <div className="science-image-file__media"><SampleImage label={w.sampleImage} /></div>
        <figcaption>
          <span>{w.original}</span>
          <code dir="ltr">{manifest.file}</code>
          <a className="science-image-file__source" href={manifest.source.url}>{w.photoCredit} {manifest.source.author}</a>
        </figcaption>
      </figure>
      <span className="science-pair-link" aria-hidden="true" />
      <div className="science-manifest-file">
        <div className="science-file-label"><span className="science-file-symbol" aria-hidden="true" />.sitas.json</div>
        <p>{w.sample}</p>
        <dl className="science-manifest-fields">
          <div><dt>{w.imageHash}</dt><dd><code dir="ltr">{shortHash}</code></dd></div>
          <div><dt>{w.signature}</dt><dd>{manifest.signature.alg}</dd></div>
          <div><dt>{w.captureTime}</dt><dd><CaptureTime words={w} /></dd></div>
        </dl>
        <small>{w.demoSignature}</small>
      </div>
    </div>
  </Reveal>
}

export function LocalizeCard({ words: w, label }: { words: ScienceCopy; label: string }) {
  const comparison = useId()
  const [show, setShow] = useState(false)
  const [rows, columns] = featuresMicroscopy.grid

  return <Reveal as="article" className="science-card science-card--localize" delay={45}>
    <div className="science-card__heading">
      <p className="science-label">{label}</p>
      <h3>{w.localizeTitle}</h3>
      <p>{w.localizeBody}</p>
    </div>
    <div className="science-card__demo">
      <div className="science-localize-pair" id={comparison} data-differences={show}>
        {[referenceImage, comparisonImage].map((source, index) => (
          <figure key={source}>
            <div className="science-localize-image">
              <img src={source} width={manifest.width} height={manifest.height} alt="" loading="lazy" decoding="async" />
              {show && index === 1 && <>
                <div aria-hidden="true" className="science-block-grid"
                  style={{ backgroundSize: `${100 / columns}% ${100 / rows}%` }} />
                <TamperOverlay grid={featuresMicroscopy.grid} bad={featuresMicroscopy.badBlocks} />
              </>}
            </div>
            <figcaption>{index === 0 ? w.referenceImage : w.comparisonImage}</figcaption>
          </figure>
        ))}
      </div>
      <div className="science-demo-controls">
        <button className="science-toggle" type="button" role="switch" aria-checked={show}
          aria-controls={comparison} onClick={() => setShow(current => !current)}>
          <span className="science-toggle__track" aria-hidden="true" /> {w.showDifferences}
        </button>
        <p role="status" className="science-block-status">
          {show ? `${w.regions} · ${featuresMicroscopy.badBlocks.length} / ${rows * columns}` : w.blockGrid}
        </p>
      </div>
      <p className="science-demo-note">{w.sample}</p>
    </div>
  </Reveal>
}

export function VerifyCard({ words: w, label }: { words: ScienceCopy; label: string }) {
  const [preset, setPreset] = useState<'original' | 'comparison'>('original')
  const hash = preset === 'original' ? manifest.contentHash : featuresMicroscopy.comparisonHash
  const match = hash === manifest.contentHash

  return <Reveal as="article" className="science-card science-card--verify" delay={100}>
    <div className="science-card__heading">
      <p className="science-label">{label}</p>
      <h3>{w.verifyTitle}</h3>
      <p>{w.verifyBody}</p>
    </div>
    <div className="science-card__demo science-hash-demo">
      <div className="science-preset" role="group" aria-label={w.compareLabel}>
        <button type="button" aria-pressed={preset === 'original'} onClick={() => setPreset('original')}>{w.matching}</button>
        <button type="button" aria-pressed={preset === 'comparison'} onClick={() => setPreset('comparison')}>{w.differing}</button>
      </div>
      <dl className="science-hash-demo__values">
        <div><dt>{w.referenceHash}</dt><dd><code dir="ltr">{manifest.contentHash}</code></dd></div>
        <div><dt>{w.recomputedHash}</dt><dd><code dir="ltr" key={hash}>{hash}</code></dd></div>
      </dl>
      <p className="science-hash-verdict" role="status" data-match={match}>
        <span className="science-status-marker" aria-hidden="true" />
        {match ? w.matched : w.mismatch}
      </p>
      <p className="science-demo-note">{w.sample}</p>
    </div>
    <p className="science-verify-limit">{w.verifyLimit}</p>
  </Reveal>
}

export function OriginalPair({ words: w }: { words: ScienceCopy }) {
  return <div className="science-original-pair">
    <figure className="science-original-plate science-original-plate--image">
      <div className="science-original-plate__media"><SampleImage label={w.sampleImage} /></div>
      <figcaption><span>{w.original}</span><code>{w.imageFormat}</code></figcaption>
    </figure>
    <span className="science-pair-link" aria-hidden="true" />
    <figure className="science-original-plate science-original-plate--record">
      <div className="science-record-sheet" aria-hidden="true">
        <span className="science-file-label"><i className="science-file-symbol" /> .sitas.json</span>
        <code className="science-record-sheet__data" dir="ltr">
          <span>{'{'} </span>
          <span>&nbsp;&nbsp;"algorithm": "{manifest.algorithm}",</span>
          <span>&nbsp;&nbsp;"contentHash": "{shortHash}",</span>
          <span>&nbsp;&nbsp;"capturedAt": {JSON.stringify(manifest.capturedAt)}</span>
          <span>{'}'}</span>
        </code>
      </div>
      <figcaption>
        <span>{w.manifest}</span>
        <a href={sampleDirectory + manifestFile} download>{w.manifestFormat} <span aria-hidden="true">↓</span></a>
      </figcaption>
    </figure>
  </div>
}
