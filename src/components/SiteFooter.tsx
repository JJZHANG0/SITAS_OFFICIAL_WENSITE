import { contactEmail, contactMailto } from '../lib/contact'
import { useSite } from '../context/SiteContext'

export function SiteFooter() {
  const { t } = useSite()
  return (
    <footer className="site-footer">
      <span>{t.footerTag}</span>
      <a href={contactMailto}>{contactEmail}</a>
      <small>{t.copyright}</small>
    </footer>
  )
}
