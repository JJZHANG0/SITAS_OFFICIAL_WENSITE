import type { Lang } from '../../context/SiteContext'
import whiteWordmark from '../../assets/introduce/sitas-wordmark.png'
import charcoalWordmark from '../../../demos/introduce-experience/assets/sitas-wordmark-charcoal.png'

const copy = {
  en: ['Trusted at Capture.', 'Verified for Science.', 'From data to reality. From capture to trust.', 'Scroll to explore'],
  zh: ['采集即存证。', '为科学而验证。', '从数字到实体，从图像采集到可信科研证据。', '向下滚动探索'],
}

export function BrandArtwork() {
  return <span className="phase04-logo-art" aria-hidden="true">
    <img className="phase04-logo-white" src={whiteWordmark} alt="" />
    <img className="phase04-logo-charcoal" src={charcoalWordmark} alt="" />
  </span>
}

export function OriginBrand({lang}: {lang:Lang}) {
  const [first,second,caption,scroll] = copy[lang]
  return <>
    <div className="phase04-brand" data-copy="brand">
      <div className="phase04-mark" role="img" aria-label="SITAS"><BrandArtwork /></div>
      <h1 tabIndex={-1} data-introduce-entry><span>{first}</span><span>{second}</span></h1>
      <p>{caption.toUpperCase()}</p>
    </div>
    <div className="phase04-cue" aria-hidden="true"><span>{scroll}</span><b>↓</b></div>
  </>
}
