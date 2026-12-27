import { useI18n } from '../lib/i18n.jsx'
import Button from './Button.jsx'
import Modal from './Modal.jsx'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  loadingText,
  cancelLabel,
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  const { t } = useI18n()

  return (
    <Modal
      title={title}
      onClose={onClose}
      busy={loading}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel || t('cancel')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            loadingText={loadingText}
          >
            {confirmLabel || t('confirm')}
          </Button>
        </>
      }
    >
      <div className={`confirm-copy ${danger ? 'is-danger' : ''}`}>
        {danger ? (
          <span className="confirm-icon" aria-hidden="true">
            <i className="fa-solid fa-triangle-exclamation" />
          </span>
        ) : null}
        <p>{message}</p>
      </div>
    </Modal>
  )
}
