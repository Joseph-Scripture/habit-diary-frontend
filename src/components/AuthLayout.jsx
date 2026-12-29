import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import LanguageToggle from './LanguageToggle.jsx'
import ShimmerBar from './ShimmerBar.jsx'

export default function AuthLayout({ children, busy = false }) {
  const { t } = useI18n()

  return (
    <div className="auth-shell">
      <aside className="auth-hero" aria-label={t('brand')}>
        <div className="auth-hero-glow auth-hero-glow-one" aria-hidden="true" />
        <div className="auth-hero-glow auth-hero-glow-two" aria-hidden="true" />
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <span className="brand-name">{t('brand')}</span>
        </div>
        <div className="auth-hero-copy">
          <p className="auth-hero-eyebrow">
            <i className="fa-regular fa-calendar-check" aria-hidden="true" /> {t('brandTagline')}
          </p>
          <h2>{t('brandCopy')}</h2>
          <ul className="auth-feature-list">
            <li>
              <span className="feature-icon" aria-hidden="true">
                <i className="fa-solid fa-bullseye" />
              </span>
              {t('featureGoals')}
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">
                <i className="fa-solid fa-circle-check" />
              </span>
              {t('featureHabits')}
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">
                <i className="fa-solid fa-lock" />
              </span>
              {t('featureJournal')}
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">
                <i className="fa-solid fa-wand-magic-sparkles" />
              </span>
              {t('featureAi')}
            </li>
          </ul>
        </div>
        <p className="auth-hero-footer">
          <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t('footerPrivacy')}
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-mobile-bar">
          <div className="auth-brand auth-brand-mobile">
            <span className="brand-mark" aria-hidden="true">
              <i className="fa-solid fa-chart-simple" />
            </span>
            <span className="brand-name">{t('brand')}</span>
          </div>
          <LanguageToggle />
        </div>

        <div className="auth-topbar">
          <LanguageToggle />
        </div>

        <div className="auth-card-wrap">
          <div className={`auth-card ${busy ? 'is-busy' : ''}`} aria-busy={busy || undefined}>
            <ShimmerBar active={busy} />
            {children}
          </div>
          <p className="auth-privacy">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t('footerPrivacy')}
          </p>
          <nav className="auth-legal-links" aria-label={t('legalNavLabel')}>
            <Link to="/terms">{t('legalTermsLink')}</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacy">{t('legalPrivacyLink')}</Link>
          </nav>
        </div>
      </main>
    </div>
  )
}
