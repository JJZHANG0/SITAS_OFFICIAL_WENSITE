// Bounds in pixels of each transparent product inside the supplied pair PNGs.
// The central divider falls outside all four crops.
const basic = {
  src: new URL('./assets/sitas-basic.png', import.meta.url).href,
  width: 2088,
  height: 1042,
}
const pro = {
  src: new URL('./assets/sitas-pro.png', import.meta.url).href,
  width: 2088,
  height: 1024,
}

type PixelBounds = readonly [left: number, top: number, right: number, bottom: number]
type Artwork = {
  image: typeof basic
  crop: PixelBounds
  tick?: PixelBounds
  signed?: PixelBounds
}

export const productArtwork = {
  white: { image: basic, crop: [302, 85, 749, 924] },
  black: { image: basic, crop: [1346, 86, 1794, 919] },
  ivory: {
    image: pro, crop: [168, 116, 593, 843],
    tick: [353, 262, 388, 295], signed: [398, 253, 493, 286],
  },
  graphite: {
    image: pro, crop: [1212, 116, 1639, 842],
    tick: [1398, 263, 1434, 295], signed: [1448, 253, 1540, 287],
  },
} satisfies Record<string, Artwork>

export type ProductArtwork = Artwork
