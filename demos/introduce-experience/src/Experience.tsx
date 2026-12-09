import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../../../src/context/SiteContext'
import { OriginBrand } from '../../../src/components/introduce-experience/OriginBrand'
import { OriginGrid } from '../../../src/components/introduce-experience/OriginGrid'
import { GalleryArtwork } from '../../../src/components/home-experience/HomeProductExperience'
import { productArtwork } from '../../../src/components/home-experience/artwork'
import { introduceOverlayWeights } from '../../../src/components/home-experience/timeline'
import type { Quality } from '../../animation-lab/src/stage'
import { boundaries, scenes, type Lang } from './timeline'
import { useExperience } from './useExperience'
import './style.css'

const text = {
  en:{
    data:'From data to precision.', engineering:'Engineered for trust.',
    white:'White Edition', black:'Black Edition',
    pair:'Two Colorways',
    learnBasic:'Learn more about SITAS Basic',
    higher:'Higher-tier hardware', features:'Product features',
    learn:'Learn more about SITAS Pro', static:'Static view', back:'3D view', loading:'Preparing the product scene…',
    settings:'Timeline inspector', play:'Play', pause:'Pause', reverse:'Reverse', reset:'Reset',
    stage:'Stage', local:'Local', points:'Data points', fragments:'Fragments', quality:'Quality',
    low:'Low', balanced:'Balanced', high:'High', boundary:'Boundary checks',
    reduced:'Product gallery', fallback:'Explore the two Basic finishes and both editions of SITAS Pro.',
    before:'Previous 0.1%', after:'Next 0.1%',
  },
  zh:{
    data:'从数据到精密实体。', engineering:'以精密制造守护可信。',
    white:'白色版', black:'黑色版',
    pair:'双色版本',
    learnBasic:'进一步了解 SITAS Basic',
    higher:'进阶硬件', features:'产品特点',
    learn:'进一步了解 SITAS Pro', static:'静态展示', back:'返回 3D 展示', loading:'正在准备产品场景…',
    settings:'时间轴检查', play:'播放', pause:'暂停', reverse:'倒放', reset:'重置',
    stage:'阶段', local:'段内', points:'数据点', fragments:'碎片', quality:'渲染质量',
    low:'低', balanced:'均衡', high:'高', boundary:'边界检查',
    reduced:'产品图览', fallback:'查看 Basic 黑白两版和 SITAS Pro 两款双色产品。',
    before:'向前微调 0.1%', after:'向后微调 0.1%',
  },
}

function ProductHighlights({ product, label }: { product: { body: string; meta: string }; label: string }) {
  return <>
    <p>{product.body}</p>
    <ul className="phase04-product-features" role="list" aria-label={label}>
      {product.meta.split(' · ').map(feature => <li key={feature}>{feature}</li>)}
    </ul>
  </>
}

function Copy({lang,paired}:{lang:Lang;paired:boolean}) {
  const t=text[lang]
  const {t: {moduleBasic, modulePro}} = useSite()
  return <>
    <OriginBrand lang={lang} />
    <div className="phase04-note" data-copy="material"><p>{t.data}</p></div>
    <div className="phase04-note" data-copy="assembly"><p>{t.engineering}</p></div>
    <div className="phase04-product" data-copy="white" inert aria-hidden="true">
      {paired ? <span className="phase04-edition-pair">
        <span data-copy="single">{t.white}</span><span data-copy="pair" inert aria-hidden="true">{t.pair}</span>
      </span> : <span>{t.white}</span>}
      <h2 tabIndex={-1}>SITAS BASIC</h2>
      <ProductHighlights product={moduleBasic} label={t.features} />
      <Link to="/product/basic">{t.learnBasic} <b aria-hidden="true">→</b></Link>
    </div>
    {!paired&&<div className="phase04-product" data-copy="black" inert aria-hidden="true">
      <span>{t.black}</span><h2 tabIndex={-1}>SITAS BASIC</h2>
      <ProductHighlights product={moduleBasic} label={t.features} />
      <Link to="/product/basic">{t.learnBasic} <b aria-hidden="true">→</b></Link>
    </div>}
    <div className="phase04-product phase04-pro" data-copy="pro" inert aria-hidden="true">
      <span>{t.higher}</span><h2 tabIndex={-1}>SITAS PRO</h2>
      <ProductHighlights product={modulePro} label={t.features} />
      <Link to="/product/pro">{t.learn} <b aria-hidden="true">→</b></Link>
    </div>
  </>
}

