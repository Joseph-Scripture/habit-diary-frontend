export default function EmptyState({ icon = 'fa-inbox', title, body, action, className = '' }) {
  return (
    <div className={`card empty-state ${className}`}>
      <div className="empty-state-icon" aria-hidden="true">
        <i className={`fa-solid ${icon}`} />
      </div>
      {title ? <h3>{title}</h3> : null}
      {body ? <p>{body}</p> : null}
      {action}
    </div>
  )
}
