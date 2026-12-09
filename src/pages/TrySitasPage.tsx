import { useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { VerificationDemo } from '../components/VerificationDemo'
import { useSite } from '../context/SiteContext'
import { labCopy } from '../i18n/lab'
import { VerificationWorkspace } from './VerifyPage'
import './try-sitas.css'

const sections = ['interactive-demo', 'verification-workspace', 'understanding-results'] as const

export function TrySitasPage() {
  const { lang } = useSite()
  const t = labCopy[lang]
  const labels = [t.demo, t.workspace, t.read]
  const { hash, key } = useLocation()

  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    const id = hash.slice(1)
    const target = sections.find(section => section === id)
    if (!target) return
    const frame = requestAnimationFrame(() => {
      const section = document.getElementById(target)
      section?.scrollIntoView({ behavior: 'instant' })
      section?.querySelector('h2')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, key])

  return (
    <div className="try-lab">
      <header className="try-lab__hero">
        <div>
          <h1>{t.title}</h1>
          <p>{t.lead}</p>
        </div>
        <nav className="try-lab__jump" aria-label={t.jump}>
          {sections.map((id, index) => (
            <Link to={`#${id}`} key={id}>{labels[index]} <span aria-hidden="true">↓</span></Link>
          ))}
        </nav>
      </header>
      <VerificationDemo />
      <VerificationWorkspace />
      <section id="understanding-results" className="try-lab__section try-lab__guidance" aria-labelledby="understanding-results-title">
        <div className="try-lab__section-head"><h2 id="understanding-results-title" tabIndex={-1}>{t.read}</h2></div>
        <dl className="try-lab__glossary">
          {t.guidance.map(([term, description]) => (
            <div key={term}><dt>{term}</dt><dd>{description}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  )
}
