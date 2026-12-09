import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { preloadIntroduceAssets } from '../demos/introduce-experience/src/assets'
import { SiteProvider } from './context/SiteContext'
import { IntroduceIntro } from './components/IntroduceIntro'
import { Layout } from './components/Layout'
import { LogoLoader } from './components/LogoLoader'
import { HomePage } from './pages/HomePage'
import { IntroducePage } from './pages/IntroducePage'
import { ProductPage } from './pages/ProductPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { CasesPage } from './pages/CasesPage'
import { PartnershipPage } from './pages/PartnershipPage'
import { DevelopmentPage } from './pages/DevelopmentPage'
import { AboutPage } from './pages/AboutPage'
import { TrySitasPage } from './pages/TrySitasPage'

const sessionKey = 'sitas-scheme-b-intro-seen'
let visited = false

function hasVisited() {
  try { return visited||sessionStorage.getItem(sessionKey)==='1' }
  catch { return visited }
}

function rememberVisit() {
  visited=true
  try { sessionStorage.setItem(sessionKey,'1') }
  catch { /* Visits still share the in-document session. */ }
}

function LegacyVerifyRoute() {
  const { search } = useLocation()
  return <Navigate replace to={{ pathname: '/try-sitas', search, hash: '#verification-workspace' }} />
}

function SiteRoutes() {
  const {pathname,search,hash}=useLocation()
  const navigate=useNavigate()
  const onIntroduce=pathname==='/introduce'&&!search&&!hash
  const [opening,setOpening]=useState(()=>!hasVisited())
  const focusEntry=useRef(false)

  useLayoutEffect(()=>{if(opening)rememberVisit()},[opening])
  useEffect(()=>{
    if(!opening)return
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      void preloadIntroduceAssets()
      void import('./components/home-experience/scene').catch(()=>undefined)
    }
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)setOpening(false)}
    const handleHistory=()=>setOpening(false)
    window.addEventListener('pageshow',restore)
    window.addEventListener('popstate',handleHistory)
    return ()=>{
      window.removeEventListener('pageshow',restore)
      window.removeEventListener('popstate',handleHistory)
    }
  },[opening])

  const moveToIntroduce=useCallback(()=>{
    if(!onIntroduce)navigate('/introduce',{replace:true})
    else window.scrollTo({top:0,left:0,behavior:'instant'})
  },[navigate,onIntroduce])
  const finish=useCallback(()=>{
    focusEntry.current=true
    setOpening(false)
  },[])

  useLayoutEffect(()=>{
    if(opening||!onIntroduce||!focusEntry.current)return
    const frame=requestAnimationFrame(()=>{
      window.scrollTo({top:0,left:0,behavior:'instant'})
      document.querySelector<HTMLElement>('main [data-introduce-entry]')?.focus({preventScroll:true})
      focusEntry.current=false
    })
    return ()=>cancelAnimationFrame(frame)
  },[opening,onIntroduce])

  return (
    <>
      <LogoLoader />
      {(!opening||pathname!=='/')&&<Routes>
        <Route index element={<HomePage />} />
        <Route element={<Layout />}>
          <Route path="introduce" element={<IntroducePage paused={opening} />} />
          <Route path="product" element={<ProductPage />} />
          <Route path="product/basic" element={<ProductDetailPage tier="basic" />} />
          <Route path="product/pro" element={<ProductDetailPage tier="pro" />} />
          <Route path="cases" element={<CasesPage />} />
          <Route path="try-sitas" element={<TrySitasPage />} />
          <Route path="verify" element={<LegacyVerifyRoute />} />
          <Route path="partnership" element={<PartnershipPage />} />
          <Route path="development" element={<DevelopmentPage />} />
          <Route path="about" element={<AboutPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
      {opening&&<IntroduceIntro onExitStart={moveToIntroduce} onComplete={finish} />}
    </>
  )
}

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter basename="/"><SiteRoutes/></BrowserRouter>
    </SiteProvider>
  )
}
