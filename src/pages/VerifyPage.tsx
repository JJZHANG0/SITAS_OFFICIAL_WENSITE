import { useCallback, useEffect, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { TamperOverlay } from '../components/TamperOverlay'
import { useSite } from '../context/SiteContext'
import { labCopy } from '../i18n/lab'
import { runVerification, type ParsedManifest } from '../lib/verifyImage'
import { decodeLsb, fileToRaster, isLossy, type LsbResult } from '../lib/lsbWatermark'
import { loadSampleImage, loadSampleManifest } from '../lib/verificationSamples'

type Kind = 'attested' | 'tampered' | 'not-attested' | 'unreadable'
type Method = 'lsb' | 'manifest' | 'none'
type Outcome = {
  kind: Kind
  method: Method
  fileName: string
  fileSize: number
  imageHash: string
  manifest: ParsedManifest | null
  lsb: Extract<LsbResult, { found: true }> | null
  width: number | null
  height: number | null
}

function fmtSize(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`
}

async function toBase64(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load report font')
  const buf = await response.arrayBuffer()
  let bin = ''
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M12 16V4M7 9l5-5 5 5" />
      <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
    </svg>
  )
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 15h6M9 18h4" />
    </svg>
  )
}

function DropCard({
  id, label, title, hint, accept, icon, dropLabel, sub, file, thumb, onFile, onClear, clearLabel, replaceLabel, disabled,
}: {
  id: string
  label: string
  title: string
  hint: string
  accept: string
  icon: React.ReactNode
  dropLabel: string
  sub: string
  file: { name: string; size: number } | null
  thumb?: string | null
  onFile: (f: File) => void
  onClear: () => void
  clearLabel: string
  replaceLabel: string
  disabled: boolean
}) {
  const [drag, setDrag] = useState(false)
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    if (disabled) return
    const f = e.dataTransfer.files?.[0]
    if (f) onFile(f)
  }
  return (
    <div className={`vcard${file ? ' has-file' : ''}`}>
      <div className="vcard__head">
        <span className="vcard__label">{label}</span>
      </div>
      <h3 className="vcard__title">{title}</h3>
      <p className="vcard__hint">{hint}</p>
      <input
        id={id}
        className="vcard__input"
        type="file"
        accept={accept}
        aria-label={title}
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />
      {file ? (
        <div className="vcard__file">
          {thumb ? <img className="vcard__thumb" src={thumb} alt="" /> : <span className="vcard__fileicon">{icon}</span>}
          <span className="vcard__meta">
            <span className="vcard__name">{file.name}</span>
            <span className="vcard__size">{fmtSize(file.size)}</span>
          </span>
          <span className="vcard__fileactions">
            <label htmlFor={id} className="vcard__link">{replaceLabel}</label>
            <button type="button" className="vcard__link" onClick={onClear} disabled={disabled}>{clearLabel}</button>
          </span>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`vcard__drop${drag ? ' is-drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            if (!disabled) setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
        >
          <span className="vcard__icon">{icon}</span>
          <span className="vcard__droplabel">{dropLabel}</span>
          <span className="vcard__sub">{sub}</span>
        </label>
      )}
    </div>
  )
}

