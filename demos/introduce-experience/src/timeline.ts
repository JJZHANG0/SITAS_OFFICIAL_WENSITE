export type Lang = 'en' | 'zh'

export const scenes = [
  {start:0, end:.10, code:'origin', en:'Digital Origin', zh:'数字起源'},
  {start:.10, end:.30, code:'materialization', en:'Digital Materialization', zh:'数字凝聚'},
  {start:.30, end:.50, code:'assembly', en:'Precision Assembly', zh:'精密组装'},
  {start:.50, end:.63, code:'white', en:'White Basic Reveal', zh:'白色 Basic 亮相'},
  {start:.63, end:.83, code:'fragment', en:'Fragment Transformation', zh:'碎片重构'},
  {start:.83, end:1, code:'pro', en:'SITAS Pro Reveal', zh:'SITAS Pro 亮相'},
] as const
export const boundaries = scenes.slice(1).map(({start})=>start)
export const duration = 29
export const bounds = {
  origin: [0,.10],
  assembly: [.34,.47],
  framing: [.441,.50],
  whiteDetail: [.505,.53,.586,.624],
} as const
export const dataTime=[[.10,0],[.15,.29],[.22,.64],[.30,1]] as const
export const fragmentTime=[[.63,0],[.67,.29],[.72,.52],[.76,.73],[.80,.971],[.83,1]] as const
export const proTime=[[.83,.19],[.87,.42],[.92,.75],[.96,1],[1,1]] as const
export const framing = {
  exploded: [-.09,.81,.55] as const,
  assembled: [0,.56,0] as const,
  offset: [-1.96,.84,2.69] as const,
  fov: 29,
}
export const clamp = (p:number) => Math.min(1,Math.max(0,p))
export const portion = (p:number,a:number,b:number) => clamp((p-a)/(b-a))
export function ease(p:number,a:number,b:number){
  const t=portion(p,a,b)
  return t*t*(3-2*t)
}
export function indexAt(p:number){
  return Math.max(0,scenes.findLastIndex(s=>p>=s.start))
}
export function remap(p:number,knots: ReadonlyArray<readonly [number,number]>) {
  const i=knots.findIndex(([limit])=>p<=limit)
  if(i===0)return knots[0][1]
  if(i<0)return knots[knots.length-1][1]
  const [start,from]=knots[i-1]
  const [end,to]=knots[i]
  return from+(to-from)*portion(p,start,end)
}

export function overlayWeights(p:number) {
  const whileIn=(a:number,b:number,c:number,d:number)=>ease(p,a,b)*(1-ease(p,c,d))
  return {
    brand: 1-ease(p,.060,.101),
    material: whileIn(.126,.164,.265,.302),
    assembly: whileIn(.302,.332,.463,.500),
    white: whileIn(.487,.523,.604,.644),
    black: whileIn(.795,.812,.850,.884),
    pro: ease(p,.916,.952),
  }
}
