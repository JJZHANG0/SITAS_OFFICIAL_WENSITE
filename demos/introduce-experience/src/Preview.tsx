import { useCallback, useState } from 'react'
import { createPath, Router, type Navigator, type To } from 'react-router-dom'
import { Header } from '../../../src/components/Header'
import { IntroduceIntro } from '../../../src/components/IntroduceIntro'
import { SiteProvider, useSite } from '../../../src/context/SiteContext'
import { IntroduceContent } from '../../../src/pages/IntroducePage'
import { IntroduceJourney } from './Experience'

function PreviewContent() {
  const {lang,theme}=useSite()
  const [opening,setOpening]=useState(true)
  const enter=useCallback(()=>setOpening(false),[])
  return <main className="site phase04-site" data-theme={theme} data-lang={lang}>
    <Header />
    <IntroduceJourney paused={opening} inspector/>
    <div className="page-shell"><IntroduceContent/></div>
    {opening&&<IntroduceIntro onComplete={enter}/>}
  </main>
}

function href(to:To) {
  return typeof to==='string'?to:createPath(to)
}

// The preview has its own document entry. Site links use normal browser navigation
// so Back can restore the preview's history entry and its saved scroll progress.
const navigateSite:Navigator = {
  createHref:href,
  go:delta=>history.go(delta),
  push:to=>location.assign(href(to)),
  replace:to=>location.replace(href(to)),
}

export function Preview(){
  return <SiteProvider>
    <Router location={location.pathname+location.search+location.hash} navigator={navigateSite}>
      <PreviewContent/>
    </Router>
  </SiteProvider>
}
