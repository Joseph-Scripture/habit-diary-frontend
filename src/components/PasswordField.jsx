import { useCallback, useEffect, useRef, useState } from 'react'
import TextField from './TextField.jsx'
import { useI18n } from '../lib/i18n.jsx'

export default function PasswordField({ label, error, inputRef: externalRef, ...props }) {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  const innerRef = useRef(null)

  const setRefs = useCallback(
    (node) => {
      innerRef.current = node
      if (typeof externalRef === 'function') externalRef(node)
    },
    [externalRef],
  )

  useEffect(() => {
    if (!externalRef || typeof externalRef === 'function') return undefined
    // oxlint-disable-next-line react/immutability -- sync forwarded object ref with the internal input node
    externalRef.current = innerRef.current
    return () => {
      // oxlint-disable-next-line react/immutability -- clear forwarded object ref on unmount
      externalRef.current = null
    }
  }, [externalRef])

  const handleToggle = () => {
    const el = innerRef.current
    // Keep any browser-autofilled password before changing input type; otherwise
    // the controlled input re-render would clear it.
    if (props.onChange && el && el.value !== props.value) {
      props.onChange({ target: { value: el.value, name: props.name } })
    }
    setVisible((v) => !v)
  }

  return (
    <TextField
      {...props}
      label={label}
      error={error}
      inputRef={setRefs}
      icon="fa-lock"
      type={visible ? 'text' : 'password'}
      suffix={
        <button
          type="button"
          className="input-action"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleToggle}
          aria-label={visible ? t('hidePassword') : t('showPassword')}
          aria-pressed={visible}
          title={visible ? t('hidePassword') : t('showPassword')}
        >
          <i className={`fa-solid ${visible ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
        </button>
      }
    />
  )
}
