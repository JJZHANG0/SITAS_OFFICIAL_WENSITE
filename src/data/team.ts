export type TeamMember = {
  id: string
  photo: string
  nameEn: string
  nameZh?: string
  titleEn?: string
  titleZh?: string
  bioEn?: string
  bioZh?: string
}

export const team: TeamMember[] = [
  {
    id: 'rachel', photo: '/team/badges/rachel.webp', nameEn: 'Rachel',
    titleEn: 'Team Leader & Business Lead', titleZh: '队长兼商业负责人',
  },
  { id: 'brayden', photo: '/team/badges/brayden.webp', nameEn: 'Brayden', titleEn: 'Chief Technology Officer' },
  {
    id: 'isabella', photo: '/team/badges/isabella.webp', nameEn: 'Isabella',
    titleEn: 'Hardware Prototyping & Client Development', titleZh: '硬件原型与客户端开发',
  },
  {
    id: 'leon', photo: '/team/badges/leon.webp', nameEn: 'Leon',
    titleEn: 'Embedded Systems & Hardware Integration', titleZh: '嵌入式系统与硬件集成',
  },
  {
    id: 'teresa', photo: '/team/badges/teresa.webp', nameEn: 'Teresa',
    titleEn: 'Product Development & UI Design', titleZh: '产品开发与 UI 设计',
  },
]
