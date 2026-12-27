import { useI18n } from '../lib/i18n.jsx'
import Button from './Button.jsx'

export default function ErrorState({ title, message, onRetry, retryLabel, icon = 'fa-cloud-bolt' }) {
  const { t } = useI18n()
  return (
    <div className="card error-card" role="alert">
      <div className="error-card-icon" aria-hidden="true">
        <i className={`fa-solid ${icon}`} />
      </div>
      <h2>{title || t('errorSummary')}</h2>
      {message ? <p>{message}</p> : null}
      {onRetry ? (
        <Button icon="fa-rotate-right" onClick={onRetry}>
          {retryLabel || t('retry')}
        </Button>
      ) : null}
    </div>
  )
}
