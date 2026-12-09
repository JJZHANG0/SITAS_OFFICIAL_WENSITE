import { contactEmail, contactMailto } from '../lib/contact'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { BrandArtwork } from '../components/introduce-experience/OriginBrand'
import { PartnershipForm } from '../components/partnership/PartnershipForm'
import { PartnershipGlobe } from '../components/partnership/PartnershipGlobe'
import { useSite } from '../context/SiteContext'
import { interestOptions, partnership, type PartnershipCopy } from '../i18n/partnership'
import research from '../assets/partnership/research.webp'
import microscopy from '../assets/partnership/microscopy.webp'
import institutional from '../assets/partnership/institutional.webp'
import integration from '../assets/partnership/integration.webp'
import verification from '../assets/companion/04-difference-map.webp'
import pilotLab from '../assets/partnership/pilot-lab.jpg'
import institutionalLab from '../assets/partnership/institutional-lab.jpg'
import oemWorkbench from '../assets/partnership/oem-workbench.jpg'
import publicationReview from '../assets/partnership/publication-review.jpg'
import './partnership.css'

const audienceImages = [research, microscopy, institutional, integration, verification]
const wayImages = [pilotLab, institutionalLab, oemWorkbench, publicationReview]
const indexLabel = (index: number) => String(index + 1).padStart(2, '0')

function selectWithKeys(event: KeyboardEvent, selected: number, count: number, setSelected: (index: number) => void) {
  const key = event.key
  let next: number
  if (key === 'Home') next = 0
  else if (key === 'End') next = count - 1
  else if (key === 'ArrowRight' || key === 'ArrowDown') next = (selected + 1) % count
  else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (selected - 1 + count) % count
  else return

  event.preventDefault()
  setSelected(next)
  event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
}

// The expanding panels, media drift and tilt follow the React Bits Accordion Gallery.
function PartnerAudiences({ copy }: { copy: PartnershipCopy }) {
  const [selected, setSelected] = useState(0)
  const [, description] = copy.audiences[selected]

  return <section className="partner-section partner-audiences" id="partnership-opportunities" aria-labelledby="partner-audiences-title">
    <div className="partner-container">
      <div className="partner-section__head">
        <p className="partner-eyebrow">{copy.audiencesLabel}</p>
        <h2 id="partner-audiences-title" tabIndex={-1}>{copy.audiencesTitle}</h2>
      </div>
      <div className="partner-audiences__gallery" role="tablist" aria-label={copy.audiencesLabel}
        onKeyDown={(event) => selectWithKeys(event, selected, copy.audiences.length, setSelected)}>
        {copy.audiences.map(([name], index) => <button key={index} type="button" role="tab" id={`partner-audience-tab-${index}`}
          className="partner-audience" data-technical={index === 4} data-side={index < selected ? 'before' : 'after'}
          aria-label={name} aria-selected={index === selected} aria-controls="partner-audience-panel" tabIndex={index === selected ? 0 : -1}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setSelected(index) }}
          onClick={() => setSelected(index)}>
          <span className="partner-audience__media">
            <img src={audienceImages[index]} alt="" loading="lazy" decoding="async" />
          </span>
          <span className="partner-audience__label">{index === selected ? name : copy.audienceShortLabels[index]}</span>
        </button>)}
      </div>
      <div className="partner-audiences__caption" role="tabpanel" id="partner-audience-panel"
        aria-labelledby={`partner-audience-tab-${selected}`} tabIndex={0}>
        <div key={selected}>
          <p className="partner-eyebrow">{selected === 4 ? copy.technicalPreview : copy.illustrative}</p>
          <p>{description}</p>
        </div>
      </div>
    </div>
  </section>
}

function PartnerWays({ copy, onDiscuss }: { copy: PartnershipCopy; onDiscuss: (index: number) => void }) {
  const [selected, setSelected] = useState(0)
  const rail = useRef<HTMLDivElement>(null)
  const [, description, examples] = copy.ways[selected]
  const count = copy.ways.length
  const change = (offset: number) => setSelected((current) => (current + count + offset) % count)

  useEffect(() => {
    const track = rail.current
    const card = track?.children[selected] as HTMLElement | undefined
    if (!track || !card) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: card.offsetLeft, behavior: reduced ? 'instant' : 'smooth' })
  }, [selected])

  return <section className="partner-section partner-ways" aria-labelledby="partner-ways-title">
    <div className="partner-container">
      <div className="partner-section__head partner-ways__head">
        <div>
          <p className="partner-eyebrow">{copy.waysLabel}</p>
          <h2 id="partner-ways-title">{copy.waysTitle}</h2>
        </div>
        <div className="partner-ways__controls">
          <button type="button" onClick={() => change(-1)} aria-label={copy.previous}><span aria-hidden="true">←</span></button>
          <span aria-hidden="true">{indexLabel(selected)} / {indexLabel(count - 1)}</span>
          <button type="button" onClick={() => change(1)} aria-label={copy.next}><span aria-hidden="true">→</span></button>
        </div>
      </div>

      <div className="partner-ways__rail" role="tablist" aria-label={copy.waysLabel} ref={rail}
        onKeyDown={(event) => selectWithKeys(event, selected, count, setSelected)}>
        {copy.ways.map(([name, lead], index) => <button type="button" key={index} className="partner-way"
          role="tab" id={`partner-way-tab-${index}`} aria-controls="partner-way-panel"
          aria-label={name} aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
          onClick={() => setSelected(index)}>
          <img src={wayImages[index]} alt="" loading="lazy" decoding="async" draggable={false} />
          <span className="partner-way__text" aria-hidden="true">
            <span className="partner-way__title">{name}</span>
            <span className="partner-way__description"><span>{lead}</span></span>
          </span>
        </button>)}
      </div>

      <div className="partner-ways__details" id="partner-way-panel" role="tabpanel"
        aria-labelledby={`partner-way-tab-${selected}`}>
        <p className="sr-only">{description}</p>
        <ul key={selected}>{examples.map((example) => <li key={example}>{example}</li>)}</ul>
        <button type="button" className="partner-text-link" onClick={() => onDiscuss(selected)}>
          {copy.discuss} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  </section>
}

