export default function SegmentedControl({ options, value, onChange, label, className = '', size }) {
  return (
    <div
      className={`segmented ${size === 'sm' ? 'segmented-sm' : ''} ${className}`}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            className={`segmented-item ${active ? 'active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange?.(option.value)}
            disabled={option.disabled}
          >
            {option.icon ? <i className={`fa-solid ${option.icon}`} aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
