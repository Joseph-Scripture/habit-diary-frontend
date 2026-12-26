const ICONS = {
  error: 'fa-circle-exclamation',
  success: 'fa-circle-check',
  info: 'fa-circle-info',
  warning: 'fa-triangle-exclamation',
}

export default function Alert({ variant = 'error', title, children, className = '', onDismiss, dismissLabel = 'Dismiss' }) {
  const role = variant === 'error' ? 'alert' : 'status'
  const live = variant === 'error' ? 'assertive' : 'polite'
  return (
    <div className={`alert alert-${variant} ${className}`} role={role} aria-live={live}>
      <i className={`fa-solid ${ICONS[variant] || ICONS.info} alert-icon`} aria-hidden="true" />
      <div className="alert-body">
        {title ? <p className="alert-title">{title}</p> : null}
        {children ? <div className="alert-message">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          className="alert-dismiss"
          onClick={onDismiss}
          aria-label={dismissLabel}
          title={dismissLabel}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}
