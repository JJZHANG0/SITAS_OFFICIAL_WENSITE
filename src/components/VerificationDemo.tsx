import { useState } from 'react'
import { useSite } from '../context/SiteContext'
import { labCopy } from '../i18n/lab'
import { decodeLsb, fileToRaster } from '../lib/lsbWatermark'
import { runVerification } from '../lib/verifyImage'
import { loadSampleImage, loadSampleManifest, verificationSamples } from '../lib/verificationSamples'
import { TamperOverlay } from './TamperOverlay'

type Sample = 'lsb' | 'manifest'
type DemoResult = { match: boolean; grid?: [number, number]; badBlocks?: number[] }
type Check = { state: 'idle' | 'running' | 'error' } | { state: 'complete'; result: DemoResult }

async function checkSample(sample: Sample, edited: boolean): Promise<DemoResult> {
  const [file, manifest] = await Promise.all([
    loadSampleImage(edited ? 'tampered' : sample),
    sample === 'manifest' ? loadSampleManifest() : null,
  ])
  const raster = sample === 'lsb' || edited ? await fileToRaster(file) : null
  const mark = raster ? await decodeLsb(raster) : null
  if (sample === 'lsb') {
    if (!mark?.found || !mark.signatureValid) throw new Error('Demo mark unavailable')
    return { match: mark.contentMatch, grid: mark.grid, badBlocks: mark.badBlocks }
  }

  const check = await runVerification(file, manifest)
  if (check.kind !== 'attested' && check.kind !== 'mismatch') throw new Error('Demo manifest unavailable')
  // The edited sample carries its own block fingerprints. The detached hash alone has no map.
  return { match: check.kind === 'attested', ...(mark?.found ? { grid: mark.grid, badBlocks: mark.badBlocks } : {}) }
}

export function VerificationDemo() {
  const { lang } = useSite()
  const t = labCopy[lang]
  const [sample, setSample] = useState<Sample>('lsb')
  const [edited, setEdited] = useState(false)
  const [check, setCheck] = useState<Check>({ state: 'idle' })
  const running = check.state === 'running'
  const result = check.state === 'complete' ? check.result : null
  const original = verificationSamples[sample]
  const message = result
    ? sample === 'lsb' ? (result.match ? t.markMatch : t.markMismatch) : (result.match ? t.manifestMatch : t.manifestMismatch)
    : check.state === 'error' ? t.sampleError : t.readyNote

  function updateSample(next: Sample, changed: boolean) {
    setSample(next)
    setEdited(changed)
    setCheck({ state: 'idle' })
  }

  async function run() {
    setCheck({ state: 'running' })
    try {
      setCheck({ state: 'complete', result: await checkSample(sample, edited) })
    } catch {
      setCheck({ state: 'error' })
    }
  }

  return (
    <section id="interactive-demo" className="try-lab__section" aria-labelledby="interactive-demo-title">
      <div className="try-lab__section-head">
        <div>
          <h2 id="interactive-demo-title" tabIndex={-1}>{t.demo}</h2>
          <p>{t.demoLead}</p>
        </div>
        <span className="try-demo__label">{t.demoLabel}</span>
      </div>
      <div className="try-demo">
        <div className="try-demo__toolbar">
          <div className="try-demo__field">
            <label htmlFor="demo-sample">{t.sample}</label>
            <select id="demo-sample" value={sample} disabled={running} onChange={event => updateSample(event.target.value === 'manifest' ? 'manifest' : 'lsb', false)}>
              <option value="lsb">{t.embedded}</option>
              <option value="manifest">{t.detached}</option>
            </select>
          </div>
          <div className="try-demo__actions">
            <button type="button" className="cta-btn" disabled={edited || running} onClick={() => updateSample(sample, true)}>{t.edit}</button>
            <button type="button" className="cta-btn cta-btn--primary" disabled={running} onClick={() => void run()}>{running ? t.checking : t.check}</button>
            <button type="button" className="cta-btn" disabled={running || (!edited && sample === 'lsb' && check.state === 'idle')} onClick={() => updateSample('lsb', false)}>{t.reset}</button>
          </div>
        </div>
        <div className="try-demo__comparison">
          <figure>
            <figcaption>{t.original}</figcaption>
            <div className="try-demo__image"><img src={original} width={1200} height={900} alt={t.original} loading="lazy" /></div>
          </figure>
          <figure>
            <figcaption>{edited ? t.edited : t.candidate}</figcaption>
            <div className="try-demo__image">
              <img src={edited ? verificationSamples.tampered : original} width={1200} height={900} alt={edited ? t.edited : t.candidate} loading="lazy" />
              {result?.grid && !!result.badBlocks?.length && <TamperOverlay grid={result.grid} bad={result.badBlocks} />}
            </div>
          </figure>
        </div>
        <div className="try-demo__result" role="status" data-result={result ? (result.match ? 'match' : 'mismatch') : check.state}>
          <div>
            <strong>{result ? (result.match ? t.matches : t.mismatch) : running ? t.checking : check.state === 'error' ? t.unavailable : t.ready}</strong>
            {!running && <p>{message}</p>}
          </div>
          {result?.grid && result.badBlocks && (
            <p className="try-demo__count">{t.blocks} <b>{result.badBlocks.length} / {result.grid[0] * result.grid[1]}</b></p>
          )}
        </div>
      </div>
    </section>
  )
}
