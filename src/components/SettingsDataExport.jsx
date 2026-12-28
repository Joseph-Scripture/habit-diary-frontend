import { useState } from 'react'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import { ApiError, exportApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { useI18n } from '../lib/i18n.jsx'

export default function SettingsDataExport({ onUnauthorized }) {
  const { t } = useI18n()
  const [busyFormat, setBusyFormat] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const downloadExport = async (format) => {
    if (busyFormat) return
    setBusyFormat(format)
    setError(null)
    setNotice(null)
    try {
      const { blob, filename } = await exportApi.download(format)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename || `habit-diary-export.${format === 'csv' ? 'zip' : 'json'}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice({ key: 'settingsExportReady' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      setError(err)
    } finally {
      setBusyFormat(null)
    }
  }

  return (
    <section className="card settings-section" aria-labelledby="export-heading">
      <div className="card-head">
        <div>
          <h2 id="export-heading">{t('settingsExportTitle')}</h2>
          <p>{t('settingsExportSubtitle')}</p>
        </div>
      </div>

      {notice ? (
        <Alert variant="success" onDismiss={() => setNotice(null)} dismissLabel={t('dismiss')}>
          {t(notice.key)}
        </Alert>
      ) : null}
      {error ? (
        <Alert
          variant="error"
          title={t('settingsExportError')}
          onDismiss={() => setError(null)}
          dismissLabel={t('dismiss')}
        >
          {describeApiError(error, t).banner}
        </Alert>
      ) : null}

      <div className="export-grid">
        <div className="export-option">
          <div className="export-option-copy">
            <strong>{t('settingsExportJson')}</strong>
            <span>{t('settingsExportJsonHint')}</span>
          </div>
          <Button
            variant="secondary"
            className="btn-sm"
            icon="fa-file-code"
            loading={busyFormat === 'json'}
            loadingText={t('settingsExportPreparing')}
            disabled={Boolean(busyFormat)}
            onClick={() => downloadExport('json')}
          >
            {t('settingsExportJson')}
          </Button>
        </div>
        <div className="export-option">
          <div className="export-option-copy">
            <strong>{t('settingsExportCsv')}</strong>
            <span>{t('settingsExportCsvHint')}</span>
          </div>
          <Button
            variant="secondary"
            className="btn-sm"
            icon="fa-file-zipper"
            loading={busyFormat === 'csv'}
            loadingText={t('settingsExportPreparing')}
            disabled={Boolean(busyFormat)}
            onClick={() => downloadExport('csv')}
          >
            {t('settingsExportCsv')}
          </Button>
        </div>
      </div>

      <p className="privacy-note">
        <i className="fa-solid fa-lock" aria-hidden="true" />
        <span>{t('settingsExportPrivacy')}</span>
      </p>
    </section>
  )
}
