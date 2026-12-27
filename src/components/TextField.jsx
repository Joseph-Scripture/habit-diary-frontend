import { useId } from 'react'

export default function TextField({
  label,
  error,
  hint,
  icon,
  suffix,
  id,
  className = '',
  inputRef,
  required,
  optionalLabel,
  onChange,
  onFocus,
  onAnimationStart,
  ...inputProps
}) {
  const autoId = useId()
  const fieldId = id || autoId
  const errorId = `${fieldId}-error`
  const hintId = `${fieldId}-hint`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined
  const controlledValue = inputProps.value

  // Browser password managers / autofill can update the DOM without firing a
  // React input event, leaving parent state stale. Sync the real DOM value
  // back before any re-render can overwrite it.
  const syncFromDom = (el) => {
    if (!onChange || !el) return
    if (controlledValue === undefined || el.value !== controlledValue) {
      onChange({ target: { value: el.value, name: inputProps.name } })
    }
  }

  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={fieldId} className="field-label">
        <span>{label}</span>
        {optionalLabel ? <span className="field-optional">{optionalLabel}</span> : null}
      </label>
      <div className="input-shell">
        <input
          id={fieldId}
          ref={inputRef}
          className={`input${icon ? ' has-icon' : ''}${suffix ? ' has-suffix' : ''}`}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          {...inputProps}
          onChange={onChange}
          onFocus={(event) => {
            syncFromDom(event.target)
            onFocus?.(event)
          }}
          onAnimationStart={(event) => {
            if (event.animationName === 'autofillSync') syncFromDom(event.target)
            onAnimationStart?.(event)
          }}
        />
        {icon ? <i className={`fa-solid ${icon} input-icon`} aria-hidden="true" /> : null}
        {suffix}
      </div>
      {hint && !error ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
