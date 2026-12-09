import { contactMailto } from '../lib/contact'
import { Reveal } from '../components/Reveal'
import { PageCta } from '../components/PageCta'
import { CompanionGallery } from '../components/CompanionGallery'
import { IntroduceJourney } from '../../demos/introduce-experience/src/Experience'
import { useSite } from '../context/SiteContext'

// Mac installer: GitHub Release asset — /releases/latest/download/ always points at the newest SITAS.dmg
const COMPANION_MAC_URL = 'https://github.com/JJZHANG0/SITAS_OFFICIAL_WENSITE/releases/latest/download/SITAS.dmg'
// TODO: replace with the real Windows installer URL when available
const COMPANION_WIN_URL = `${contactMailto}?subject=SITAS%20Companion%20for%20Windows`

export function IntroduceContent() {
  const { t } = useSite()
  const app = t.moduleApp

  return (
    <section className="slide page-deep introduce introduce-companion visible" id="companion-app" aria-label={app.title}>
      <div className="product-modules">
        <Reveal as="section" className="product-module product-module--dark">
          <div className="product-module__copy">
            <h2 className="product-module__title">{app.title}</h2>
            <p className="product-module__body">{app.body}</p>
            <p className="product-module__meta">{app.meta}</p>
            <div className="product-module__actions">
              <a className="cta-btn cta-btn--wide cta-btn--primary" href={COMPANION_MAC_URL}>
                {t.ctaDownloadMac}
              </a>
              <a className="cta-btn cta-btn--wide cta-btn--ghost" href={COMPANION_WIN_URL}>
                {t.ctaDownloadWin}
              </a>
            </div>
          </div>
          <div className="product-module__visual">
            <CompanionGallery />
          </div>
        </Reveal>
      </div>

      <Reveal className="page-cta-wrap" delay={40}>
        <PageCta
          secondary={{ to: '/product', label: t.ctaSeeProduct }}
          tertiary={{ to: '/try-sitas#verification-workspace', label: t.ctaVerifyImage }}
        />
      </Reveal>
    </section>
  )

}

export function IntroducePage({paused}: {paused:boolean}) {
  return <>
    <IntroduceJourney paused={paused}/>
    <IntroduceContent/>
  </>
}