export function VerificationWorkspace() {
  const { t, lang } = useSite()
  const lab = labCopy[lang]
  const [image, setImage] = useState<File | null>(null)
  const [thumb, setThumb] = useState<string | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [manifest, setManifest] = useState<{ name: string; size: number; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [sampleBusy, setSampleBusy] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [error, setError] = useState<keyof Pick<typeof lab, 'sampleLoadError' | 'checkError' | 'reportError'> | null>(null)

  useEffect(() => () => { if (thumb) URL.revokeObjectURL(thumb) }, [thumb])

  const setImageFile = useCallback((file: File) => {
    setImage(file)
    setError(null)
    setOutcome(null)
    setDims(null)
    const url = file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    setThumb(url)
    if (url) {
      const im = new Image()
      im.onload = () => setDims({ w: im.naturalWidth, h: im.naturalHeight })
      im.src = url
    }
  }, [])

  const setManifestFile = useCallback(async (file: File) => {
    setError(null)
    try {
      setManifest({ name: file.name, size: file.size, text: await file.text() })
      setOutcome(null)
    } catch {
      setError('checkError')
    }
  }, [])

  const loadSample = async (which: 'lsb' | 'tampered' | 'manifest') => {
    setSampleBusy(true)
    setError(null)
    try {
      const [file, text] = await Promise.all([loadSampleImage(which), which === 'manifest' ? loadSampleManifest() : null])
      setImageFile(file)
      setManifest(text === null ? null : { name: 'sitas-sample-micrograph.sitas.json', size: text.length, text })
    } catch {
      setError('sampleLoadError')
    } finally {
      setSampleBusy(false)
    }
  }

  const onRun = async () => {
    if (!image) return
    setBusy(true)
    setError(null)
    try {
      const base = await runVerification(image, manifest?.text ?? null)
      if (base.kind === 'need-image') return
      const common = { fileName: base.fileName, fileSize: base.fileSize, imageHash: base.imageHash }
      const lossy = isLossy(image)
      const raster = lossy ? null : await fileToRaster(image)
      // 1) embedded mark
      if (raster) {
        const lsb = await decodeLsb(raster)
        if (lsb.found) {
          setOutcome({
            ...common,
            kind: lsb.signatureValid && lsb.contentMatch ? 'attested' : 'tampered',
            method: 'lsb',
            manifest: null,
            lsb,
            width: raster.width,
            height: raster.height,
          })
          return
        }
      }
      const w = raster?.width ?? dims?.w ?? null
      const h = raster?.height ?? dims?.h ?? null
      // 2) detached manifest
      if (base.kind === 'attested' || base.kind === 'mismatch') {
        setOutcome({ ...common, kind: base.kind === 'attested' ? 'attested' : 'tampered', method: 'manifest', manifest: base.manifest, lsb: null, width: w, height: h })
        return
      }
      // 3) nothing
      setOutcome({ ...common, kind: lossy || !raster ? 'unreadable' : 'not-attested', method: 'none', manifest: null, lsb: null, width: w, height: h })
    } catch {
      setError('checkError')
    } finally {
      setBusy(false)
    }
  }

  const downloadPdf = async () => {
    if (!outcome) return
    setPdfBusy(true)
    setError(null)
    try {
      const [{ buildCertificatePdf, certificateNumber }, serifRegular, serifSemiBold] = await Promise.all([
        import('../lib/certificate'),
        toBase64('/fonts/EBGaramond-Regular.ttf'),
        toBase64('/fonts/EBGaramond-SemiBold.ttf'),
      ])
      const m = outcome.manifest
      const L = outcome.lsb
      const report = outcome.kind !== 'attested'
      const now = new Date()
      const ts = L?.meta.capturedAt ?? m?.timestamp ?? null
      const doc = buildCertificatePdf(
        {
          fileName: outcome.fileName,
          sha256: outcome.imageHash,
          width: outcome.width,
          height: outcome.height,
          manifestId: L ? `Embedded · copy ${L.copyIndex + 1}/3` : (m?.manifestId ?? null),
          signer: L ? (L.meta.signer ?? L.meta.deviceId ?? null) : (m?.signer ?? null),
          capturedAt: ts ? ts.replace('T', ' ').replace(/Z$/, ' UTC') : null,
          verifiedAt: now,
          variant: report ? 'report' : 'certificate',
          verdict: outcome.kind === 'unreadable' ? 'not-attested' : outcome.kind,
          method: outcome.method,
          signatureNote: L ? (L.signatureValid ? 'Valid (ECDSA P-256 over embedded payload; key self-asserted)' : 'INVALID') : null,
          grid: L?.grid ?? null,
          badBlocks: L?.badBlocks ?? null,
        },
        { serifRegular, serifSemiBold },
      )
      doc.save(`${certificateNumber(outcome.imageHash, now, report)}.pdf`)
    } catch {
      setError('reportError')
    } finally {
      setPdfBusy(false)
    }
  }

  const verdict = outcome ? ({ attested: 'ok', tampered: 'bad', 'not-attested': 'none', unreadable: 'none' } as const)[outcome.kind] : null
  const L = outcome?.lsb ?? null
  const title = outcome
    ? outcome.kind === 'attested'
      ? L ? t.verifyStatusAttested : lab.hashOnly
      : outcome.kind === 'tampered'
        ? L ? (L.signatureValid ? t.verifyStatusTampered : t.verifySigInvalid) : t.verifyStatusMismatch
        : outcome.kind === 'unreadable'
          ? t.verifyStatusUnreadable
          : t.verifyNoMark
    : ''
  const msg = outcome
    ? outcome.kind === 'attested'
      ? L ? t.verifyMsgLsbAttested : lab.hashOnlyNote
      : outcome.kind === 'tampered'
        ? L ? (L.signatureValid ? t.verifyMsgLsbTampered : lab.invalidMark) : t.verifyMsgTampered
        : outcome.kind === 'unreadable'
          ? t.verifyMsgUnreadable
          : lab.unsignedNote
    : ''

  return (
    <section id="verification-workspace" className="try-lab__section" aria-labelledby="verification-workspace-title">
      <div className="try-lab__section-head">
        <div>
          <h2 id="verification-workspace-title" tabIndex={-1}>{lab.workspace}</h2>
          <p>{lab.workspaceLead}</p>
        </div>
      </div>

      <div className="vflow">
        <div className="vgrid">
          <DropCard
            id="verify-image"
            label={t.verifyCardImage}
            title={t.verifyImageTitle}
            hint={t.verifyImageHint}
            accept="image/*,.tif,.tiff"
            icon={<UploadIcon />}
            dropLabel={t.verifyImageDrop}
            sub={t.verifyImageSub}
            file={image ? { name: image.name, size: image.size } : null}
            thumb={thumb}
            onFile={setImageFile}
            onClear={() => { setImage(null); setThumb(null); setDims(null); setOutcome(null) }}
            clearLabel={t.verifyClear}
            replaceLabel={t.verifyReplace}
            disabled={busy || sampleBusy}
          />
          <DropCard
            id="verify-manifest"
            label={t.verifyCardManifest}
            title={t.verifyManifestTitle}
            hint={t.verifyManifestHint}
            accept=".json,.sitas,application/json,text/plain"
            icon={<DocIcon />}
            dropLabel={t.verifyManifestDrop}
            sub={t.verifyManifestSub}
            file={manifest ? { name: manifest.name, size: manifest.size } : null}
            onFile={(f) => void setManifestFile(f)}
            onClear={() => { setManifest(null); setOutcome(null) }}
            clearLabel={t.verifyClear}
            replaceLabel={t.verifyReplace}
            disabled={busy || sampleBusy}
          />
        </div>

        <div className="vbar">
          <p className="vbar__explainer">{t.verifyExplainer}</p>
          <div className="vbar__actions">
            <span className="vbar__samples">
              <span className="vbar__samplelabel">{sampleBusy ? t.verifyLoadingSample : t.verifyTrySample}</span>
              <button type="button" className="vbar__sample" onClick={() => void loadSample('lsb')} disabled={sampleBusy || busy}>{t.verifySampleLsb}</button>
              <button type="button" className="vbar__sample" onClick={() => void loadSample('tampered')} disabled={sampleBusy || busy}>{t.verifySampleTampered}</button>
              <button type="button" className="vbar__sample" onClick={() => void loadSample('manifest')} disabled={sampleBusy || busy}>{t.verifySampleManifest}</button>
            </span>
            <button
              type="button"
              className="cta-btn cta-btn--primary cta-btn--wide"
              onClick={() => void onRun()}
              disabled={!image || busy || sampleBusy}
            >
              {busy ? t.verifyRunning : t.verifyRun}
            </button>
          </div>
        </div>
      </div>
      {error && <p className="try-lab__error" role="alert">{lab[error]}</p>}

      {outcome ? (
        <div className={`vresult vresult--${verdict}`} data-outcome={outcome.kind} aria-live="polite">
          <div className="vresult__head">
            <span className="vresult__label">{t.verifyResultTitle}</span>
            <span className="vresult__demo">{outcome.method === 'lsb' ? t.verifyMethodLsb : outcome.method === 'manifest' ? t.verifyMethodManifest : t.verifyHashLabel}</span>
          </div>
          <div className="vresult__verdict">
            <span className="vresult__dot" aria-hidden="true" />
            <h3>{title}</h3>
          </div>
          <p className="vresult__msg">{msg}</p>

          {L && thumb ? (
            <figure className="vmap">
              <div className="vmap__frame">
                <img src={thumb} alt="" />
                {L.badBlocks.length ? <TamperOverlay grid={L.grid} bad={L.badBlocks} /> : null}
              </div>
              <figcaption>{t.verifyTamperMapLabel} · {L.badBlocks.length} / {L.grid[0] * L.grid[1]}</figcaption>
            </figure>
          ) : null}

          <dl className="vresult__table">
            <div><dt>{t.verifyMethodLabel}</dt><dd>{outcome.method === 'lsb' ? t.verifyMethodLsb : outcome.method === 'manifest' ? t.verifyMethodManifest : t.verifyMethodNone}</dd></div>
            <div><dt>{t.verifyFileLabel}</dt><dd>{outcome.fileName} · {fmtSize(outcome.fileSize)}</dd></div>
            {outcome.width && outcome.height ? <div><dt>{t.verifyDimensionsLabel}</dt><dd>{outcome.width} × {outcome.height} px</dd></div> : null}
            <div><dt>{t.verifyHashLabel}</dt><dd className="mono">{outcome.imageHash}</dd></div>
            {L ? (
              <>
                <div><dt>{t.verifySigLabel}</dt><dd className={L.signatureValid ? 'is-ok' : 'is-bad'}>{L.signatureValid ? t.verifySigValid : t.verifySigInvalid}</dd></div>
                <div><dt>{t.verifyMatchLabel}</dt><dd className={L.contentMatch ? 'is-ok' : 'is-bad'}>{L.contentMatch ? t.verifyMatchYes : t.verifyMatchNo}</dd></div>
                {L.badBlocks.length ? <div><dt>{t.verifyBadBlocksLabel}</dt><dd>{L.badBlocks.length} / {L.grid[0] * L.grid[1]}</dd></div> : null}
                {L.meta.signer || L.meta.deviceId ? <div><dt>{t.verifySignerLabel}</dt><dd>{L.meta.signer ?? L.meta.deviceId}</dd></div> : null}
                {L.meta.capturedAt ? <div><dt>{t.verifyTimeLabel}</dt><dd>{L.meta.capturedAt}</dd></div> : null}
              </>
            ) : outcome.manifest ? (
              <>
                <div>
                  <dt>{t.verifyMatchLabel}</dt>
                  <dd className={outcome.kind === 'attested' ? 'is-ok' : 'is-bad'}>{outcome.kind === 'attested' ? t.verifyMatchYes : t.verifyMatchNo}</dd>
                </div>
                {outcome.manifest.contentHash ? <div><dt>{t.verifyManifestHashLabel}</dt><dd className="mono">{outcome.manifest.contentHash}</dd></div> : null}
                {outcome.manifest.manifestId ? <div><dt>{t.verifyManifestIdLabel}</dt><dd>{outcome.manifest.manifestId}</dd></div> : null}
                {outcome.manifest.signer ? <div><dt>{lab.reportedSigner}</dt><dd>{outcome.manifest.signer} · {lab.unverifiedField}</dd></div> : null}
                {outcome.manifest.timestamp ? <div><dt>{lab.reportedTime}</dt><dd>{outcome.manifest.timestamp} · {lab.unverifiedField}</dd></div> : null}
              </>
            ) : (
              <div><dt>{t.verifyMatchLabel}</dt><dd>{t.verifyNoManifestNote}</dd></div>
            )}
          </dl>

          <div className="vresult__actions">
            <button type="button" className="cta-btn cta-btn--primary cta-btn--wide" onClick={() => void downloadPdf()} disabled={pdfBusy}>
              {pdfBusy ? t.verifyGeneratingPdf : outcome.kind === 'attested' ? t.verifyDownloadPdf : t.verifyDownloadReport}
            </button>
            {outcome.kind !== 'attested' ? <Link className="cta-btn cta-btn--wide" to="/introduce">{t.verifyCtaLearn}</Link> : null}
          </div>
          {L ? <p className="verify-note">{lab.embeddedNote}</p> : null}
        </div>
      ) : null}
    </section>
  )
}
