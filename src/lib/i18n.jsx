import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'hd_lang'

const translations = {
  en: {
    brand: 'Habit Diary',
    brandTagline: 'Yearly direction, daily action.',
    brandCopy: 'Plan your year, build habits that stick, and keep a private journal — all in one calm place.',
    featureGoals: 'Turn yearly goals into milestones and tasks',
    featureHabits: 'Track daily habits, streaks and monthly plans',
    featureJournal: 'Keep a private journal with no AI access',
    featureAi: 'Get optional AI planning proposals you control',
    languageLabel: 'Language',
    langEnglish: 'English',
    langFrench: 'Français',
    backHome: 'Back to home',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    loading: 'Loading…',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    newPasswordLabel: 'New password',
    newPasswordPlaceholder: 'Create a strong password',
    confirmPasswordLabel: 'Confirm password',
    confirmPasswordPlaceholder: 'Re-enter your password',
    nameLabel: 'Name',
    nameOptional: 'optional',
    namePlaceholder: 'Your name',
    loginTitle: 'Welcome back',
    loginSubtitle: 'Sign in to continue your habits and journal.',
    loginButton: 'Sign in',
    loggingIn: 'Signing in…',
    forgotLink: 'Forgot password?',
    noAccount: "Don't have an account?",
    createAccountLink: 'Create an account',
    registerTitle: 'Create your account',
    registerSubtitle: 'Start planning your year in a few seconds.',
    registerButton: 'Create account',
    registering: 'Creating account…',
    haveAccount: 'Already have an account?',
    signInLink: 'Sign in',
    forgotTitle: 'Reset your password',
    forgotSubtitle: "Enter your email and we'll send a reset link if an account exists.",
    forgotButton: 'Send reset link',
    sendingLink: 'Sending link…',
    forgotSuccess: 'If that email is registered, a password reset link has been sent. Check your inbox.',
    forgotBackToLogin: 'Back to sign in',
    forgotTryAnother: 'Use a different email',
    resetTitle: 'Choose a new password',
    resetSubtitle: 'Your new password must meet all the security rules below.',
    resetButton: 'Reset password',
    resetting: 'Resetting password…',
    resetSuccess: 'Password reset successfully. You can now sign in with your new password.',
    resetGoLogin: 'Go to sign in',
    resetMissingTokenTitle: 'This reset link is incomplete',
    resetMissingTokenBody: 'The link is missing its reset token. Request a new password reset email to continue.',
    resetRequestNew: 'Request a new link',
    registeredNotice: 'Account created successfully. You can now sign in.',
    loggedOutNotice: 'You have been signed out.',
    homeTitle: 'You are signed in',
    homeWelcome: 'Welcome, {name}',
    homeBody: 'The Today dashboard is next on the roadmap. Your session is active and protected.',
    logout: 'Sign out',
    loggingOut: 'Signing out…',
    footerPrivacy: 'Private by design. Your journal never leaves your account.',
    // Password feedback
    pwRulesTitle: 'Password requirements',
    pwRuleLength: '8–72 characters',
    pwRuleLower: 'One lowercase letter',
    pwRuleUpper: 'One uppercase letter',
    pwRuleDigit: 'One number',
    pwRuleSpecial: 'One special character',
    pwStrength: 'Password strength',
    strengthWeak: 'Weak',
    strengthFair: 'Fair',
    strengthGood: 'Good',
    strengthStrong: 'Strong',
    // Validation
    errRequired: 'This field is required.',
    errEmailInvalid: 'Enter a valid email address.',
    errEmailTooLong: 'Email must be at most 254 characters.',
    errNameTooLong: 'Name must be at most 100 characters.',
    errPasswordWeak: 'Password must be 8–72 characters and include lowercase, uppercase, a number and a special character.',
    errPasswordTooLong: 'Password must be at most 72 characters.',
    errPasswordMatch: 'Passwords do not match.',
    errFixFields: 'Please fix the highlighted fields and try again.',
    // API errors
    errNetwork: 'We could not reach the server. Check your connection and try again.',
    errEmailTaken: 'An account with this email already exists. Try signing in instead.',
    errInvalidCredentials: 'Invalid email or password. Double-check your details and try again.',
    errInvalidToken: 'This password reset link is invalid, already used, or has expired. Request a new one.',
    errRateLimited: 'Too many attempts. Please wait {seconds} seconds before trying again.',
    errRateLimitedGeneric: 'Too many attempts. Please wait a moment before trying again.',
    errValidation: 'Some details could not be accepted. Please review the form and try again.',
    errCsrf: 'Your browser session could not be verified. Refresh the page and try again.',
    errForbidden: 'You do not have permission to perform this action.',
    errServer: 'Something went wrong on our side. Please try again shortly.',
    errUnknown: 'Something unexpected happened. Please try again.',
    errEmailInvalidServer: 'Must be a valid email address.',
    errPasswordRequiredServer: 'Password is required.',
    errEmailRequiredServer: 'Email is required.',
    errTokenRequiredServer: 'Reset token is required.',
    errorSummary: 'There was a problem',
  },
  fr: {
    brand: 'Habit Diary',
    brandTagline: 'Une direction annuelle, une action quotidienne.',
    brandCopy: 'Planifiez votre année, créez des habitudes durables et tenez un journal privé — au même endroit.',
    featureGoals: 'Transformez vos objectifs annuels en étapes et tâches',
    featureHabits: 'Suivez vos habitudes, séries et plans mensuels',
    featureJournal: 'Tenez un journal privé, jamais accessible à l’IA',
    featureAi: 'Recevez des propositions IA optionnelles que vous contrôlez',
    languageLabel: 'Langue',
    langEnglish: 'English',
    langFrench: 'Français',
    backHome: 'Retour à l’accueil',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    loading: 'Chargement…',
    emailLabel: 'Adresse e-mail',
    emailPlaceholder: 'vous@exemple.com',
    passwordLabel: 'Mot de passe',
    passwordPlaceholder: 'Entrez votre mot de passe',
    newPasswordLabel: 'Nouveau mot de passe',
    newPasswordPlaceholder: 'Créez un mot de passe fort',
    confirmPasswordLabel: 'Confirmer le mot de passe',
    confirmPasswordPlaceholder: 'Saisissez à nouveau le mot de passe',
    nameLabel: 'Nom',
    nameOptional: 'facultatif',
    namePlaceholder: 'Votre nom',
    loginTitle: 'Bon retour',
    loginSubtitle: 'Connectez-vous pour retrouver vos habitudes et votre journal.',
    loginButton: 'Se connecter',
    loggingIn: 'Connexion…',
    forgotLink: 'Mot de passe oublié ?',
    noAccount: 'Pas encore de compte ?',
    createAccountLink: 'Créer un compte',
    registerTitle: 'Créez votre compte',
    registerSubtitle: 'Commencez à planifier votre année en quelques secondes.',
    registerButton: 'Créer le compte',
    registering: 'Création du compte…',
    haveAccount: 'Vous avez déjà un compte ?',
    signInLink: 'Se connecter',
    forgotTitle: 'Réinitialiser le mot de passe',
    forgotSubtitle: 'Saisissez votre e-mail et nous enverrons un lien si un compte existe.',
    forgotButton: 'Envoyer le lien',
    sendingLink: 'Envoi du lien…',
    forgotSuccess: 'Si cette adresse est enregistrée, un lien de réinitialisation a été envoyé. Consultez votre boîte de réception.',
    forgotBackToLogin: 'Retour à la connexion',
    forgotTryAnother: 'Utiliser une autre adresse',
    resetTitle: 'Choisissez un nouveau mot de passe',
    resetSubtitle: 'Votre nouveau mot de passe doit respecter toutes les règles ci-dessous.',
    resetButton: 'Réinitialiser le mot de passe',
    resetting: 'Réinitialisation…',
    resetSuccess: 'Mot de passe réinitialisé. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.',
    resetGoLogin: 'Aller à la connexion',
    resetMissingTokenTitle: 'Ce lien de réinitialisation est incomplet',
    resetMissingTokenBody: 'Le lien ne contient pas de jeton. Demandez un nouvel e-mail de réinitialisation pour continuer.',
    resetRequestNew: 'Demander un nouveau lien',
    registeredNotice: 'Compte créé avec succès. Vous pouvez maintenant vous connecter.',
    loggedOutNotice: 'Vous avez été déconnecté.',
    homeTitle: 'Vous êtes connecté',
    homeWelcome: 'Bienvenue, {name}',
    homeBody: 'Le tableau de bord Aujourd’hui arrive ensuite. Votre session est active et protégée.',
    logout: 'Se déconnecter',
    loggingOut: 'Déconnexion…',
    footerPrivacy: 'Privé par conception. Votre journal ne quitte jamais votre compte.',
    pwRulesTitle: 'Exigences du mot de passe',
    pwRuleLength: '8 à 72 caractères',
    pwRuleLower: 'Une lettre minuscule',
    pwRuleUpper: 'Une lettre majuscule',
    pwRuleDigit: 'Un chiffre',
    pwRuleSpecial: 'Un caractère spécial',
    pwStrength: 'Force du mot de passe',
    strengthWeak: 'Faible',
    strengthFair: 'Moyen',
    strengthGood: 'Bon',
    strengthStrong: 'Fort',
    errRequired: 'Ce champ est obligatoire.',
    errEmailInvalid: 'Saisissez une adresse e-mail valide.',
    errEmailTooLong: 'L’e-mail doit contenir au maximum 254 caractères.',
    errNameTooLong: 'Le nom doit contenir au maximum 100 caractères.',
    errPasswordWeak: 'Le mot de passe doit contenir 8 à 72 caractères avec minuscule, majuscule, chiffre et caractère spécial.',
    errPasswordTooLong: 'Le mot de passe doit contenir au maximum 72 caractères.',
    errPasswordMatch: 'Les mots de passe ne correspondent pas.',
    errFixFields: 'Veuillez corriger les champs signalés puis réessayer.',
    errNetwork: 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
    errEmailTaken: 'Un compte existe déjà avec cet e-mail. Essayez de vous connecter.',
    errInvalidCredentials: 'E-mail ou mot de passe incorrect. Vérifiez vos identifiants puis réessayez.',
    errInvalidToken: 'Ce lien de réinitialisation est invalide, déjà utilisé ou expiré. Demandez-en un nouveau.',
    errRateLimited: 'Trop de tentatives. Veuillez patienter {seconds} secondes avant de réessayer.',
    errRateLimitedGeneric: 'Trop de tentatives. Veuillez patienter un instant avant de réessayer.',
    errValidation: 'Certaines informations ont été refusées. Vérifiez le formulaire puis réessayez.',
    errCsrf: 'La session de votre navigateur n’a pas pu être vérifiée. Actualisez la page puis réessayez.',
    errForbidden: 'Vous n’êtes pas autorisé à effectuer cette action.',
    errServer: 'Une erreur est survenue de notre côté. Veuillez réessayer dans un instant.',
    errUnknown: 'Un problème inattendu est survenu. Veuillez réessayer.',
    errEmailInvalidServer: 'L’adresse e-mail est invalide.',
    errPasswordRequiredServer: 'Le mot de passe est obligatoire.',
    errEmailRequiredServer: 'L’e-mail est obligatoire.',
    errTokenRequiredServer: 'Le jeton de réinitialisation est obligatoire.',
    errorSummary: 'Un problème est survenu',
  },
}

const I18nContext = createContext(null)

function getInitialLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'fr') return stored
  } catch {
    // localStorage unavailable
  }
  return 'en'
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore
    }
  }, [lang])

  const value = useMemo(() => {
    const setLang = (next) => setLangState(next === 'fr' ? 'fr' : 'en')
    const toggleLang = () => setLangState((cur) => (cur === 'en' ? 'fr' : 'en'))
    const t = (key, vars) => {
      let str = translations[lang]?.[key] ?? translations.en[key] ?? key
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replaceAll(`{${k}}`, String(v))
        }
      }
      return str
    }
    return { lang, setLang, toggleLang, t }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
