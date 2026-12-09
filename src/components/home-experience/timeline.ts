import { dataTime, ease, overlayWeights, portion, remap, scenes } from '../../../demos/introduce-experience/src/timeline'

export const homeProductVersion = 'Home-products-preview.1'
export const homeTimelineStart = dataTime[0][0]
export const homeScrollScale = 1 - homeTimelineStart
export const productStart = .50

// Product timings start after the original materialization and assembly.
export const productTiming = {
  black: [.15, .30],
  basicHold: [.30, .45],
  release: [.45, .80],
  transfer: [.54, .83],
  assemble: [.58, .86],
  glass: [.85, .94],
  tick: [.86, .909],
  signed: [.895, .935],
  proHold: [.92, 1],
} as const

export function homeTimelineProgress(scrollProgress: number) {
  return homeTimelineStart + homeScrollScale * scrollProgress
}

export function productProgress(progress: number) {
  return portion(progress, productStart, 1)
}

const introduceProductTiming = [
  [productStart, 0],
  [scenes[4].start, productTiming.black[0]],
  [.72, productTiming.black[1]],
  [scenes[5].start, productTiming.release[0]],
  [.96, productTiming.glass[1]],
  [1, 1],
] as const

export function introduceProductProgress(progress: number) {
  return remap(progress, introduceProductTiming)
}

export function introduceOverlayWeights(progress: number) {
  const q = introduceProductProgress(progress)
  const pair = ease(q, .25, .31)
  return {
    ...overlayWeights(progress),
    white: ease(progress, .487, .523) * (1 - ease(q, .48, .68)),
    single: 1 - pair,
    pair,
    pro: ease(q, .68, .89),
  }
}

export function homeOverlayWeights(scrollProgress: number) {
  const progress = homeTimelineProgress(scrollProgress)
  const q = productProgress(progress)
  const early = overlayWeights(progress)
  const pair = ease(q, .26, .31)
  return {
    brand: early.brand,
    material: 1 - ease(progress, .265, .302),
    assembly: early.assembly,
    basic: ease(progress, .485, .523) * (1 - ease(q, .49, .69)),
    single: 1 - pair,
    pair,
    basicLink: ease(q, productTiming.basicHold[0], .33) * (1 - ease(q, .445, .50)),
    pro: ease(q, .68, .89),
    proLink: ease(q, productTiming.proHold[0], .95),
  }
}
