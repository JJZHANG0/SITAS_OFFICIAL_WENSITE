import { useEffect, useRef, useState } from 'react'
import { useSite } from '../../../src/context/SiteContext'
import { clamp, ramp, stage, type Demo, type Metrics, type Quality } from './stage'
import './style.css'

const demos = {
  a: {
    name: 'Digital Materialization', short: 'Materialization', density: 'Data points',
    duration: 12, elements: 1792, stages: [
      [0,'Capture data'], [.13,'Data routing'], [.45,'Surface formation'], [.90,'Assembly handoff'],
    ],
  },
  b: {
    name: 'Fragment Transformation', short: 'Fragmentation', density: 'Moving fragments',
    duration: 12, elements: 211, stages: [
      [0,'White edition'], [.15,'Surface separation'], [.42,'Suspended fragments'], [.64,'Black reconstruction'],
    ],
  },
  c: {
    name: 'Introducing SITAS Pro', short: 'Pro reveal', density: 'Flow strands',
    duration: 13, elements: 55, stages: [
      [0,'Basic black edition'], [.19,'Basic exit'], [.34,'Pro reveal'], [.74,'Dual presentation'],
    ],
  },
} as const
const params = new URLSearchParams(location.search)
const selected = params.get('demo')
const demo: Demo = selected === 'b' || selected === 'c' ? selected : 'a'
const spec = demos[demo]
const initialProgress = clamp(Number(params.get('progress') ?? 0) || 0)
type Engine = Awaited<ReturnType<typeof stage>>
type Stats = Metrics & {fps: number | null}

const percent = (p:number) => Math.round(p*100)
const logo = `${import.meta.env.BASE_URL}sitas-logo-transparent.png`

