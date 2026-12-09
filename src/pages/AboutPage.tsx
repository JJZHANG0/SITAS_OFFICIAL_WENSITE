import { useId, useState } from 'react'
import { Reveal } from '../components/Reveal'
import { TeamSection } from '../components/TeamSection'
import { useSite } from '../context/SiteContext'
import { aboutCopy } from '../i18n/about'
import microscopePhoto from '../assets/about/microscope.jpg'
import missionPhoto from '../assets/about/mission.jpg'
import visionPhoto from '../assets/about/vision.jpg'
import './about.css'

function AboutIdea({ title, body, image }: { title: string; body: string; image: string }) {
  const contentId = useId()
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hovered || pinned

  return <article className="about-idea" data-open={open}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={() => setHovered(false)}>
    <img src={image} alt="" loading="lazy" decoding="async" />
    <div className="about-idea__copy">
      <h3>
        <button type="button" aria-controls={contentId} aria-expanded={open} onClick={() => {
          if (pinned) setHovered(false)
          setPinned(!pinned)
        }}>
          {title}
          <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      </h3>
      <div className="about-idea__description" id={contentId} aria-hidden={!open}>
        <div><p>{body}</p></div>
      </div>
    </div>
  </article>
}

export function AboutPage() {
  const { lang } = useSite()
  const copy = aboutCopy[lang]

  return <div className="about-page">
    <section className="about-chapter about-values" id="about-company" aria-labelledby="about-values-title">
      <div className="about-container">
        <div className="about-values__hero">
          <div className="about-values__copy">
            <p className="about-chapter__label">{copy.valuesLabel}</p>
            <h1 id="about-values-title">{copy.valuesTitle.map((line, index) => <span key={line}>{line}{index === 0 ? ' ' : ''}</span>)}</h1>
            <p className="about-chapter__lead">{copy.valuesLead}</p>
          </div>
          <img className="about-values__photo" src={microscopePhoto} alt={copy.heroPhotoAlt} width={1400} height={933} fetchPriority="high" />
        </div>
        <div className="about-values__list">
          {copy.values.map(([title, body], index) => <Reveal key={index} as="article" className="about-value" delay={index * 60}>
            <p className="about-value__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</p>
            <h2>{title}</h2>
            <p>{body}</p>
          </Reveal>)}
        </div>
      </div>
    </section>

    <section className="about-chapter about-mission" id="about-mission" aria-labelledby="about-mission-title">
      <div className="about-container">
        <p className="about-chapter__label">{copy.missionLabel}</p>
        <h2 id="about-mission-title" className="about-chapter__title">{copy.missionTitle}</h2>
        <div className="about-mission__panels">
          <AboutIdea title={copy.mission[0]} body={copy.mission[1]} image={missionPhoto} />
          <AboutIdea title={copy.vision[0]} body={copy.vision[1]} image={visionPhoto} />
        </div>
      </div>
    </section>

    <TeamSection copy={copy} lang={lang} />
  </div>
}
