import { useEffect, useRef, useState } from 'react'
import type { Layer, Quality, Theme, View, stage } from '../../animation-lab/src/stage'
import { clamp, duration, ease, indexAt, overlayWeights, portion, scenes } from './timeline'

type Engine = Awaited<ReturnType<typeof stage>>
type Controls = {seek:(p:number)=>void; play:(direction:-1|0|1)=>void; quality:(q:Quality)=>void; density:(points:number,fragments:number)=>void }
type Restore = {p:number; after:number}
type ExperienceOptions = {
  loadScene: () => Promise<(view:View)=>Promise<Layer>>
  overlayWeights?: (progress:number) => Readonly<Record<string, number>>
  blendOriginGrid?: boolean
  nativeScroll?: boolean
  allowSeekUrl?: boolean
}

function initialPosition(allowSeekUrl:boolean):Restore {
  const saved=history.state?.sitasPhase04 as Restore|undefined
  if(saved && typeof saved.p==='number' && Number.isFinite(saved.p) && typeof saved.after==='number') {
    return {p:clamp(saved.p),after:Math.max(0,saved.after)}
  }
  const value = allowSeekUrl ? Number(new URLSearchParams(location.search).get('progress') ?? 0) : 0
  return {p:Number.isFinite(value)?clamp(value):0,after:0}
}

