export const verificationSamples = {
  lsb: '/samples/sitas-lsb-sample.png',
  tampered: '/samples/sitas-lsb-sample-tampered.png',
  manifest: '/samples/sitas-sample-micrograph.png',
} as const

type Sample = keyof typeof verificationSamples
const manifestUrl = '/samples/sitas-sample-micrograph.sitas.json'

async function fetchSample(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load verification sample')
  return response
}

export async function loadSampleImage(which: Sample) {
  const url = verificationSamples[which]
  const data = await (await fetchSample(url)).blob()
  return new File([data], url.slice(url.lastIndexOf('/') + 1), { type: 'image/png' })
}

export async function loadSampleManifest() {
  return (await fetchSample(manifestUrl)).text()
}