function Gallery({lang}:{lang:Lang}){
  const t=text[lang]
  return (
    <section className="phase04-gallery" aria-label={t.reduced}>
      <header><h2>{t.reduced}</h2><p>{t.fallback}</p></header>
      <div className="phase04-gallery-grid">
        <figure><GalleryArtwork artwork={productArtwork.white} alt="" /><figcaption>SITAS BASIC · {t.white}</figcaption></figure>
        <figure><GalleryArtwork artwork={productArtwork.black} alt="" /><figcaption>SITAS BASIC · {t.black}</figcaption></figure>
        <figure><GalleryArtwork artwork={productArtwork.ivory} alt="" /><figcaption>SITAS PRO · {lang==='zh'?'米白主体':'Ivory body'}</figcaption></figure>
        <figure><GalleryArtwork artwork={productArtwork.graphite} alt="" /><figcaption>SITAS PRO · {lang==='zh'?'石墨黑主体':'Graphite body'}</figcaption></figure>
      </div>
      <div className="phase04-gallery-links">
        <Link to="/product/basic">{t.learnBasic} <b aria-hidden="true">→</b></Link>
        <Link to="/product/pro">{t.learn} <b aria-hidden="true">→</b></Link>
      </div>
    </section>
  )
}

const officialExperience = {
  loadScene:()=>import('../../../src/components/home-experience/scene').then(module=>module.introduceScene),
  overlayWeights: introduceOverlayWeights,
  blendOriginGrid:true,
  allowSeekUrl:false,
}