export function Lab() {
  const {theme,setTheme}=useSite()
  const [ready,setReady]=useState(false)
  const [error,setError]=useState('')
  const [progress,setProgress]=useState(initialProgress)
  const [playing,setPlaying]=useState(false)
  const [density,setDensity]=useState(100)
  const [quality,setQuality]=useState<Quality>('balanced')
  const [stats,setStats]=useState<Stats>()
  const canvas=useRef<HTMLCanvasElement>(null)
  const track=useRef<HTMLElement>(null)
  const engine=useRef<Engine>(null)
  const clock=useRef({progress:initialProgress,density:1,theme,quality,playing:false,
    frame:0,lastTick:0,lastStats:0,frames:0,elapsed:0,renderStats:undefined as Stats|undefined})
  const callbacks=useRef<{draw:()=>void; seek:(p:number)=>void; play:(on:boolean)=>void}>({
    draw:()=>{}, seek:()=>{}, play:()=>{},
  })

  useEffect(() => {
    const target=canvas.current
    const scrollTrack=track.current
    if(!target||!scrollTrack) return
    let disposed=false
    const state=clock.current
    const maxScroll=()=>Math.max(1,scrollTrack.offsetHeight-window.innerHeight)
    const offset=()=>window.scrollY+scrollTrack.getBoundingClientRect().top
    const update=(next:number)=>{state.progress=clamp(next);setProgress(state.progress)}
    function draw(now=performance.now(),immediate=false) {
      if (!engine.current) return
      const metric=engine.current.draw(state.progress,state.density)
      if (!immediate && now-state.lastStats<420 && state.renderStats) return
      const fps=state.frames&&state.elapsed?Math.round(state.frames*1000/state.elapsed):null
      state.renderStats={...metric,fps:state.playing?fps:state.renderStats?.fps??null}
      state.lastStats=now
      state.frames=0
      state.elapsed=0
      setStats(state.renderStats)
    }
    function syncScroll() {
      window.scrollTo({top:offset()+maxScroll()*state.progress,behavior:'instant'})
    }
    function play(on:boolean) {
      cancelAnimationFrame(state.frame)
      if(on&&state.progress>=1){update(0);syncScroll()}
      state.playing=on
      setPlaying(on)
      state.frames=0
      state.elapsed=0
      state.lastTick=0
      if(on) state.frame=requestAnimationFrame(tick)
    }
    function tick(now:number) {
      if(!state.playing) return
      if(state.lastTick) {
        const dt=now-state.lastTick
        state.frames++
        state.elapsed+=dt
        update(state.progress+Math.min(dt,150)/(spec.duration*1000))
      }
      state.lastTick=now
      syncScroll()
      draw(now)
      if(state.progress>=1){play(false);return}
      state.frame=requestAnimationFrame(tick)
    }
    function seek(value:number) {
      play(false)
      update(value)
      syncScroll()
      draw(performance.now(),true)
    }
    function onScroll() {
      if(state.playing||!engine.current) return
      const value=clamp((window.scrollY-offset())/maxScroll())
      if(Math.abs(value-state.progress)<1/maxScroll()) return
      update(value)
      cancelAnimationFrame(state.frame)
      state.frame=requestAnimationFrame(draw)
    }
    const interrupt=()=>{if(state.playing)play(false)}
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    callbacks.current={draw:()=>draw(performance.now(),true),seek,play}
    if ('scrollRestoration' in history) history.scrollRestoration='manual'
    window.addEventListener('scroll',onScroll,{passive:true})
    window.addEventListener('wheel',interrupt,{passive:true})
    target.addEventListener('touchstart',interrupt,{passive:true})
    reduced.addEventListener('change',interrupt)
    stage(target,demo,()=>{syncScroll();draw()}).then(renderer=>{
      if(disposed){renderer.dispose();return}
      engine.current=renderer
      renderer.quality(state.quality)
      renderer.theme(state.theme)
      syncScroll()
      draw()
      setReady(true)
    }).catch((reason:unknown)=>{
      if(!disposed)setError(reason instanceof Error?reason.message:String(reason))
    })
    return ()=>{
      disposed=true
      cancelAnimationFrame(state.frame)
      window.removeEventListener('scroll',onScroll)
      window.removeEventListener('wheel',interrupt)
      target.removeEventListener('touchstart',interrupt)
      reduced.removeEventListener('change',interrupt)
      engine.current?.dispose()
      engine.current=null
    }
  },[])

  useEffect(()=>{
    clock.current.theme=theme
    engine.current?.theme(theme)
    callbacks.current.draw()
  },[theme])
  useEffect(()=>{
    clock.current.density=density/100
    callbacks.current.draw()
  },[density])
  useEffect(()=>{
    clock.current.quality=quality
    engine.current?.quality(quality)
    callbacks.current.draw()
  },[quality])

  const step=spec.stages.findLastIndex(([at])=>progress+1e-6>=at)
  const copyOpacity=demo==='c'?ramp(.74,.96,progress):0
  return (
    <main ref={track} className="track" data-demo={demo} data-ready={ready} data-progress={progress.toFixed(5)}>
      <div className="viewport">
        <header className="lab-header">
          <a className="lab-brand" href="/" aria-label="SITAS Home">
            <img src={logo} alt="" />
            <strong>SITAS</strong>
            <span>Animation Lab</span>
          </a>
          <nav className="demo-nav" aria-label="Animation demos">
            {(['a','b','c'] as const).map(id=>(
              <a key={id} href={`?demo=${id}`} aria-current={demo===id?'page':undefined}>
                <span>{id.toUpperCase()}</span> {demos[id].short}
              </a>
            ))}
          </nav>
          <button className="theme" type="button" onClick={()=>setTheme(theme==='light'?'dark':'light')}>
            {theme==='light'?'Dark mode':'Light mode'}
          </button>
        </header>

        <section className="lab-stage" aria-label={spec.name}>
          <canvas ref={canvas} aria-hidden="true" />
          <div className="stage-meta">
            <span className="stage-count">0{step+1} / 04</span>
            <span>{spec.stages[step]?.[1]}</span>
          </div>
          {demo==='c' && copyOpacity>0 && (
            <div className="pro-copy" style={{opacity:copyOpacity,transform:`translateY(${10*(1-copyOpacity)}px)`}}
              inert={copyOpacity<.15} aria-hidden={copyOpacity<.15}>
              <div className="pro-class">HIGHER-TIER HARDWARE</div>
              <h2>SITAS PRO</h2>
              <p>A new chapter in trusted scientific imaging.</p>
              <a href="/product/pro">Learn more about SITAS Pro <span aria-hidden="true">→</span></a>
            </div>
          )}
          {(!ready || error) && <div className="loading" role="status">
            {error ? <p>3D preview unavailable. {error}</p> : <p>Preparing the 3D scene…</p>}
          </div>}
        </section>

        <section className="console" aria-label="Developer controls">
          <div className="console-intro">
            <h1>{spec.name}</h1>
            <p>Scroll, scrub or play to inspect each stage.</p>
          </div>
          <div className="timeline">
            <button type="button" disabled={!ready} onClick={()=>callbacks.current.play(!playing)}>
              {playing?'Pause':'Play'}
            </button>
            <button type="button" disabled={!ready} onClick={()=>callbacks.current.seek(0)}>Reset</button>
            <div className="scrub">
              <input type="range" aria-label="Progress" min="0" max="1000" step="1"
                style={{'--fill':`${progress*100}%`} as React.CSSProperties}
                value={Math.round(progress*1000)} disabled={!ready}
                onChange={event=>callbacks.current.seek(Number(event.target.value)/1000)} />
              <output aria-label="Progress percentage">{percent(progress)}%</output>
            </div>
          </div>
          <div className="settings">
            <label>{spec.density}
              <input aria-label={spec.density} type="range" min="25" max="100" step="5" value={density}
                onChange={event=>setDensity(Number(event.target.value))} />
              <output>{Math.round(spec.elements*density/100)}</output>
            </label>
            <label>Quality
              <select aria-label="Rendering quality" value={quality} onChange={event=>setQuality(event.target.value as Quality)}>
                <option value="low">Low</option><option value="balanced">Balanced</option><option value="high">High</option>
              </select>
            </label>
          </div>
          <output className="metrics" aria-label="Render metrics"
            data-fps={stats?.fps ?? ''} data-ms={stats?.cpuMs ?? ''} data-calls={stats?.calls ?? ''}
            data-triangles={stats?.triangles ?? ''} data-pixel-ratio={stats?.pixelRatio ?? ''}>
            <span>{stats?.fps??'—'} fps</span> <span>{stats?.cpuMs.toFixed(1)??'—'} ms CPU</span>
            <span>{stats?.calls??'—'} draws</span> <span>{stats ? Math.round(stats.triangles/100)/10 : '—'}k tris</span>
          </output>
        </section>
      </div>
    </main>
  )
}

