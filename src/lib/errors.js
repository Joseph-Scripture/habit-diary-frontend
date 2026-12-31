import { ApiError } from './api.js'

export function getPasswordFieldMessage(messages, t) {
  for (const msg of messages || []) {
    const low = String(msg).toLowerCase()
    if (low.includes('special') || low.includes('lowercase') || low.includes('uppercase') || low.includes('number')) {
      return t('errPasswordWeak')
    }
    if (low.includes('8') || low.includes('72') || low.includes('characters')) {
      return t('errPasswordWeak')
    }
    if (low.includes('required')) return t('errPasswordRequiredServer')
  }
  return messages?.[0] || t('errPasswordWeak')
}

export function describeApiError(err, t) {
  if (!(err instanceof ApiError)) {
    return { banner: t('errUnknown'), fieldErrors: {} }
  }

  if (err.code === 'network_error' || err.status === 0) {
    return { banner: t('errNetwork'), fieldErrors: {} }
  }

  // Check credential/token errors before the generic 401 fallback: login and
  // password confirmation return 401 with invalid_credentials, which must not
  // be mistaken for an expired session.
  if (err.code === 'invalid_credentials') {
    return { banner: t('errInvalidCredentials'), fieldErrors: {} }
  }

  if (err.code === 'invalid_token') {
    return { banner: t('errInvalidToken'), fieldErrors: {} }
  }

  if (err.status === 401 || err.code === 'unauthenticated') {
    return { banner: t('errSessionExpired'), fieldErrors: {} }
  }

  if (err.code === 'email_taken') {
    const msg = t('errEmailTaken')
    return { banner: msg, fieldErrors: { email: msg } }
  }

  if (err.code === 'rate_limited' || err.code === 'ai_rate_limited') {
    const banner = err.retryAfter
      ? t('errRateLimited', { seconds: err.retryAfter })
      : t('errRateLimitedGeneric')
    return { banner, fieldErrors: {} }
  }

  if (err.status === 429) {
    const banner = err.retryAfter
      ? t('errRateLimited', { seconds: err.retryAfter })
      : t('errRateLimitedGeneric')
    return { banner, fieldErrors: {} }
  }

  if (err.code === 'csrf_failed') {
    return { banner: t('errCsrf'), fieldErrors: {} }
  }

  if (err.code === 'skip_budget_exhausted') {
    return { banner: t('errSkipBudget'), fieldErrors: {} }
  }

  if (err.code === 'habit_archived') {
    return { banner: t('errHabitArchived'), fieldErrors: {} }
  }

  if (err.code === 'goal_archived') {
    return { banner: t('errGoalArchived'), fieldErrors: {} }
  }

  if (err.code === 'amount_required') {
    return { banner: t('errAmountRequired'), fieldErrors: {} }
  }

  if (err.code === 'amount_not_allowed' || err.code === 'invalid_amount') {
    return { banner: t('errAmountInvalid'), fieldErrors: {} }
  }

  if (err.code === 'checkin_before_start' || err.code === 'checkin_in_future') {
    return { banner: t('errCheckInDate'), fieldErrors: {} }
  }

  if (err.code === 'schedule_exists') {
    return { banner: t('errScheduleExists'), fieldErrors: {} }
  }

  if (err.code === 'schedule_effective_in_past') {
    return { banner: t('errSchedulePast'), fieldErrors: {} }
  }

  if (err.code === 'schedule_not_editable') {
    return { banner: t('errScheduleNotEditable'), fieldErrors: {} }
  }

  if (err.code === 'unit_immutable') {
    return { banner: t('errUnitImmutable'), fieldErrors: {} }
  }

  if (err.code === 'journal_day_in_future') {
    return { banner: t('errJournalFuture'), fieldErrors: {} }
  }

  if (err.code === 'ai_disabled') {
    return { banner: t('errAiDisabled'), fieldErrors: {} }
  }

  if (err.code === 'ai_unavailable') {
    return { banner: t('errAiUnavailable'), fieldErrors: {} }
  }

  if (err.code === 'ai_provider_unavailable') {
    return { banner: t('errAiProviderUnavailable'), fieldErrors: {} }
  }

  if (err.code === 'ai_invalid_output') {
    return { banner: t('errAiInvalidOutput'), fieldErrors: {} }
  }

  if (err.code === 'ai_request_in_progress') {
    return { banner: t('errAiInProgress'), fieldErrors: {} }
  }

  if (err.code === 'not_found' || err.status === 404) {
    return { banner: t('errNotFound'), fieldErrors: {} }
  }

  if (err.status === 403) {
    return { banner: t('errForbidden'), fieldErrors: {} }
  }

  if (err.code === 'validation_error') {
    const raw = err.fieldErrors || {}
    const mapped = {}
    for (const [field, messages] of Object.entries(raw)) {
      const list = Array.isArray(messages) ? messages : [String(messages)]
      const first = String(list[0] || '').toLowerCase()
      if (field === 'password') mapped.password = getPasswordFieldMessage(list, t)
      else if (field === 'email') {
        if (first.includes('valid')) mapped.email = t('errEmailInvalidServer')
        else if (first.includes('required')) mapped.email = t('errEmailRequiredServer')
        else mapped.email = list[0]
      } else if (field === 'name') {
        if (first.includes('100') || first.includes('long')) mapped.name = t('errNameTooLong')
        else mapped.name = list[0]
      } else if (field === 'token') mapped.token = t('errTokenRequiredServer')
      else if (field === 'request') mapped._form = list[0]
      else if (field === 'title') {
        if (first.includes('required') || first.includes('blank') || first.includes('non-empty')) {
          mapped.title = t('errTitleRequired')
        } else if (first.includes('200') || first.includes('long')) {
          mapped.title = t('errTitleLong')
        } else {
          mapped.title = t('errTitleInvalid')
        }
      } else if (field === 'description') {
        if (first.includes('2000') || first.includes('long')) mapped.description = t('errDescriptionLong')
        else mapped.description = t('errDescriptionInvalid')
      } else if (field === 'year') mapped.year = t('errYearInvalid')
      else if (field === 'dueDate') mapped.dueDate = t('errDueDateInvalid')
      else if (field === 'milestoneId') mapped.milestoneId = t('errMilestoneInvalid')
      else if (field === 'milestoneIds') mapped.milestoneIds = t('errMilestoneOrderInvalid')
      else if (field === 'body') {
        if (first.includes('20000') || first.includes('long') || first.includes('max')) {
          mapped.body = t('errBodyTooLong')
        } else if (first.includes('required') || first.includes('blank') || first.includes('empty')) {
          mapped.body = t('errBodyRequired')
        } else {
          mapped.body = t('errBodyInvalid')
        }
      } else if (field === 'timezone') mapped.timezone = t('errTimezoneInvalid')
      else if (field === 'locale') mapped.locale = t('errLocaleInvalid')
      else if (field === 'month') mapped.month = t('errMonthInvalid')
      else if (field === 'schedule.unit' || field === 'unit') {
        mapped[field] = first.includes('required')
          ? t('errUnitRequired')
          : first.includes('40')
            ? t('errUnitLong')
            : t('errUnitRequired')
      } else if (field === 'schedule.targetAmount' || field === 'targetAmount') {
        mapped[field] = first.includes('required')
          ? t('errTargetRequired')
          : t('errTargetInvalid')
      } else if (field === 'schedule.timesPerWeek' || field === 'timesPerWeek') {
        mapped[field] = t('errTimesPerWeek')
      } else if (field === 'schedule.skipsPerMonth' || field === 'skipsPerMonth') {
        mapped[field] = t('errSkipsPerMonth')
      } else if (field === 'schedule.effectiveFrom' || field === 'effectiveFrom') {
        mapped[field] = t('errDueDateInvalid')
      } else if (field === 'amount') {
        mapped[field] = t('errAmountInvalid')
      } else if (field === 'position') {
        mapped[field] = t('errMilestoneOrderInvalid')
      } else {
        mapped[field] = list[0]
      }
    }
    return {
      banner: mapped._form || (Object.keys(mapped).length ? t('errFixFields') : t('errValidation')),
      fieldErrors: mapped,
    }
  }

  if (err.status === 409) {
    return { banner: err.message || t('errConflict'), fieldErrors: {} }
  }

  if (err.code === 'push_disabled') {
    return { banner: t('errPushDisabled'), fieldErrors: {} }
  }

  if (err.code === 'service_unavailable' || err.status === 502 || err.status === 503 || err.status === 504) {
    return { banner: t('errServiceUnavailable'), fieldErrors: {} }
  }

  if (err.status >= 500) {
    return { banner: t('errServer'), fieldErrors: {} }
  }

  return { banner: err.message || t('errUnknown'), fieldErrors: {} }
}

export function focusFirstInvalid(root) {
  if (typeof window === 'undefined') return
  window.requestAnimationFrame(() => {
    const scope = root?.current || root || document
    const el = scope.querySelector('[aria-invalid="true"]')
    if (el && typeof el.focus === 'function') el.focus()
  })
}
