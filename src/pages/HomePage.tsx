import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArcPicker, type ArcDestination } from '../components/ArcPicker'
import { PixelMagnifier } from '../components/PixelMagnifier'
import { SiteFooter } from '../components/SiteFooter'
import { HomeProductExperience } from '../components/home-experience/HomeProductExperience'
import { useSite } from '../context/SiteContext'

export function HomePage() {
  const { t, lang, theme, setLang, setTheme, runWithLogoLoader } = useSite()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)
  const sampleRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (window.location.hash === '#products') {
      document.getElementById('products')?.scrollIntoView({ behavior: 'instant' })
    }
  }, [])

  const heroSrc = useMemo(() => {
    const file =
      theme === 'light' ? 'sitas-hero-light-v9.png' : 'sitas-hero-dark-v9.png'
    return `${import.meta.env.BASE_URL}${file}`
  }, [theme])

  const destinations: ArcDestination[] = useMemo(
    () => [
      { id: 'introduce', label: t.navHome[0], path: '/introduce' },
      { id: 'product', label: t.navHome[1], path: '/product' },
      { id: 'cases', label: t.navHome[2], path: '/cases' },
      { id: 'partnership', label: t.navHome[3], path: '/partnership' },
      { id: 'development', label: t.navHome[4], path: '/development' },
      { id: 'about', label: t.navHome[5], path: '/about' },
      { id: 'try-sitas', label: t.navTry, path: '/try-sitas' },
    ],
    [t],
  )

  const onEnter = useCallback(
    (item: ArcDestination) => {
      if (leaving) return
      setLeaving(true)
      if(item.path==='/introduce'){
        navigate(item.path)
        return
      }
      runWithLogoLoader(() => {
        navigate(item.path)
      })
    },
    [leaving, navigate, runWithLogoLoader],
  )

  return <>
    <main>
      <section
        className={`home-immersive${leaving ? ' is-leaving' : ''}`}
        data-theme={theme}
        data-lang={lang}
      >
        <div className={`home-bloom${leaving ? ' active' : ''}`} aria-hidden="true" />

        <section className="home-left">
          <PixelMagnifier sampleTargetRef={sampleRef} imageSrc={heroSrc} />
          <div className="home-brand">
            <p className="eyebrow">{t.heroKicker}</p>
            <h1 className="home-slogan">
              <span className="headline-line">{t.heroA}</span>
              <em>{t.heroB}</em>
            </h1>
          </div>
          <div className="home-seam" aria-hidden="true" />
        </section>

        <section className="home-right" ref={sampleRef}>
          <div
            className="home-hero-bg"
            style={{ backgroundImage: `url(${heroSrc})` }}
            aria-hidden="true"
          />
          <div className="home-right-veil" aria-hidden="true" />
          <ArcPicker
            items={destinations}
            enterLabel={t.enter}
            onEnter={onEnter}
            disabled={leaving}
          />
        </section>

        <div className="home-utils">
          <button type="button" onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}>
            {lang === 'en' ? '中文' : 'EN'}
          </button>
          <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? t.light : t.dark}
          </button>
        </div>
        <a className="home-explore" href="#products">
          {lang === 'zh' ? '探索产品' : 'Explore the products'} <span aria-hidden="true">↓</span>
        </a>
      </section>
      <HomeProductExperience />
    </main>
    <SiteFooter />
  </>
}
