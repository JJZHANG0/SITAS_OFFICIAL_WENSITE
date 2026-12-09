import { contactMailto } from '../lib/contact'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Reveal } from '../components/Reveal'
import { PageCta } from '../components/PageCta'
import { useSite } from '../context/SiteContext'
import { verificationSamples } from '../lib/verificationSamples'
import basicScene from '../assets/products/basic-white-scene.jpg'
import proScene from '../assets/products/pro-white-scene.jpg'
import basicCapture from '../assets/products/basic-capture.jpg'
import basicAttest from '../assets/partnership/basic-eyepiece.jpg'
import proCapture from '../assets/partnership/research.webp'
import proAttest from '../assets/products/pro-attest.jpg'
import proVerify from '../assets/companion/04-difference-map.webp'

export type ProductTier = 'basic' | 'pro'

const workflowImages = {
  basic: [basicCapture, basicAttest, verificationSamples.manifest],
  pro: [proCapture, proAttest, proVerify],
}

function ProductWorkflow({ tier, steps }: { tier: ProductTier; steps: [string, string][] }) {
  const [active, setActive] = useState<number | null>(null)

  return <div className="pd-how">
    {steps.map(([title, body], i) => {
      const open = active === i
      const id = `pd-${tier}-step-${i}`

      return <article className="pd-how__step" key={i} data-open={open}>
        <img src={workflowImages[tier][i]} alt="" loading="lazy" decoding="async" />
        <div className="pd-how__copy">
          <h3><button type="button" aria-expanded={open} aria-controls={id}
            onClick={() => setActive(open ? null : i)}>{title}</button></h3>
          <div className="pd-how__description" id={id} aria-hidden={!open}>
            <div><p>{body}</p></div>
          </div>
        </div>
      </article>
    })}
  </div>
}

export function ProductDetailPage({ tier }: { tier: ProductTier }) {
  const { t } = useSite()
  const d = tier === 'basic' ? t.detailBasic : t.detailPro
  const other = tier === 'basic'
    ? { to: '/product/pro', label: t.ctaLearnPro }
    : { to: '/product/basic', label: t.ctaLearnBasic }

  return (
    <section className="slide page-deep product-detail visible" id={`product-${tier}`}>
      <div className="pd-hero">
        <Reveal className="pd-hero__copy">
          <p className="eyebrow">{d.kicker}</p>
          <h1 className="headline-oneline">{d.title}</h1>
          <p className="page-lead">{d.lead}</p>
          <div className="pd-hero__actions">
            <a className="cta-btn cta-btn--primary cta-btn--wide" href={contactMailto}>
              {t.ctaPilot}
            </a>
            <Link className="cta-btn cta-btn--ghost" to={other.to}>
              {other.label}
            </Link>
          </div>
        </Reveal>
        <Reveal className="pd-hero__visual" delay={60}>
          <img
            src={tier === 'basic' ? basicScene : proScene}
            alt={d.heroAlt}
            width={1536}
            height={1024}
            fetchPriority="high"
          />
        </Reveal>
      </div>

      <Reveal className="pd-section" delay={40}>
        <p className="eyebrow">{d.specsTitle}</p>
        <div className="pd-spec-grid">
          {d.specs.map(([label, value]) => (
            <article key={label} className="pd-spec">
              <span className="pd-spec__label">{label}</span>
              <strong className="pd-spec__value">{value}</strong>
            </article>
          ))}
        </div>
      </Reveal>

      <Reveal className="pd-section" delay={40}>
        <p className="eyebrow">{d.howTitle}</p>
        <ProductWorkflow key={tier} tier={tier} steps={d.howSteps} />
      </Reveal>

      <Reveal className="pd-section" delay={40}>
        <p className="eyebrow">{d.forTitle}</p>
        <div className="pd-for-grid">
          {d.forItems.map(([title, body]) => (
            <article key={title} className="deep-card">
              <span className="deep-card-label">{title}</span>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </Reveal>

      <Reveal className="page-cta-wrap pd-cta" delay={40}>
        <p className="pd-cta__lead">{d.ctaLead}</p>
        <PageCta
          primaryLabel={t.ctaTalk}
          secondary={{ to: '/try-sitas#verification-workspace', label: t.ctaVerifyImage }}
          tertiary={{ to: '/partnership', label: t.ctaSeePartner }}
        />
      </Reveal>
    </section>
  )
}
