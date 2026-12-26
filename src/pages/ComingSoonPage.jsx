import { Link } from 'react-router-dom'
import LanguageToggle from '../components/LanguageToggle.jsx'
import { useI18n } from '../lib/i18n.jsx'

export default function ComingSoonPage({ titleKey, icon = 'fa-compass' }) {
  const { t } = useI18n()
  return (
    <div className="page coming-soon-page">
      <header className="page-topbar">
        <div>
          <h1>{t(titleKey)}</h1>
          <p className="sub">{t('comingSoonBody')}</p>
        </div>
        <div className="top-actions desktop-only">
          <LanguageToggle />
        </div>
      </header>

      <div className="card coming-soon-card">
        <div className="coming-soon-icon" aria-hidden="true">
          <i className={`fa-solid ${icon}`} />
        </div>
        <h2>{t('comingSoonTitle')}</h2>
        <p>{t('comingSoonBody')}</p>
        <Link to="/" className="btn btn-primary">
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          <span>{t('comingSoonBack')}</span>
        </Link>
      </div>
    </div>
  )
}
