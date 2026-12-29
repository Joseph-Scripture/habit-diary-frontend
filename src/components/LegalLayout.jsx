import { Link } from 'react-router-dom'
import LanguageToggle from './LanguageToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'

const EMAIL_SPLIT = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g
const EMAIL_EXACT = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/

function linkifyEmails(text) {
  const parts = String(text).split(EMAIL_SPLIT)
  return parts.map((part, index) => {
    if (!part) return null
    if (EMAIL_EXACT.test(part)) {
      return (
        <a key={`${part}-${index}`} className="legal-inline-link" href={`mailto:${part}`}>
          {part}
        </a>
      )
    }
    return <span key={index}>{part}</span>
  })
}

export default function LegalLayout({ kind, document }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const backTo = user ? '/' : '/login'
  const backLabel = user ? t('legalBackToApp') : t('legalSignIn')
  const otherKind = kind === 'terms' ? 'privacy' : 'terms'
  const otherLabel = otherKind === 'terms' ? t('legalTermsLink') : t('legalPrivacyLink')
  const otherPath = otherKind === 'terms' ? '/terms' : '/privacy'

  return (
    <div className="legal-shell">
      <header className="legal-header">
        <div className="legal-header-inner">
          <Link to={backTo} className="legal-brand" aria-label={t('brand')}>
            <span className="brand-mark" aria-hidden="true">
              <i className="fa-solid fa-chart-simple" />
            </span>
            <span className="brand-name">{t('brand')}</span>
          </Link>
          <nav className="legal-nav" aria-label={t('legalNavLabel')}>
            <Link
              to="/terms"
              className={`legal-nav-link ${kind === 'terms' ? 'is-active' : ''}`}
              aria-current={kind === 'terms' ? 'page' : undefined}
            >
              {t('legalTermsLink')}
            </Link>
            <Link
              to="/privacy"
              className={`legal-nav-link ${kind === 'privacy' ? 'is-active' : ''}`}
              aria-current={kind === 'privacy' ? 'page' : undefined}
            >
              {t('legalPrivacyLink')}
            </Link>
            <LanguageToggle />
          </nav>
        </div>
      </header>

      <main className="legal-main" id="main-content">
        <div className="legal-card">
          <div className="legal-head">
            <p className="legal-eyebrow">
              <i className="fa-solid fa-shield-halved" aria-hidden="true" /> {t('brand')}
            </p>
            <h1>{document.title}</h1>
            <p className="legal-updated">{document.updated}</p>
          </div>

          <p className="legal-intro">{linkifyEmails(document.intro)}</p>

          <div className="legal-layout">
            <nav className="legal-toc" aria-label={t('legalTocLabel')}>
              <p className="legal-toc-title">{t('legalTocLabel')}</p>
              <ul>
                {document.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <article className="legal-body">
              {document.sections.map((section) => (
                <section key={section.id} id={section.id} className="legal-section">
                  <h2>{section.title}</h2>
                  {(section.paragraphs || []).map((paragraph, index) => (
                    <p key={index}>{linkifyEmails(paragraph)}</p>
                  ))}
                  {section.bullets?.length ? (
                    <ul className="legal-bullets">
                      {section.bullets.map((item, index) => (
                        <li key={index}>{linkifyEmails(item)}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </article>
          </div>

          <footer className="legal-card-footer">
            <Link className="btn btn-secondary btn-sm" to={backTo}>
              <i className="fa-solid fa-arrow-left" aria-hidden="true" />
              {backLabel}
            </Link>
            <Link className="text-link" to={otherPath}>
              {otherLabel}
              <i className="fa-solid fa-arrow-right" aria-hidden="true" style={{ marginLeft: 6 }} />
            </Link>
          </footer>
        </div>
      </main>

      <footer className="legal-footer">
        <p>{t('legalFooterNote')}</p>
      </footer>
    </div>
  )
}
