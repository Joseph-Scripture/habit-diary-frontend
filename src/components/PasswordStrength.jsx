import { passwordChecks } from '../lib/validation.js'
import { useI18n } from '../lib/i18n.jsx'

const RULE_LABEL_KEYS = {
  length: 'pwRuleLength',
  lower: 'pwRuleLower',
  upper: 'pwRuleUpper',
  digit: 'pwRuleDigit',
  special: 'pwRuleSpecial',
}

function strengthInfo(passedCount, t) {
  if (passedCount <= 2) return { level: 'weak', label: t('strengthWeak'), bars: 1 }
  if (passedCount === 3) return { level: 'fair', label: t('strengthFair'), bars: 2 }
  if (passedCount === 4) return { level: 'good', label: t('strengthGood'), bars: 3 }
  return { level: 'strong', label: t('strengthStrong'), bars: 4 }
}

export default function PasswordStrength({ password, showRules = true }) {
  const { t } = useI18n()
  const checks = passwordChecks(password)
  const passed = checks.filter((c) => c.passed).length
  const hasInput = Boolean(password)
  const info = hasInput ? strengthInfo(passed, t) : null

  return (
    <div className="pw-strength" aria-live="polite">
      <div className="pw-strength-head">
        <span className="pw-strength-label">{t('pwStrength')}</span>
        {info ? (
          <span className={`pw-strength-value pw-${info.level}`}>{info.label}</span>
        ) : null}
      </div>
      <div className="pw-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`pw-bar ${info && i < info.bars ? `filled pw-${info.level}` : ''}`}
          />
        ))}
      </div>
      {showRules ? (
        <>
          <p className="pw-rules-title">{t('pwRulesTitle')}</p>
          <ul className="pw-rules">
            {checks.map((c) => (
              <li key={c.key} className={c.passed ? 'passed' : ''}>
                <i
                  className={`fa-solid ${c.passed ? 'fa-circle-check' : 'fa-circle-minus'}`}
                  aria-hidden="true"
                />
                <span>{t(RULE_LABEL_KEYS[c.key])}</span>
                <span className="sr-only">{c.passed ? '✓' : '—'}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}
