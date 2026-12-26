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
  const info = strengthInfo(passed, t)

  return (
    <div className="pw-strength" aria-live="polite">
      <div className="pw-strength-head">
        <span className="pw-strength-label">{t('pwStrength')}</span>
        <span className={`pw-strength-value pw-${info.level}`}>{info.label}</span>
      </div>
      <div className="pw-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`pw-bar ${i < info.bars ? `filled pw-${info.level}` : ''}`} />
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
