import { useI18n } from '../lib/i18n.jsx'

export default function LanguageToggle() {
  const { lang, toggleLang, t } = useI18n()
  const nextLang = lang === 'en' ? 'fr' : 'en'
  const nextLabel = nextLang === 'fr' ? 'Français' : 'English'

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm lang-toggle"
      onClick={toggleLang}
      aria-label={`${t('languageLabel')}: ${lang === 'en' ? 'English' : 'Français'} — ${t('languageSwitchTo', { language: nextLabel })}`}
    >
      <i className="fa-solid fa-language" aria-hidden="true" />
      <span aria-hidden="true">{lang === 'en' ? 'EN' : 'FR'}</span>
    </button>
  )
}