function PartnerProcess({ copy }: { copy: PartnershipCopy }) {
  const [selected, setSelected] = useState(0)
  const count = copy.steps.length
  const [title, description] = copy.steps[selected]

  return <section className="partner-section partner-process" aria-labelledby="partner-process-title">
    <div className="partner-container">
      <div className="partner-section__head">
        <p className="partner-eyebrow">{copy.processLabel}</p>
        <h2 id="partner-process-title">{copy.processTitle}</h2>
      </div>
      <div className="partner-process__layout">
        <div className="partner-process__steps" role="tablist" aria-label={copy.processLabel} aria-orientation="vertical"
          onKeyDown={(event) => selectWithKeys(event, selected, count, setSelected)}>
          {copy.steps.map(([name], index) => <button key={index} type="button" role="tab" id={`partner-step-${index}`}
            aria-controls="partner-process-panel" aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}>
            <span className="partner-index" aria-hidden="true">{indexLabel(index)}</span>
            <span>{name}</span>
            <span aria-hidden="true">{selected === index ? '—' : '↗'}</span>
          </button>)}
        </div>
        <div className="partner-process__panel" role="tabpanel" id="partner-process-panel"
          aria-labelledby={`partner-step-${selected}`} tabIndex={0}>
          <div className="partner-process__content" key={selected}>
            <p className="partner-eyebrow" aria-hidden="true">{indexLabel(selected)} / {indexLabel(count - 1)}</p>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
          <div className="partner-process__progress" aria-hidden="true">
            {copy.steps.map(([name], index) => <span key={name} data-reached={index <= selected} />)}
          </div>
        </div>
      </div>
    </div>
  </section>
}

function goToSection(id: string) {
  const section = document.getElementById(id)
  if (!section) return
  section.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  section.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

export function PartnershipPage() {
  const { lang } = useSite()
  const copy = partnership[lang]
  const [interest, setInterest] = useState<string>('other')

  return <div className="partner-page">
    <section className="partner-hero" aria-labelledby="partner-hero-title">
      <div className="partner-container partner-hero__layout">
        <div className="partner-hero__copy">
          <p className="partner-eyebrow">{copy.kicker}</p>
          <h1 id="partner-hero-title">{copy.title}</h1>
          <p className="partner-hero__lead">{copy.lead}</p>
          <div className="partner-hero__actions">
            <a className="partner-action partner-action--primary" href="#partnership-inquiry" onClick={(event) => {
              event.preventDefault()
              goToSection('partnership-inquiry')
            }}>{copy.partner} <span aria-hidden="true">↗</span></a>
            <a className="partner-text-link" href="#partnership-opportunities" onClick={(event) => {
              event.preventDefault()
              goToSection('partnership-opportunities')
            }}>{copy.explore} <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <PartnershipGlobe />
      </div>
    </section>

    <PartnerAudiences copy={copy} />
    <PartnerWays copy={copy} onDiscuss={(index) => {
      setInterest(interestOptions[index])
      goToSection('partnership-inquiry')
    }} />
    <PartnerProcess copy={copy} />

    <section className="partner-section partner-inquiry" id="partnership-inquiry" aria-labelledby="partner-inquiry-title">
      <div className="partner-container partner-inquiry__layout">
        <div className="partner-inquiry__intro">
          <p className="partner-eyebrow">{copy.inquiryLabel}</p>
          <h2 id="partner-inquiry-title" tabIndex={-1}>{copy.inquiryTitle}</h2>
          <p>{copy.inquiryLead}</p>
          <a className="partner-text-link" href={contactMailto}>{contactEmail} <span aria-hidden="true">↗</span></a>
          <div className="partner-inquiry__brand">
            <img src="/team/sitas-verisci-back.png" alt="SITAS VeriSci" width={997} height={1577} loading="lazy" />
          </div>
        </div>
        <PartnershipForm copy={copy} interest={interest} onInterestChange={setInterest} />
      </div>
    </section>

    <section className="partner-closing" aria-labelledby="partner-closing-title">
      <div className="partner-container">
        <h2 id="partner-closing-title">{copy.closingTitle}</h2>
        <p>{copy.closingLead}</p>
        <div className="partner-closing__brand">
          <div role="img" aria-label="SITAS"><BrandArtwork /></div>
          <p>{copy.tagline}</p>
        </div>
      </div>
    </section>
  </div>
}
