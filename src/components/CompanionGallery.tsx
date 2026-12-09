import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSite } from '../context/SiteContext'
import type { Lang } from '../i18n/copy'
import settings from '../assets/companion/01-settings-plan.webp'
import frameLock from '../assets/companion/02-frame-lock.webp'
import liveView from '../assets/companion/03-live-view.webp'
import differenceMap from '../assets/companion/04-difference-map.webp'
import cloud from '../assets/companion/05-cloud.webp'
import lsbMark from '../assets/companion/06-lsb-mark.webp'
import './companion-gallery.css'

const DepthCarousel = lazy(() => import('./depth-carousel/DepthCarousel.jsx'))
const slides = [
  { image: settings, en: 'Settings and plans', zh: '设置与套餐' },
  { image: frameLock, en: 'Frame lock', zh: '图像锁帧' },
  { image: liveView, en: 'Live view', zh: '实时预览' },
  { image: differenceMap, en: 'Difference map', zh: '图像差异图' },
  { image: cloud, en: 'Cloud', zh: '云端同步' },
  { image: lsbMark, en: 'LSB mark', zh: 'LSB 标记' },
] as const
const imagesFor = (lang: Lang) => slides.map(slide => ({ image: slide.image, alt: slide[lang] }))
const items = { en: imagesFor('en'), zh: imagesFor('zh') }
const motionQuery = '(prefers-reduced-motion: reduce)'
const cardWidth = 510

export function CompanionGallery() {
  const { lang } = useSite()
  const frame = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia(motionQuery).matches)
  const autoplay = inView && !paused && !reduced

  useEffect(() => {
    if (!frame.current) return
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.intersectionRatio >= .25
      setInView(visible)
      if (visible) setLoaded(true)
    }, { threshold: .25 })
    observer.observe(frame.current)
    const preference = matchMedia(motionQuery)
    const syncMotion = () => setReduced(preference.matches)
    preference.addEventListener('change', syncMotion)
    return () => {
      observer.disconnect()
      preference.removeEventListener('change', syncMotion)
    }
  }, [])

  const poster = <img className="companion-gallery__poster" src={settings} alt={slides[0][lang]} width={1620} height={1200} loading="lazy" />
  return (
    <div className="companion-gallery" role="region" aria-label={lang === 'zh' ? 'Companion App 界面展示' : 'Companion App interface gallery'}>
      <div className="companion-gallery__frame" ref={frame}>
        {loaded ? (
          <Suspense fallback={poster}>
            <DepthCarousel
              items={items[lang]}
              cardWidth={cardWidth}
              cardHeight={cardWidth * 20 / 27}
              depth={220}
              spread={90}
              tilt={22}
              tiltDirection="right"
              perspective={1400}
              visibleCards={4}
              falloff={0.2}
              blur={6}
              autoplay={autoplay}
              loop
              onChange={setActive}
            />
          </Suspense>
        ) : poster}
      </div>
      <div className="companion-gallery__bar">
        <p aria-live={autoplay ? 'off' : 'polite'}>
          <small>{String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</small>
          {slides[active][lang]}
        </p>
        {loaded && !reduced && (
          <button type="button" onClick={() => setPaused(value => !value)}>
            {lang === 'zh' ? (paused ? '继续轮播' : '暂停轮播') : (paused ? 'Resume autoplay' : 'Pause autoplay')}
          </button>
        )}
      </div>
    </div>
  )
}