export function useExperience(theme:Theme,enabled:boolean,onFailure:()=>void,options?:ExperienceOptions) {
  const track=useRef<HTMLElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const debug=useRef<HTMLDetailsElement>(null)
  const activeTheme=useRef(theme)
  const failure=useRef(onFailure)
  const redraw=useRef<()=>void>(()=>{})
  const controls=useRef<Controls>({seek:()=>{},play:()=>{},quality:()=>{},density:()=>{}})
  const [ready,setReady]=useState(false)
  useEffect(()=>{activeTheme.current=theme;redraw.current()},[theme])
  useEffect(()=>{failure.current=onFailure},[onFailure])

  useEffect(()=>{
    const mountedTrack=track.current
    const surface=canvas.current
    if(!enabled||!mountedTrack||!surface)return
    const section=mountedTrack
    const mobile=matchMedia('(max-width: 700px), (pointer: coarse)').matches
    const lowMemory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
    const nativeScroll=options?.nativeScroll===true
    let quality:Quality=(nativeScroll&&mobile) || (lowMemory!=null&&lowMemory<=4)?'low':'balanced'
    const start=nativeScroll ? {p:0,after:0} : initialPosition(options?.allowSeekUrl??true)
    const lowerDensity=mobile||quality==='low'
    let p=start.p,target=p,points=lowerDensity?.59:1,fragments=lowerDensity?.58:1
    let engine:Engine|undefined
    let disposed=false,visible=true,frame=0,lastTime=0,diagAt=0,diagCount=0,diagStart=0
    let direction:-1|0|1=0, metrics:ReturnType<Engine['draw']>|undefined
    let slowTime=0
    const overlays=Array.from(section.querySelectorAll<HTMLElement>('[data-copy]'))
    const before=history.scrollRestoration
    if(!nativeScroll)history.scrollRestoration='manual'
    const origin=()=>section.getBoundingClientRect().top+window.scrollY
    const distance=()=>Math.max(1,section.offsetHeight-(section.firstElementChild as HTMLElement).offsetHeight)
    const setScroll=(value:number,after=0)=>window.scrollTo({top:origin()+value*distance()+after,behavior:'instant'})
    const position=()=>clamp((window.scrollY-origin())/distance())
    const persist=()=>{
      if(nativeScroll)return
      const value=position()
      const after=Math.max(0,window.scrollY-origin()-distance())
      const saved=history.state?.sitasPhase04 as Restore|undefined
      if(saved?.p!==value||saved.after!==after)history.replaceState({...history.state,sitasPhase04:{p:value,after}},'')
    }
    function writeScene(){
      const current=indexAt(p)
      section.dataset.progress=p.toFixed(6)
      section.dataset.stage=String(current+1)
      const weights:Readonly<Record<string,number>>=options?.overlayWeights?.(p) ?? overlayWeights(engine?p:0)
      section.style.setProperty('--phase-focus',String(1-weights.brand*.35))
      section.style.setProperty('--phase-origin',String(weights.brand))
      if(options?.blendOriginGrid) {
        section.style.setProperty('--phase-live-origin',String(engine ? ease(p,0,.018) : 0))
      }
      for (const overlay of overlays) {
        const alpha=weights[overlay.dataset.copy ?? ''] ?? 0
        overlay.style.setProperty('--phase-alpha',alpha.toFixed(4))
        const accessible=alpha>.23&&(visible||nativeScroll)
        if(overlay.inert===accessible) {
          overlay.inert=!accessible
          overlay.setAttribute('aria-hidden',String(!accessible))
        }
      }
      if(engine&&visible)metrics=engine.draw(p,points,fragments)
    }
    function showDiagnostics(now:number,force=false){
      const panel=debug.current
      if(!panel||(!force&&now-diagAt<200))return
      const index=indexAt(p)
      const chapter=scenes[index]
      const fps = diagAt&&diagCount>1&&now-diagStart>150?Math.round(diagCount*1000/(now-diagStart)):0
      const rounded=(number:number)=>`${(number*100).toFixed(2)}%`
      const set=(key:string,value:string)=>{const element=panel.querySelector(`[data-stat="${key}"]`); if(element)element.textContent=value}
      set('global',rounded(p))
      set('stage',String(index+1).padStart(2,'0'))
      set('local',rounded(portion(p,chapter.start,chapter.end)))
      set('fps',fps?String(fps):'—')
      set('calls',String(metrics?.calls??'—'))
      set('triangles',String(metrics?.triangles??'—'))
      set('ms',metrics?metrics.cpuMs.toFixed(2):'—')
      set('geometry',String(engine?.resources().geometries??'—'))
      set('textures',String(engine?.resources().textures??'—'))
      set('dpr',metrics?String(metrics.pixelRatio):'—')
      const range=panel.querySelector<HTMLInputElement>('[data-global-range]')
      if(range&&range!==document.activeElement)range.value=String(p)
      const play=panel.querySelector<HTMLButtonElement>('[data-play]')
      if(play) {
        play.dataset.playing=String(direction!==0)
        play.textContent=direction!==0?(play.dataset.pauseLabel??'Pause'):(play.dataset.playLabel??'Play')
      }
      section.dataset.playing=String(direction!==0)
      diagAt=now
      diagStart=now
      diagCount=0
    }
    function schedule(){
      if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
    }
    function showRenderingSettings(){
      const panel=debug.current
      const qualityControl=panel?.querySelector<HTMLSelectElement>('[data-quality]')
      const pointControl=panel?.querySelector<HTMLInputElement>('[data-density="points"]')
      const fragmentControl=panel?.querySelector<HTMLInputElement>('[data-density="fragments"]')
      if(qualityControl)qualityControl.value=quality
      if(pointControl)pointControl.value=String(Math.round(points*100))
      if(fragmentControl)fragmentControl.value=String(Math.round(fragments*100))
    }
    function tick(now:number){
      frame=0
      const delta=lastTime?Math.min(100,now-lastTime):16.67
      lastTime=now
      if(direction){
        p=clamp(p+direction*delta/(duration*1000))
        target=p
        setScroll(p)
        if(p===0||p===1) direction=0
      } else {
        p+=(target-p)*(1-Math.exp(-delta/72))
        if(Math.abs(target-p)<.00013)p=target
      }
      writeScene()
      slowTime=engine&&delta>54?slowTime+delta:Math.max(0,slowTime-delta*1.8)
      if(slowTime>2300) {
        slowTime=0
        if(quality==='low'){failure.current();return}
        quality='low'
        points=Math.min(points,.59)
        fragments=Math.min(fragments,.58)
        engine?.quality(quality)
        showRenderingSettings()
      }
      diagCount++
      const complete=direction===0&&p===target
      showDiagnostics(now,complete)
      if(!complete)schedule()
      else {lastTime=0;persist()}
    }
    function seek(next:number){
      direction=0
      p=target=clamp(next)
      setScroll(p)
      persist()
      writeScene()
      showDiagnostics(performance.now(),true)
    }
    function play(next:-1|0|1){
      if(next===1&&p>=1)seek(0)
      if(next===-1&&p<=0)seek(1)
      direction=next
      lastTime=0
      if(!next)persist()
      showDiagnostics(performance.now(),true)
      if(next)schedule()
    }
    function onScroll(){
      if(direction)return
      const next=position()
      if(Math.abs(next-target)<1/distance())return
      target=next
      schedule()
    }
    function interrupt(){
      if(!direction)return
      direction=0
      target=position()
      showDiagnostics(performance.now(),true)
      schedule()
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      section.dataset.inView=String(visible)
      if(!visible) {
        direction=0
        if(frame)cancelAnimationFrame(frame)
        frame=0
        lastTime=0
        if(!nativeScroll){
          p=target=position()
          writeScene()
          persist()
        }
      } else {
        target=position()
        writeScene()
        schedule()
      }
    })
    observer.observe(surface)
    const pauseHidden=()=>{
      if(document.hidden){persist();interrupt();lastTime=0}
      else schedule()
    }
    const contextLost=(event:Event)=>{event.preventDefault(); if(!disposed)failure.current()}
    surface.addEventListener('webglcontextlost',contextLost)
    document.addEventListener('visibilitychange',pauseHidden)
    window.addEventListener('scroll',onScroll,{passive:true})
    window.addEventListener('wheel',interrupt,{passive:true})
    window.addEventListener('touchstart',interrupt,{passive:true})
    window.addEventListener('pagehide',persist)
    if(nativeScroll)p=target=position()
    else setScroll(start.p,start.after)
    writeScene()
    showRenderingSettings()
    controls.current={
      seek,play,
      quality(q){quality=q;engine?.quality(q);writeScene();showDiagnostics(performance.now(),true)},
      density(a,b){points=a;fragments=b;writeScene();showDiagnostics(performance.now(),true)},
    }
    redraw.current=()=>{
      engine?.theme(activeTheme.current)
      writeScene()
      showDiagnostics(performance.now(),true)
    }
    Promise.all([import('../../animation-lab/src/stage'),options?.loadScene() ?? import('./sequence').then(module=>module.sequence)])
      .then(([module,scene])=>disposed?undefined:module.stage(surface,scene,()=>{
        writeScene()
        showDiagnostics(performance.now(),true)
      }))
      .then(instance=>{
        if(!instance)return
        if(disposed){instance.dispose();return}
        engine=instance
        engine.quality(quality)
        engine.theme(activeTheme.current)
        writeScene()
        setReady(true)
        showDiagnostics(performance.now(),true)
      }).catch((reason:unknown)=>{
        if(disposed)return
        console.error('SITAS continuous experience:',reason)
        failure.current()
      })
    return ()=>{
      disposed=true
      cancelAnimationFrame(frame)
      observer.disconnect()
      surface.removeEventListener('webglcontextlost',contextLost)
      document.removeEventListener('visibilitychange',pauseHidden)
      window.removeEventListener('scroll',onScroll)
      window.removeEventListener('wheel',interrupt)
      window.removeEventListener('touchstart',interrupt)
      window.removeEventListener('pagehide',persist)
      if(!nativeScroll)history.scrollRestoration=before
      engine?.dispose()
      redraw.current=()=>{}
    }
  },[enabled,options])

  return {track,canvas,debug,controls,ready}
}
