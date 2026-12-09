import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../context/SiteContext'
import { useExperience } from '../../../demos/introduce-experience/src/useExperience'
import '../../../demos/introduce-experience/src/style.css'
import './home-experience.css'
import { homeOverlayWeights, homeProductVersion, homeScrollScale } from './timeline'
import { productArtwork, type ProductArtwork } from './artwork'

const copy = {
  en: {
    products: 'SITAS products',
    data: 'From data to precision.',
    assembly: 'Engineered for trust.',
    busy: 'Preparing the product scene…',
    white: 'White Edition',
    pair: 'Two Colorways',
    proEdition: 'Professional Edition',
    basic: 'Precision in Every Detail.',
    pro: 'Beyond Capture. Built for Trust.',
    basicLink: 'Learn more about SITAS Basic',
    proLink: 'Learn more about SITAS Pro',
    alternatives: ['White Basic','Black Basic','Ivory-body Pro','Graphite-body Pro'],
  },
  zh: {
    products: 'SITAS 产品',
    data: '从数据到精密实体。',
    assembly: '以精密制造守护可信。',
    busy: '正在准备产品场景…',
    white: '白色版',
    pair: '双色版本',
    proEdition: '专业版',
    basic: '精密，见于每一处细节。',
    pro: '超越采集，为可信而生。',
    basicLink: '进一步了解 SITAS Basic',
    proLink: '进一步了解 SITAS Pro',
    alternatives: ['白色 Basic','黑色 Basic','米白主体 Pro','石墨黑主体 Pro'],
  },
}

const motionPreference = '(prefers-reduced-motion: reduce)'
const trackStyle = { '--home-scroll-scale': homeScrollScale } as CSSProperties
const homeOptions = {
  loadScene: () => import('./scene').then(module=>module.homeScene),
  overlayWeights: homeOverlayWeights,
  nativeScroll: true,
}

type ProductCopy = (typeof copy)[keyof typeof copy]

export function GalleryArtwork({artwork,alt}:{artwork:ProductArtwork;alt:string}) {
  const [left,top,right,bottom]=artwork.crop
  const width=right-left,height=bottom-top
  return <div className="home-gallery-art" style={{'--art-ratio':width/height} as CSSProperties}>
    <img src={artwork.image.src} alt={alt} style={{
      width:(artwork.image.width/width*100)+'%',
      left:(-left/width*100)+'%',
      top:(-top/height*100)+'%',
    }} />
  </div>
}

function ProductStill({text}:{text:ProductCopy}) {
  return (
    <div className="home-product-gallery">
      <article>
        <div>
          <span className="home-edition">{text.pair}</span>
          <h2>SITAS BASIC</h2><p>{text.basic}</p>
          <Link to="/product/basic">{text.basicLink} <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-product-gallery-pair">
          <GalleryArtwork artwork={productArtwork.white} alt={text.alternatives[0]} />
          <GalleryArtwork artwork={productArtwork.black} alt={text.alternatives[1]} />
        </div>
      </article>
      <article>
        <div>
          <span className="home-edition">{text.proEdition}</span>
          <h2>SITAS PRO</h2><p>{text.pro}</p>
          <Link to="/product/pro">{text.proLink} <span aria-hidden="true">→</span></Link>
        </div>
        <div className="home-product-gallery-pair">
          <GalleryArtwork artwork={productArtwork.ivory} alt={text.alternatives[2]} />
          <GalleryArtwork artwork={productArtwork.graphite} alt={text.alternatives[3]} />
        </div>
      </article>
    </div>
  )
}

export function HomeProductExperience() {
  const {lang,theme}=useSite()
  const text=copy[lang]
  const [reduce,setReduce]=useState(()=>matchMedia(motionPreference).matches)
  const [failed,setFailed]=useState(false)
  const section=useRef<HTMLElement>(null)
  const returnToProducts=useRef(false)
  const useStatic=useCallback(()=>{
    returnToProducts.current=(section.current?.getBoundingClientRect().top??1)<=0
    setFailed(true)
  },[])
  const enabled=!failed&&!reduce
  const {track,canvas,ready}=useExperience(theme,enabled,useStatic,homeOptions)
  useLayoutEffect(()=>{
    if(!enabled&&returnToProducts.current){
      section.current?.scrollIntoView({behavior:'instant'})
      returnToProducts.current=false
    }
  },[enabled])
  useEffect(()=>{
    const media=matchMedia(motionPreference)
    const sync=()=>setReduce(media.matches)
    media.addEventListener('change',sync)
    return ()=>media.removeEventListener('change',sync)
  },[])

  return (
    <section id="products" className="phase04-site home-product-experience" ref={section} data-theme={theme} data-lang={lang} data-version={homeProductVersion} aria-label={text.products}>
      {!enabled ? <ProductStill text={text} /> :
        <section className="phase04-track" ref={track} style={trackStyle} data-progress="0" data-ready={ready}>
          <div className="phase04-sticky">
            {!ready&&<div className="phase04-preload-grid" aria-hidden="true" />}
            <canvas ref={canvas} aria-hidden="true" />
            <div className="phase04-note" data-copy="material"><p>{text.data}</p></div>
            <div className="phase04-note" data-copy="assembly"><p>{text.assembly}</p></div>

            <div className="home-product-copy" data-copy="basic" inert aria-hidden="true">
              <div className="home-edition home-edition-transition">
                <span data-copy="single">{text.white}</span><span data-copy="pair" inert aria-hidden="true">{text.pair}</span>
              </div>
              <h2>SITAS BASIC</h2>
              <p>{text.basic}</p>
              <Link to="/product/basic" data-copy="basicLink" inert aria-hidden="true">{text.basicLink} <span aria-hidden="true">→</span></Link>
            </div>
            <div className="home-product-copy" data-copy="pro" inert aria-hidden="true">
              <span className="home-edition">{text.proEdition}</span>
              <h2>SITAS PRO</h2>
              <p>{text.pro}</p>
              <Link to="/product/pro" data-copy="proLink" inert aria-hidden="true">{text.proLink} <span aria-hidden="true">→</span></Link>
            </div>
            {!ready&&<span className="phase04-loading" role="status">{text.busy}</span>}
          </div>
        </section>
      }
    </section>
  )
}
