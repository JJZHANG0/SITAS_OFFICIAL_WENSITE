import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../components/Arrow'
import { Reveal } from '../components/Reveal'
import { AttestCard, EvidenceHero, LocalizeCard, OriginalPair, VerifyCard } from '../components/features/EvidenceVisuals'
import { useSite } from '../context/SiteContext'
import { scienceCopy, type ScienceCopy } from '../i18n/features'
import hardware from '../assets/products/basic-capture.jpg'
import companion from '../assets/companion/03-live-view.webp'
import workspace from '../assets/features/workspace.webp'
import research from '../assets/partnership/institutional-lab.jpg'
import publishing from '../assets/partnership/publication-review.jpg'
import optics from '../assets/partnership/integration.webp'
import './features-science.css'

const architectureImages = [hardware, companion, workspace]
const applicationImages = [research, publishing, optics]

function SystemArchitecture({ words: w }: { words: ScienceCopy }) {
  return <section className="science-band science-architecture" aria-labelledby="science-architecture">
    <Reveal className="science-section-head">
      <p className="science-label">{w.architecture}</p>
      <h2 id="science-architecture">{w.architectureTitle}</h2>
      <p>{w.architectureLead}</p>
    </Reveal>
    <ol className="science-flow">
      {w.modules.map((module, i) => (
        <li key={i}>
          <p className="science-flow__step"><span aria-hidden="true" />{module.step}</p>
          <div className="science-flow__picture">
            <img src={architectureImages[i]} alt={module.alt} loading="lazy" decoding="async" />
          </div>
          <h3>{module.name}</h3>
          <p>{module.detail}</p>
        </li>
      ))}
    </ol>
    <div className="science-roadmap">
      <p className="science-label">{w.roadmap}</p>
      <div><h3>{w.roadmapTitle}</h3><p>{w.roadmapBody}</p></div>
    </div>
  </section>
}

function ApplicationCard({ name, image, value, detail }: {
  name: string; image: string; value: string; detail: string
}) {
  const id = useId()
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const expanded = hovered || pinned

  return <article className="science-application" data-expanded={expanded}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={() => setHovered(false)}>
    <div className="science-application__photo">
      <img src={image} alt="" loading="lazy" decoding="async" />
      <p id={id} aria-hidden={!expanded}>{detail}</p>
    </div>
    <div className="science-application__copy">
      <h3><button type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => {
          if (pinned) setHovered(false)
          setPinned(!pinned)
        }}>{name}<span aria-hidden="true">{expanded ? '−' : '+'}</span></button></h3>
      <p>{value}</p>
    </div>
  </article>
}

export function ProductPage() {
  const { lang, t } = useSite()
  const w = scienceCopy[lang]

  return (
    <article className="science-page" id="product">
      <section className="science-band science-hero" aria-labelledby="science-heading">
        <div className="science-hero__copy">
          <p className="science-label">{w.heroLabel}</p>
          <h1 id="science-heading">{w.title}</h1>
          <p className="science-hero__summary">{w.summary}</p>
          <p className="science-hero__lead">{w.lead}</p>
          <a className="science-button science-button--primary" href="#core-technologies">
            {w.explore}<span aria-hidden="true">↓</span>
          </a>
        </div>
        <EvidenceHero words={w} />
      </section>

      <section className="science-band science-core" aria-labelledby="core-technologies">
        <Reveal className="science-section-head">
          <p className="science-label">{w.coreLabel}</p>
          <h2 id="core-technologies" tabIndex={-1}>{w.coreTitle}</h2>
        </Reveal>
        <div className="science-bento">
          <AttestCard words={w} label={t.features[0][0]} />
          <LocalizeCard words={w} label={t.features[1][0]} />
          <VerifyCard words={w} label={t.features[2][0]} />
        </div>
      </section>

      <SystemArchitecture words={w} />

      <section className="science-band science-original" aria-labelledby="science-original">
        <Reveal className="science-section-head">
          <p className="science-label">{w.originalLabel}</p>
          <h2 id="science-original">{w.originalTitle}</h2>
          <p>{w.originalBody}</p>
        </Reveal>
        <OriginalPair words={w} />
      </section>

      <section className="science-band science-applications" aria-labelledby="science-applications">
        <Reveal className="science-section-head">
          <p className="science-label">{w.applicationLabel}</p>
          <h2 id="science-applications">{w.applicationTitle}</h2>
        </Reveal>
        <div className="science-application-list">
          {w.scenarios.map(([value, detail], i) => (
            <ApplicationCard key={i} name={t.partners[i][0]} image={applicationImages[i]}
              value={value} detail={detail} />
          ))}
        </div>
        <Link className="science-button" to="/cases">{w.seeCase}<Arrow /></Link>
      </section>

      <section className="science-band science-experience" aria-labelledby="science-experience">
        <svg className="science-experience__lines" viewBox="0 0 1100 440" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-50 330H125l118-94h212l124 77h207l126-108h240M-50 374H191l106-76h128l139 91h301l89-64h198M-50 266H93l92-78h202l92 42h275l86-66h312" />
          <circle cx="243" cy="236" r="4" /><circle cx="786" cy="313" r="4" /><circle cx="840" cy="164" r="4" />
        </svg>
        <div>
          <p className="science-label">{w.experienceLabel}</p>
          <h2 id="science-experience">{w.experienceTitle}</h2>
          <p>{w.experienceLead}</p>
          <Link className="science-button science-button--primary" to="/try-sitas">{t.navTry}<Arrow /></Link>
        </div>
      </section>
    </article>
  )
}
