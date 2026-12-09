import type { ComponentType } from 'react'

type Props = {
  frontImage: string
  frontLabel?: string
  backImage: string
  bandImage: string
  bandText?: string
  flipped: boolean
  onFlip: () => void
  onReady: () => void
  onUnavailable: () => void
  cardColor?: string
  cornerRadius?: number
  finish?: 'matte' | 'glossy'
  size?: number
  strapColor?: string
  strapLength?: number
  strapWidth?: number
  damping?: number
  elasticity?: number
  breeze?: number
  intro?: boolean
}

declare const Lanyard: ComponentType<Props>
export default Lanyard
