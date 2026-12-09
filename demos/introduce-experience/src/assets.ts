import { urls } from '../../animation-lab/src/sceneAssets'
import { productArtwork } from '../../../src/components/home-experience/artwork'

export const studioProAsset = new URL('../assets/pro-studio.glb', import.meta.url).href

export const introduceAssets = {
  assembly: urls.assembly,
  samples: urls.samples,
  fragments: urls.fragments,
  vertices: urls.vertices,
  pro: new URL('../assets/pro-variants.glb', import.meta.url).href,
}

const transfers = new Map<string, Promise<Blob>>()

export function introduceAsset(url: string): Promise<Blob> {
  const existing = transfers.get(url)
  if (existing) return existing

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 10_000)
  const request = fetch(url, { signal: controller.signal }).then(response => {
    if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status})`)
    return response.blob()
  }).catch((error: unknown) => {
    transfers.delete(url)
    throw error
  }).finally(() => window.clearTimeout(timeout))
  transfers.set(url, request)
  return request
}

export function preloadIntroduceAssets() {
  const images = [productArtwork.white.image.src, productArtwork.ivory.image.src].map(src => {
    const image = new Image()
    image.src = src
    return image.decode()
  })
  return Promise.allSettled([
    ...[introduceAssets.assembly, introduceAssets.samples, studioProAsset].map(introduceAsset),
    ...images,
  ])
}
