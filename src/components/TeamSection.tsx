import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { Lang } from '../context/SiteContext'
import { team, type TeamMember } from '../data/team'
import type { AboutCopy } from '../i18n/about'
import { BadgeFace } from './BadgeFace'

const Lanyard = lazy(() => import('./lanyard/Lanyard.jsx').catch(() => ({ default: () => null })))
const backImage = '/team/sitas-verisci-back.png'
const bandImage = '/team/lanyard-grass-green.png'
const bandText = 'SITAS'

type SceneProps = {
  photo: string
  name: string
  flipped: boolean
  heldFallback: boolean
  onFlip: () => void
  onUnavailable: () => void
}

function BadgeScene({ photo, name, flipped, heldFallback, onFlip, onUnavailable }: SceneProps) {
  const [ready, setReady] = useState(false)
  return <div className="about-badge__scene" aria-hidden="true" data-live={ready && !heldFallback}>
    <Suspense fallback={null}>
      <Lanyard frontImage={photo} frontLabel={name} backImage={backImage} bandImage={bandImage} bandText={bandText}
        flipped={flipped} onFlip={onFlip} onReady={() => setReady(true)} onUnavailable={onUnavailable}
        cardColor="#f7f8f4" cornerRadius={0.14} finish="matte" size={0.62} strapColor="#8fa779" strapLength={0.78}
        strapWidth={0.51} damping={0.77} elasticity={0.48} breeze={0} intro={false} />
    </Suspense>
  </div>
}

function TeamBadge({ member, copy, lang, enable3D }: { member: TeamMember; copy: AboutCopy; lang: Lang; enable3D: boolean }) {
  const [flipped, setFlipped] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [heldFallback, setHeldFallback] = useState(false)
  const active = enable3D && !unavailable
  const onFlip = () => setFlipped((face) => !face)
  const role = lang === 'zh' ? member.titleZh ?? member.titleEn : member.titleEn
  const bio = lang === 'zh' ? member.bioZh ?? member.bioEn : member.bioEn

  return <li className="about-badge" data-member={member.id}>
    <div className="about-badge__stage">
      <BadgeFace image={flipped ? backImage : member.photo} flipped={flipped}
        name={member.nameEn} bandText={bandText}
        label={`${copy.flip} · ${member.nameEn}`} onFlip={onFlip} onHeldChange={setHeldFallback} />
      {active && <BadgeScene photo={member.photo} name={member.nameEn} flipped={flipped} heldFallback={heldFallback} onFlip={onFlip}
        onUnavailable={() => setUnavailable(true)} />}
    </div>
    <div className="about-badge__caption">
      <h3 className="about-badge__name" lang="en">{member.nameEn}</h3>
      {role && <p className="about-badge__role">{role}</p>}
      {bio && <details className="about-badge__bio"><summary>{copy.profile}</summary><p>{bio}</p></details>}
    </div>
  </li>
}

export function TeamSection({ copy, lang }: { copy: AboutCopy; lang: Lang }) {
  const row = useRef<HTMLUListElement>(null)
  const [nearby, setNearby] = useState(false)
  const [canAnimate, setCanAnimate] = useState(false)

  useEffect(() => {
    const element = row.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true)
        observer.disconnect()
      }
    }, { rootMargin: '190px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const device = navigator as Navigator & { deviceMemory?: number }
    const update = () => setCanAnimate(!motion.matches &&
      (device.hardwareConcurrency || 4) > 2 && (device.deviceMemory ?? 4) > 2)
    update()
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])

  return <section className="about-chapter about-team" id="about-team" aria-labelledby="about-team-title">
    <div className="about-container">
      <div className="about-team__intro">
        <p className="about-chapter__label">{copy.teamLabel}</p>
        <h2 id="about-team-title" className="about-chapter__title">{copy.teamTitle}</h2>
        <p className="about-chapter__lead">{copy.teamLead}</p>
      </div>
      <ul className="about-badges" ref={row} aria-label={copy.teamLabel}>
        {team.map((member) => <TeamBadge key={member.id} member={member} copy={copy} lang={lang} enable3D={nearby && canAnimate} />)}
      </ul>
      <p className="about-team__instructions">
        <span className="about-team__motion-hint">{copy.instructions}</span>
        <span className="about-team__static-hint">{copy.staticInstructions}</span>
      </p>
    </div>
  </section>
}