function Experience({enabled,onFailure,paused,inspector}:{enabled:boolean;onFailure:()=>void;paused:boolean;inspector:boolean}){
  const {lang,theme,setTheme}=useSite()
  const t=text[lang]
  const {track,canvas,debug,controls,ready}=useExperience(theme,enabled&&!paused,onFailure,inspector?undefined:officialExperience)
  const inspectorOpen=inspector&&new URLSearchParams(location.search).get('debug')==='1'
  function stageSeek(p:number){controls.current.seek(p)}
  function nudge(delta:number){stageSeek(Number(track.current?.dataset.progress??0)+delta)}
  function setDensity(){
    const controlsElement=debug.current
    const points=Number(controlsElement?.querySelector<HTMLInputElement>('[data-density="points"]')?.value??100)
    const pieces=Number(controlsElement?.querySelector<HTMLInputElement>('[data-density="fragments"]')?.value??100)
    controls.current.density(points/100,pieces/100)
  }
  if(!enabled)return <>
    {!inspector&&<div className="phase04-sticky phase04-static-origin">
      <OriginGrid theme={theme}/>
      <OriginBrand lang={lang}/>
    </div>}
    <Gallery lang={lang}/>
  </>
  return (
    <section className="phase04-track phase04-preview-track" ref={track} data-progress="0" data-ready={ready} data-paired={!inspector} aria-label={lang==='zh'?'SITAS 六阶段产品体验':'SITAS six-stage product experience'}>
      <div className="phase04-sticky">
        {(!ready||!inspector)&&<OriginGrid theme={theme}/>}
        <canvas className="phase04-webgl" ref={canvas} aria-hidden="true" />
        <Copy lang={lang} paired={!inspector} />
        {!ready&&!paused&&<span className="phase04-loading" role="status">{t.loading}</span>}
      </div>
      {import.meta.env.DEV&&inspector&&(
        <details className="phase04-debug" ref={debug} open={inspectorOpen||undefined}>
          <summary>{t.settings} <span>+ / −</span></summary>
          <div className="phase04-inspector">
            <div className="phase04-debug-values"><output data-stat="global">0%</output>
              <span>{t.stage} <b data-stat="stage">01</b> · {t.local} <b data-stat="local">0%</b></span>
            </div>
            <input aria-label="Global Progress" type="range" min="0" max="1" step=".0005" data-global-range
              defaultValue="0" onChange={event=>stageSeek(Number(event.target.value))}/>
            <div className="phase04-debug-row">
              <button data-play data-play-label={t.play} data-pause-label={t.pause} onClick={event=>controls.current.play(event.currentTarget.dataset.playing==='true'?0:1)}>{t.play}</button>
              <button onClick={()=>controls.current.play(-1)}>{t.reverse}</button>
              <button onClick={()=>stageSeek(0)}>{t.reset}</button>
              <button onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?'Light Mode':'Dark Mode'}</button>
            </div>
            <div className="phase04-debug-row">
              {scenes.map((chapter,i)=><button key={chapter.code} title={chapter[lang]} onClick={()=>stageSeek(chapter.start)}>0{i+1}</button>)}
            </div>
            <div className="phase04-debug-row phase04-boundaries">
              <span>{t.boundary}</span>
              {boundaries.map(value=><button key={value} onClick={()=>stageSeek(value)}>{value.toFixed(2)}</button>)}
              <button aria-label={t.before} onClick={()=>nudge(-.001)}>−.001</button>
              <button aria-label={t.after} onClick={()=>nudge(.001)}>+.001</button>
            </div>
            <div className="phase04-debug-row phase04-tuning">
              <label>{t.points}<input type="range" aria-label="Particle density" data-density="points" defaultValue="100" min="25" max="100" onChange={setDensity}/></label>
              <label>{t.fragments}<input type="range" aria-label="Fragment density" data-density="fragments" defaultValue="100" min="25" max="100" onChange={setDensity}/></label>
              <label>{t.quality}<select aria-label="Rendering quality" data-quality defaultValue="balanced" onChange={event=>controls.current.quality(event.target.value as Quality)}>
                <option value="low">{t.low}</option><option value="balanced">{t.balanced}</option><option value="high">{t.high}</option>
              </select></label>
            </div>
            <div className="phase04-telemetry">
              <span><b data-stat="fps">—</b> FPS</span><span><b data-stat="ms">—</b> ms CPU</span>
              <span><b data-stat="calls">—</b> Draw Calls</span><span><b data-stat="triangles">—</b> Triangles</span>
              <span><b data-stat="geometry">—</b> geometries</span><span><b data-stat="textures">—</b> textures</span>
              <span>DPR <b data-stat="dpr">—</b></span>
            </div>
          </div>
        </details>
      )}
    </section>
  )
}

export function IntroduceJourney({paused=false,inspector=false}:{paused?:boolean;inspector?:boolean}) {
  const {lang,theme}=useSite()
  const t=text[lang]
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [staticView,setStaticView]=useState(()=>inspector&&new URLSearchParams(location.search).get('static')==='1')
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setReduced(preference.matches)
    preference.addEventListener('change',change)
    return ()=>preference.removeEventListener('change',change)
  },[])
  const enabled=!reduced&&!staticView&&!failed
  const wasEnabled=useRef(enabled)
  useLayoutEffect(()=>{
    if(!enabled&&wasEnabled.current)window.scrollTo({top:0,behavior:'instant'})
    wasEnabled.current=enabled
  },[enabled])
  return (
    <div className="phase04-site phase04-experience" data-theme={theme} data-lang={lang}>
      {inspector&&!reduced&&!failed&&<button className="phase04-view-toggle" onClick={()=>{window.scrollTo({top:0,behavior:'instant'});setStaticView(!staticView)}}>
        {enabled?t.static:t.back}
      </button>}
      <Experience key={enabled?'3d':'static'} enabled={enabled} paused={paused} inspector={inspector} onFailure={()=>setFailed(true)} />
    </div>
  )
}
