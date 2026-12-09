import { stable, terminalColumns, terminalGlyph, terminalGlyphs, terminalInk, terminalRows, terminalRuleY, terminalX, terminalY } from '../../../demos/animation-lab/src/terminalGrid'
import { ease, framing } from '../../../demos/introduce-experience/src/timeline'
import type { Theme } from '../../context/SiteContext'

type Point = {x:number; y:number}
export type TerminalGuide = {
  left:number
  right:number
  top:number
  bottom:number
  stageHeight:number
  sources:readonly [Point,Point,Point]
}

const cameraRadius = 1.25*Math.hypot(...framing.offset)
const fieldHeight = 2*Math.tan(framing.fov*Math.PI/360)*cameraRadius
const count = terminalColumns*terminalRows
const lerp = (from:number,to:number,p:number) => from+(to-from)*p

function colour(from:string,to:string,progress:number) {
  const fromRGB=Number.parseInt(from.slice(1),16), toRGB=Number.parseInt(to.slice(1),16)
  const channel = (shift:number) => Math.round(lerp((fromRGB>>shift)&255,(toRGB>>shift)&255,progress))
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

export function watchTerminal(canvas: HTMLCanvasElement, draw: () => void) {
  const observer=new ResizeObserver(draw)
  observer.observe(canvas)
  let active=true
  // The grid is available while the existing website font finishes loading.
  void document.fonts.ready.then(() => { if(active)draw() })
  draw()
  return () => {active=false;observer.disconnect()}
}

// Both canvases use the original WebGL field's NDC coordinates and glyph indices.
export function paintTerminal(canvas:HTMLCanvasElement, theme:Theme, progress=1, guide?:TerminalGuide) {
  const width=canvas.clientWidth, height=canvas.clientHeight
  if(!width||!height)return
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const ratio=Math.min(devicePixelRatio||1,1.5)
  const bitmapWidth=Math.round(width*ratio), bitmapHeight=Math.round(height*ratio)
  if(canvas.width!==bitmapWidth||canvas.height!==bitmapHeight){canvas.width=bitmapWidth;canvas.height=bitmapHeight}
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,width,height)

  const tone=ease(progress,.12,.96)
  const ink=terminalInk[theme]
  const fieldFraction=ease(progress,0,.95)
  const stageHeight=guide?.stageHeight??height
  ctx.strokeStyle=colour('#a0a99c',ink.rule,tone)
  ctx.lineWidth=1
  for(let row=0;row<terminalRows;row++) {
    const top=row>=terminalRows/2
    const root=top?terminalRows-1:0
    const tier=Math.abs(root-row)
    const f=guide?ease(progress,tier*.028,.86+tier*.014):1
    if(row!==root&&f===0)continue
    const sourceY=guide?(top?guide.top:guide.bottom):0
    const y=lerp(sourceY,(1-terminalRuleY(row))*stageHeight/2,f)
    const left=lerp(guide?.left??0,0,f)
    const right=lerp(guide?.right??width,width,f)
    ctx.globalAlpha=lerp(.67,.246,fieldFraction)*(row===root?1:ease(f,0,.42))
    ctx.beginPath()
    ctx.moveTo(left,y)
    ctx.lineTo(right,y)
    ctx.stroke()
    if(row===root&&guide&&progress<.86){
      ctx.globalAlpha*=1-ease(progress,.32,.86)
      ctx.beginPath()
      for(let tick=0;tick<=2;tick++){
        const x=lerp(left,right,tick/2)
        ctx.moveTo(x,y-4.5)
        ctx.lineTo(x,y+4.5)
      }
      ctx.stroke()
    }
  }

  const fontSize=.05*stageHeight/(fieldHeight*Math.max(1,.9*stageHeight/width))*22/42
  ctx.font=`500 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`
  ctx.fillStyle=colour('#ffffff',ink.glyph,tone)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(let index=0;index<count;index++) {
    const noise=stable(index+7000)
    const arrival=guide?ease(progress,.063+noise*.44,.88+noise*.11):1
    if(arrival===0)continue
    const x=(1+terminalX(index))*width/2
    const y=(1-terminalY(index))*stageHeight/2
    const source=guide?.sources[x<width*.39?0:x<width*.63?1:2]
    const sx=source?source.x+(stable(index+1203)-.5)*width*.115:x
    const sy=source?source.y+(stable(index+673)-.5)*height*.18:y
    const bend=guide?Math.sin(arrival*Math.PI)*(stable(index+987)-.53)*height*.135:0
    ctx.globalAlpha=(.47+noise*.39)*ease(arrival,0,.53)
    ctx.fillText(terminalGlyphs[terminalGlyph(index)],lerp(sx,x,arrival),lerp(sy,y,arrival)+bend)
  }
  ctx.globalAlpha=1
}
