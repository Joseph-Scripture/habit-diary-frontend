export default function Button({
  type = 'button',
  variant = 'primary',
  loading = false,
  loadingText,
  children,
  icon,
  className = '',
  ...props
}) {
  const cls = ['btn', `btn-${variant}`, className].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} disabled={loading || props.disabled} aria-busy={loading || undefined} {...props}>
      {loading ? (
        <>
          <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
          <span>{loadingText || children}</span>
        </>
      ) : (
        <>
          {icon ? <i className={`fa-solid ${icon}`} aria-hidden="true" /> : null}
          <span>{children}</span>
        </>
      )}
    </button>
  )
}
