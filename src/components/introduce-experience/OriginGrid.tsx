import { useLayoutEffect, useRef } from 'react'
import type { Theme } from '../../context/SiteContext'
import { paintTerminal, watchTerminal } from './terminalCanvas'

export function OriginGrid({theme}:{theme:Theme}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const canvas=ref.current
    if(!canvas)return
    return watchTerminal(canvas,()=>paintTerminal(canvas,theme))
  },[theme])
  return <canvas className="phase04-origin-grid" ref={ref} aria-hidden="true" />
}
