import LegalLayout from '../components/LegalLayout.jsx'
import { legalContent } from '../lib/legalContent.js'
import { useI18n } from '../lib/i18n.jsx'

export default function TermsPage() {
  const { lang } = useI18n()
  const content = legalContent[lang === 'fr' ? 'fr' : 'en'].terms
  return <LegalLayout kind="terms" document={content} />
}
