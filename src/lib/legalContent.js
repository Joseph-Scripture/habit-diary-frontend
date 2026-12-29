// Bilingual legal copy shared by the public Terms of Service and Privacy Policy
// pages. Keep this content aligned with the data model, API behaviour, and
// deployment documentation whenever those change.

export const LEGAL_CONTACT = {
  privacy: 'privacy@habitdiary.app',
  support: 'support@habitdiary.app',
}

export const legalContent = {
  en: {
    terms: {
      title: 'Terms of Service',
      updated: 'Last updated: 29 December 2026',
      intro:
        'These Terms of Service (“Terms”) govern your use of Habit Diary, a yearly-goal, habit-tracking and private journal application available through our website and web app (the “Service”). Please read them carefully. By creating an account or using the Service, you agree to these Terms and to our Privacy Policy.',
      sections: [
        {
          id: 'acceptance',
          title: '1. Acceptance and eligibility',
          paragraphs: [
            'You must be at least 16 years old, or the age of digital consent in your country if that age is higher, to create an account and use the Service. If you use the Service on behalf of an organisation, you confirm that you have authority to bind that organisation to these Terms.',
            'If you do not agree with these Terms, do not create an account or use the Service.',
          ],
        },
        {
          id: 'account',
          title: '2. Your account and security',
          paragraphs: [
            'You agree to provide a valid email address and accurate account information, and to keep your password confidential. You are responsible for activities carried out through your account and for keeping your devices secure.',
            'We use strong password rules, hashed passwords, HTTP-only session cookies and session management tools that let you review and sign out active devices. You should choose a unique password, sign out of devices you no longer use, and tell us promptly at support@habitdiary.app if you believe your account has been compromised.',
            'You may not share your account, sell access to it, or create accounts by automated means.',
          ],
        },
        {
          id: 'acceptable-use',
          title: '3. Acceptable use',
          paragraphs: ['You agree to use the Service lawfully and respectfully. In particular, you must not:'],
          bullets: [
            'break any applicable law or infringe the rights of others;',
            'upload or submit unlawful, abusive, hateful, deceptive or malicious content;',
            'attempt to gain unauthorised access to accounts, systems or data, or probe, scan or test the Service’s security without permission;',
            'interfere with the Service, bypass rate limits or usage caps, scrape or harvest data, or send spam or malware;',
            'reverse engineer or copy the Service except where applicable law expressly permits it; or',
            'use the Service in a way that could harm Habit Diary, its providers or other users.',
          ],
        },
        {
          id: 'content',
          title: '4. Your content and ownership',
          paragraphs: [
            'You keep any rights you have in the goals, milestones, tasks, habits, check-ins, monthly plans and journal entries you create (“Your Content”). We do not claim ownership of Your Content.',
            'You give us a limited licence to host, store, process, display, transmit and back up Your Content only as needed to operate, secure and provide the Service to you, including displaying it in your account, generating your exports, and sending the reminder emails you enable. This licence ends when you delete the relevant content or your account, except for limited residual copies described in our Privacy Policy.',
            'Your journal is private to your account and is not sent to the AI assistant. You are responsible for Your Content and for keeping your own copies of information that matters to you; you can export your data from Settings at any time.',
          ],
        },
        {
          id: 'ai',
          title: '5. Optional AI assistant',
          paragraphs: [
            'The AI assistant is optional and can be disabled by the operator. When you choose to use it, it sends only the selected goal’s title, description and year (and, for a milestone breakdown, that milestone’s title, description and due date) plus your interface language to the configured AI provider to generate planning proposals. It does not send your email address, name, journal entries or check-in details.',
            'AI suggestions are proposals only. They are not saved automatically and do not constitute professional, medical, legal, financial or other advice. AI output can be inaccurate or incomplete, so you should review it before accepting anything. You are responsible for what you create or change in your account.',
            'Your use of the AI feature is also subject to the terms and data practices of the AI provider configured for the deployment. Do not submit sensitive personal data or another person’s confidential information in goal or milestone text.',
          ],
        },
        {
          id: 'reminders',
          title: '6. Reminders and notifications',
          paragraphs: [
            'You can enable daily habit reminders and weekly review reminders in Settings. Enabled reminders are delivered by email to your account address; if browser notifications are available and you choose to enable them, they may also be delivered through Web Push on registered browsers.',
            'Reminder times use the timezone saved in your profile. Delivery depends on your email provider, browser, device and network, and may be delayed or blocked. Reminders are not a guaranteed alarm or emergency notification service. You can change or disable reminder preferences in Settings at any time, and you can revoke browser notification permission in your browser.',
          ],
        },
        {
          id: 'availability',
          title: '7. Availability and changes to the Service',
          paragraphs: [
            'We work to keep the Service available, secure and useful, but it is provided on an “as is” and “as available” basis. We may maintain, update, add, limit, suspend or discontinue features, including free-tier hosting limitations that may cause the Service to sleep when idle.',
            'We do not guarantee uninterrupted, error-free or secure operation, or that any particular feature or data will always be available. Keep your own exports of important information.',
          ],
        },
        {
          id: 'ip',
          title: '8. Habit Diary intellectual property',
          paragraphs: [
            'The Service’s software, design, text, graphics, logos and other materials (excluding Your Content) are owned by or licensed to Habit Diary and are protected by applicable intellectual-property laws. These Terms do not grant you any right to use Habit Diary’s name, logos or materials except as necessary to use the Service.',
          ],
        },
        {
          id: 'termination',
          title: '9. Suspension and account deletion',
          paragraphs: [
            'You may delete your account at any time from Settings by confirming your current password. Account deletion is permanent and cannot be undone; it deletes your account and associated goals, milestones, tasks, habits, schedules, check-ins, journal entries, notification settings, push subscriptions and reminder records, as described in our Privacy Policy.',
            'We may suspend or terminate access if you materially or repeatedly breach these Terms, if required by law, or if necessary to protect the Service, our providers or other users. Where reasonable and lawful, we will try to give notice and an opportunity to export your data.',
          ],
        },
        {
          id: 'disclaimers',
          title: '10. Disclaimers and limitation of liability',
          paragraphs: [
            'Habit Diary is a personal planning and habit-tracking tool. It does not provide medical, mental-health, legal, financial or other professional advice. You are responsible for your decisions and for seeking qualified advice where appropriate.',
            'To the maximum extent permitted by applicable law, Habit Diary and its operators, affiliates and service providers will not be liable for indirect, incidental, special, consequential or punitive damages, or for loss of profits, data, goodwill or opportunities, arising from your use of or inability to use the Service. Our total aggregate liability for claims relating to the Service will not exceed the amount you paid us for the Service in the twelve months before the event giving rise to the claim (or, if you use a free service, the minimum amount permitted by law).',
            'Nothing in these Terms excludes or limits liability that cannot be excluded or limited under mandatory law, including your statutory consumer rights.',
          ],
        },
        {
          id: 'governing-law',
          title: '11. Governing law and disputes',
          paragraphs: [
            'These Terms are governed by the laws applicable in the jurisdiction where the operator of Habit Diary is established, without prejudice to mandatory consumer protections you benefit from in your country of residence. Before starting formal proceedings, please contact support@habitdiary.app so we can try to resolve the issue informally.',
          ],
        },
        {
          id: 'changes',
          title: '12. Changes to these Terms',
          paragraphs: [
            'We may update these Terms to reflect changes to the Service, legal requirements or our practices. We will post the updated Terms with a new “Last updated” date and, where changes are material, provide reasonable notice in the app or by email. If you continue to use the Service after the updated Terms take effect, you accept the revised Terms.',
          ],
        },
        {
          id: 'contact',
          title: '13. Contact us',
          paragraphs: [
            'If you have questions about these Terms or the Service, contact us at support@habitdiary.app. For privacy requests, contact privacy@habitdiary.app.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updated: 'Last updated: 29 December 2026',
      intro:
        'This Privacy Policy explains how Habit Diary collects, uses, stores, shares and protects personal data when you use our website and web app (the “Service”). We designed Habit Diary to keep your journal private, to avoid advertising and tracking, and to give you control over your data. This policy explains the data we actually process, how long we keep it, and the choices and rights you have.',
      sections: [
        {
          id: 'controller',
          title: '1. Who is responsible for your data',
          paragraphs: [
            'Habit Diary (the “operator”, “we”, “us” or “our”) is the controller responsible for the personal data described in this policy. You can reach us about privacy matters at privacy@habitdiary.app and about the Service at support@habitdiary.app.',
            'We do not sell your personal information, show advertising, use third-party analytics or tracking pixels, or use your journal content for marketing. Your journal is separate from the AI assistant and is not transmitted to the AI provider.',
          ],
        },
        {
          id: 'collect',
          title: '2. Data we collect',
          paragraphs: ['We collect the following categories of data:'],
          bullets: [
            'Account data: email address, optional display name, password hash (we never store your plaintext password), interface language, profile timezone, and account creation and update timestamps.',
            'Planning and diary content: goals, milestones, tasks, habits, schedules (including frequency, measurable units, targets, skip budgets and pause flags), monthly habit plans, check-ins (status, amount, date) and private journal entries. These records are stored in your account and are included in your data exports.',
            'Authentication and session data: a hashed session token, a public session identifier, session creation, expiry and last-used times, and device/user-agent information (up to 512 characters) shown in your device list. Password-reset tokens are stored only as hashes with expiry and used times.',
            'Notification and reminder data: your reminder preferences and times, email delivery records (user, reminder kind, period and sent time), and, if you enable browser notifications, push subscription details (endpoint, browser public key and auth secret, related session and timestamps).',
            'AI request metadata and context: when you request AI suggestions, we log the request kind, model name, token counts, estimated cost and timestamp, and we send the selected goal/milestone context described below to the provider. We do not store AI prompts or outputs in the database; suggestions are returned to your browser and are only saved if you accept them through normal app features.',
            'Technical and security data: request metadata such as request ID, HTTP method, path, status, response time and error details; transient in-memory rate-limit counters keyed by IP address, account ID or email address; and operational logs. We redact secrets, cookies, tokens, passwords and authorization headers from logs.',
          ],
        },
        {
          id: 'use',
          title: '3. How we use data and legal bases',
          paragraphs: [
            'We use personal data to provide and operate the Service: creating and authenticating your account, storing and displaying your goals, habits, check-ins and journal, calculating insights, preparing your exports, and delivering the reminders you enable.',
            'We use security and operational data on the basis of our legitimate interest in protecting the Service and users: rate limiting, preventing abuse and fraud, debugging errors, maintaining reliability, and enforcing our Terms. We use optional features such as browser Web Push and the AI assistant only when you ask to use them, and you can withdraw consent or turn them off at any time.',
            'We do not use your data for automated decision-making with legal or similarly significant effects, for profiling for advertising, or for selling data. We process data where necessary to comply with legal obligations and to establish, exercise or defend legal claims.',
          ],
        },
        {
          id: 'ai',
          title: '4. AI assistant data flow',
          paragraphs: [
            'The AI assistant is disabled by default and only runs when you request suggestions. For a goal-related request, the backend sends the selected goal’s title, description, year and your interface language. For a milestone breakdown, it also sends that milestone’s title, description and due date. Your email address, name, journal entries, check-ins, tasks, habits and account identifiers are not sent as prompt context.',
            'Requests go to the AI provider configured for the deployment (for example Groq or another OpenAI-compatible provider, or a self-hosted Ollama endpoint). That provider processes the request to return suggestions and may retain request data under its own terms and retention settings; where the provider offers zero data retention, operators should enable it. We store only the request metadata listed above, not the prompt or generated suggestions.',
          ],
        },
        {
          id: 'cookies',
          title: '5. Cookies and browser storage',
          paragraphs: [
            'We use one essential session cookie to keep you signed in. In production it is named `__Host-session_token` (or `session_token` in local development) and is HTTP-only, SameSite=Lax and Secure over HTTPS. It cannot be read by page scripts and is required for authentication.',
            'The frontend also uses browser localStorage to remember your language choice and a mapping between browser push endpoints and server subscription IDs for the current browser. Web Push also relies on your browser’s push subscription and service worker. We do not use advertising cookies, third-party analytics cookies or cross-site tracking.',
          ],
        },
        {
          id: 'sharing',
          title: '6. When we share data',
          paragraphs: [
            'We share personal data only with service providers that help us run the Service, under appropriate confidentiality and data-protection obligations, and only as needed for them to provide their services:',
          ],
          bullets: [
            'hosting and infrastructure providers, such as Render, that host the web app and API;',
            'database and managed PostgreSQL providers, such as Neon, or an operator-managed PostgreSQL database, to store account and app data;',
            'email delivery providers, such as Sendliberty or an SMTP provider, to send welcome, sign-in notification, password-reset and reminder emails;',
            'browser push services (through your browser and device) if you enable Web Push notifications; and',
            'the AI provider configured for the deployment, only when you request AI suggestions.',
          ],
        },
        {
          id: 'sharing-more',
          title: '7. Other disclosures and international transfers',
          paragraphs: [
            'We may disclose data if required by law, legal process or a valid public-authority request, or when necessary to protect the rights, safety and security of Habit Diary, its users or others. If the Service or its operator is involved in a merger, acquisition, financing or sale of assets, data may be transferred as part of that transaction subject to appropriate safeguards and notice.',
            'Our providers may process data in countries other than your own, including the United States and the European Union. Where required, we rely on appropriate safeguards such as standard contractual clauses or an adequacy decision. You can contact us for more information about the safeguards used for a particular transfer.',
          ],
        },
        {
          id: 'retention',
          title: '8. How long we keep data',
          paragraphs: [
            'Account data and your goals, habits, check-ins and journal entries are kept while your account is active. When you delete your account, database cascades remove the account and its associated content, sessions, password-reset tokens, notification preferences, push subscriptions, push delivery records, email reminder records and AI request metadata.',
            'Sessions remain until they expire, you sign out, or you revoke them; expired sessions and expired or used password-reset tokens are purged by scheduled retention cleanup. Email reminder delivery records and push delivery deduplication records are kept for up to 90 days and then purged. AI request metadata is kept for the configured retention period (180 days by default, configurable to a minimum of 35 days) and then purged. Operational logs are kept only for as long as needed for security and troubleshooting. Infrastructure providers may retain encrypted backups for a limited period under their own backup schedules before they expire.',
          ],
        },
        {
          id: 'rights',
          title: '9. Your rights and choices',
          paragraphs: [
            'Depending on where you live, you may have the right to access, correct, update, delete, restrict or object to processing of your personal data, to receive a portable copy, and to withdraw consent. We do not sell personal data or use it for targeted advertising.',
            'You can exercise many choices directly in the app: update your name, language and timezone in Settings; download a JSON or CSV ZIP export of your data; turn reminder preferences on or off; manage or remove registered browser push subscriptions; and delete your account permanently from Settings by confirming your password. Exports do not include passwords, session tokens, push keys or AI request metadata.',
            'To make another privacy request or ask a question, contact privacy@habitdiary.app. We may need to verify your identity before acting on a request. You also have the right to complain to the data-protection authority in your country.',
          ],
        },
        {
          id: 'security',
          title: '10. Security',
          paragraphs: [
            'We use technical and organisational safeguards designed to protect personal data, including HTTPS in production, HTTP-only SameSite session cookies, bcrypt password hashing, hashed session and password-reset tokens, same-origin CSRF checks, rate limiting, strict database row-level security and tenant isolation, and redaction of secrets in logs. Credentials and API keys are kept server-side and are not exposed to the frontend.',
            'No method of transmission or storage is completely secure. If you believe your account or data has been compromised, contact us at support@habitdiary.app promptly and change your password.',
          ],
        },
        {
          id: 'children',
          title: '11. Children',
          paragraphs: [
            'The Service is not intended for children under 16 (or the age of digital consent in your country, if higher). We do not knowingly collect personal data from children below that age. If we learn that an account belongs to a child below the applicable age, we will delete it. Contact privacy@habitdiary.app if you believe this has happened.',
          ],
        },
        {
          id: 'changes',
          title: '12. Changes to this Privacy Policy',
          paragraphs: [
            'We may update this Privacy Policy to reflect changes to the Service, our providers or legal requirements. We will post the updated policy with a new “Last updated” date and, for material changes, provide reasonable notice in the app or by email before the changes take effect. The updated policy applies from the date it is posted.',
          ],
        },
        {
          id: 'contact-section',
          title: '13. Contact',
          paragraphs: [
            'For privacy questions, requests or complaints, contact privacy@habitdiary.app. For general support or security reports, contact support@habitdiary.app.',
          ],
        },
      ],
    },
  },
  fr: {
    terms: {
      title: 'Conditions d’utilisation',
      updated: 'Dernière mise à jour : 29 décembre 2026',
      intro:
        'Les présentes Conditions d’utilisation (« Conditions ») régissent votre utilisation de Habit Diary, une application d’objectifs annuels, de suivi d’habitudes et de journal privé accessible via notre site et notre application web (le « Service »). Veuillez les lire attentivement. En créant un compte ou en utilisant le Service, vous acceptez ces Conditions ainsi que notre Politique de confidentialité.',
      sections: [
        {
          id: 'acceptance',
          title: '1. Acceptation et capacité',
          paragraphs: [
            'Vous devez avoir au moins 16 ans, ou l’âge du consentement numérique applicable dans votre pays s’il est plus élevé, pour créer un compte et utiliser le Service. Si vous utilisez le Service pour le compte d’une organisation, vous confirmez être habilité à l’engager au titre des présentes Conditions.',
            'Si vous n’acceptez pas ces Conditions, n’ouvrez pas de compte et n’utilisez pas le Service.',
          ],
        },
        {
          id: 'account',
          title: '2. Votre compte et sa sécurité',
          paragraphs: [
            'Vous vous engagez à fournir une adresse e-mail valide et des informations exactes, et à garder votre mot de passe confidentiel. Vous êtes responsable des activités effectuées via votre compte et de la sécurité de vos appareils.',
            'Nous appliquons des règles de mot de passe robustes, stockons les mots de passe hachés et utilisons des cookies de session HttpOnly ainsi que des outils de gestion des sessions pour consulter et déconnecter les appareils actifs. Choisissez un mot de passe unique, déconnectez les appareils que vous n’utilisez plus et prévenez-nous rapidement à support@habitdiary.app si vous pensez que votre compte a été compromis.',
            'Vous ne devez pas partager votre compte, vendre l’accès à celui-ci ni créer de comptes par des moyens automatisés.',
          ],
        },
        {
          id: 'acceptable-use',
          title: '3. Utilisation acceptable',
          paragraphs: ['Vous vous engagez à utiliser le Service de manière licite et respectueuse. En particulier, vous ne devez pas :'],
          bullets: [
            'enfreindre la loi applicable ou porter atteinte aux droits d’autrui ;',
            'envoyer ou publier des contenus illicites, injurieux, haineux, trompeurs ou malveillants ;',
            'tenter d’accéder sans autorisation à des comptes, systèmes ou données, ou sonder, scanner ou tester la sécurité du Service sans permission ;',
            'perturber le Service, contourner les limites de débit ou les plafonds d’utilisation, extraire massivement des données ou envoyer du spam ou des logiciels malveillants ;',
            'procéder à de l’ingénierie inverse ou copier le Service, sauf lorsque la loi applicable le permet expressément ; ou',
            'utiliser le Service d’une manière susceptible de nuire à Habit Diary, à ses prestataires ou à d’autres utilisateurs.',
          ],
        },
        {
          id: 'content',
          title: '4. Vos contenus et leur propriété',
          paragraphs: [
            'Vous conservez les droits que vous détenez sur les objectifs, étapes, tâches, habitudes, validations, plans mensuels et entrées de journal que vous créez (« Vos contenus »). Nous ne revendiquons aucun droit de propriété sur Vos contenus.',
            'Vous nous accordez une licence limitée pour héberger, stocker, traiter, afficher, transmettre et sauvegarder Vos contenus uniquement dans la mesure nécessaire à l’exploitation, à la sécurisation et à la fourniture du Service, notamment pour les afficher dans votre compte, générer vos exports et envoyer les e-mails de rappel que vous activez. Cette licence prend fin lorsque vous supprimez les contenus concernés ou votre compte, sous réserve des copies résiduelles limitées décrites dans notre Politique de confidentialité.',
            'Votre journal est privé et propre à votre compte ; il n’est pas envoyé à l’assistant IA. Vous êtes responsable de Vos contenus et de la conservation de vos propres copies des informations importantes ; vous pouvez exporter vos données depuis les Paramètres à tout moment.',
          ],
        },
        {
          id: 'ai',
          title: '5. Assistant IA optionnel',
          paragraphs: [
            'L’assistant IA est optionnel et peut être désactivé par l’opérateur. Lorsque vous choisissez de l’utiliser, seuls le titre, la description et l’année de l’objectif sélectionné (et, pour une décomposition d’étape, le titre, la description et l’échéance de cette étape) ainsi que la langue de l’interface sont envoyés au fournisseur d’IA configuré pour générer des propositions de planification. Votre adresse e-mail, votre nom, vos entrées de journal et vos validations ne sont pas transmis.',
            'Les suggestions IA sont de simples propositions. Elles ne sont pas enregistrées automatiquement et ne constituent pas un conseil professionnel, médical, juridique, financier ou autre. Les réponses IA peuvent être inexactes ou incomplètes ; vérifiez-les avant d’accepter quoi que ce soit. Vous êtes responsable de ce que vous créez ou modifiez dans votre compte.',
            'L’utilisation de la fonction IA est également soumise aux conditions et pratiques de confidentialité du fournisseur d’IA configuré pour le déploiement. N’inscrivez pas de données personnelles sensibles ou d’informations confidentielles d’autrui dans les titres ou descriptions d’objectifs et d’étapes.',
          ],
        },
        {
          id: 'reminders',
          title: '6. Rappels et notifications',
          paragraphs: [
            'Vous pouvez activer un rappel quotidien des habitudes et une revue hebdomadaire dans les Paramètres. Les rappels activés sont envoyés par e-mail à l’adresse de votre compte ; si les notifications du navigateur sont disponibles et que vous choisissez de les activer, ils peuvent aussi être envoyés par Web Push sur les navigateurs enregistrés.',
            'Les heures de rappel utilisent le fuseau horaire enregistré dans votre profil. La livraison dépend de votre fournisseur d’e-mail, de votre navigateur, de votre appareil et de votre réseau, et peut être retardée ou bloquée. Les rappels ne constituent ni une alarme garantie ni un service d’urgence. Vous pouvez modifier ou désactiver vos préférences de rappel dans les Paramètres à tout moment et révoquer l’autorisation de notification de votre navigateur.',
          ],
        },
        {
          id: 'availability',
          title: '7. Disponibilité et évolution du Service',
          paragraphs: [
            'Nous nous efforçons de maintenir le Service disponible, sécurisé et utile, mais il est fourni « en l’état » et « selon disponibilité ». Nous pouvons effectuer une maintenance, mettre à jour, ajouter, limiter, suspendre ou arrêter des fonctionnalités, notamment en raison des limites des offres d’hébergement gratuites qui peuvent mettre le Service en veille lorsqu’il est inactif.',
            'Nous ne garantissons pas un fonctionnement ininterrompu, exempt d’erreurs ou totalement sécurisé, ni la disponibilité permanente d’une fonctionnalité ou d’une donnée. Conservez vos propres exports des informations importantes.',
          ],
        },
        {
          id: 'ip',
          title: '8. Propriété intellectuelle de Habit Diary',
          paragraphs: [
            'Les logiciels, le design, les textes, graphismes, logos et autres éléments du Service (à l’exclusion de Vos contenus) appartiennent à Habit Diary ou à ses concédants et sont protégés par les lois applicables de propriété intellectuelle. Ces Conditions ne vous accordent aucun droit d’utiliser le nom, les logos ou les éléments de Habit Diary, sauf dans la mesure nécessaire à l’utilisation du Service.',
          ],
        },
        {
          id: 'termination',
          title: '9. Suspension et suppression du compte',
          paragraphs: [
            'Vous pouvez supprimer votre compte à tout moment depuis les Paramètres en confirmant votre mot de passe actuel. La suppression du compte est définitive et irréversible ; elle efface votre compte ainsi que les objectifs, étapes, tâches, habitudes, plannings, validations, entrées de journal, réglages de notification, abonnements push et historiques de rappels associés, comme décrit dans notre Politique de confidentialité.',
            'Nous pouvons suspendre ou résilier l’accès en cas de manquement grave ou répété aux présentes Conditions, si la loi l’exige ou si cela est nécessaire pour protéger le Service, nos prestataires ou d’autres utilisateurs. Lorsque cela est raisonnable et licite, nous tenterons de vous prévenir et de vous laisser la possibilité d’exporter vos données.',
          ],
        },
        {
          id: 'disclaimers',
          title: '10. Garanties et limitation de responsabilité',
          paragraphs: [
            'Habit Diary est un outil personnel de planification et de suivi d’habitudes. Il ne fournit pas de conseils médicaux, de santé mentale, juridiques, financiers ou professionnels. Vous êtes responsable de vos décisions et de la consultation d’un professionnel qualifié lorsque cela est approprié.',
            'Dans la mesure maximale permise par la loi applicable, Habit Diary, ses exploitants, sociétés affiliées et prestataires ne sauront être tenus responsables des dommages indirects, accessoires, spéciaux, consécutifs ou punitifs, ni des pertes de profits, de données, de clientèle ou d’opportunités découlant de votre utilisation du Service ou de l’impossibilité de l’utiliser. Notre responsabilité totale agrégée pour les réclamations liées au Service ne dépassera pas les sommes que vous nous avez versées pour le Service au cours des douze mois précédant le fait générateur (ou, pour un service gratuit, le montant minimum autorisé par la loi).',
            'Aucune disposition des présentes Conditions n’exclut ou ne limite une responsabilité qui ne peut l’être en vertu de dispositions légales impératives, notamment vos droits de consommateur.',
          ],
        },
        {
          id: 'governing-law',
          title: '11. Droit applicable et litiges',
          paragraphs: [
            'Les présentes Conditions sont régies par le droit applicable dans la juridiction où l’exploitant de Habit Diary est établi, sans préjudice des protections impératives dont vous bénéficiez en tant que consommateur dans votre pays de résidence. Avant toute procédure formelle, contactez-nous à support@habitdiary.app afin que nous puissions tenter de résoudre le différend à l’amiable.',
          ],
        },
        {
          id: 'changes',
          title: '12. Modification des présentes Conditions',
          paragraphs: [
            'Nous pouvons mettre à jour ces Conditions pour refléter les évolutions du Service, les exigences légales ou nos pratiques. Nous publierons les Conditions mises à jour avec une nouvelle date de « Dernière mise à jour » et, en cas de modification importante, fournirons un préavis raisonnable dans l’application ou par e-mail. Si vous continuez d’utiliser le Service après l’entrée en vigueur des Conditions révisées, vous les acceptez.',
          ],
        },
        {
          id: 'contact',
          title: '13. Nous contacter',
          paragraphs: [
            'Pour toute question sur ces Conditions ou sur le Service, écrivez-nous à support@habitdiary.app. Pour les demandes de confidentialité, contactez privacy@habitdiary.app.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Politique de confidentialité',
      updated: 'Dernière mise à jour : 29 décembre 2026',
      intro:
        'Cette Politique de confidentialité explique comment Habit Diary collecte, utilise, conserve, partage et protège les données personnelles lorsque vous utilisez notre site et notre application web (le « Service »). Habit Diary est conçu pour garder votre journal privé, sans publicité ni traçage, et pour vous donner le contrôle sur vos données. Cette politique décrit les données réellement traitées, leur durée de conservation et les choix et droits dont vous disposez.',
      sections: [
        {
          id: 'controller',
          title: '1. Responsable du traitement',
          paragraphs: [
            'Habit Diary (l’« exploitant », « nous ») est le responsable du traitement des données personnelles décrites dans cette politique. Pour toute question relative à la confidentialité, contactez privacy@habitdiary.app ; pour toute question sur le Service, contactez support@habitdiary.app.',
            'Nous ne vendons pas vos données personnelles, n’affichons pas de publicité, n’utilisons ni analyse tierce ni pixel de suivi, et n’utilisons pas le contenu de votre journal à des fins marketing. Votre journal est séparé de l’assistant IA et n’est pas transmis au fournisseur d’IA.',
          ],
        },
        {
          id: 'collect',
          title: '2. Données que nous collectons',
          paragraphs: ['Nous collectons les catégories de données suivantes :'],
          bullets: [
            'Données de compte : adresse e-mail, nom d’affichage facultatif, mot de passe haché (nous ne conservons jamais votre mot de passe en clair), langue de l’interface, fuseau horaire du profil et dates de création et de mise à jour du compte.',
            'Contenus de planification et de journal : objectifs, étapes, tâches, habitudes, plannings (fréquence, unités mesurables, cibles, quotas d’omission et pauses), plans mensuels, validations (statut, quantité, date) et entrées de journal privées. Ces données sont stockées dans votre compte et incluses dans vos exports.',
            'Données d’authentification et de session : jeton de session haché, identifiant public de session, dates de création, d’expiration et de dernière utilisation, et informations sur l’appareil/navigateur (jusqu’à 512 caractères) affichées dans votre liste d’appareils. Les jetons de réinitialisation du mot de passe sont stockés uniquement sous forme hachée avec leur expiration et leur utilisation.',
            'Données de notifications et de rappels : préférences et heures de rappel, historiques d’envoi d’e-mails (utilisateur, type de rappel, période et date d’envoi) et, si vous activez les notifications du navigateur, détails de l’abonnement push (point de terminaison, clé publique et secret d’authentification du navigateur, session associée et horodatages).',
            'Métadonnées et contexte des requêtes IA : lorsque vous demandez des suggestions IA, nous enregistrons le type de requête, le nom du modèle, le nombre de jetons, le coût estimé et l’horodatage, et nous envoyons au fournisseur le contexte minimal de l’objectif ou de l’étape sélectionné décrit ci-dessous. Nous ne stockons pas les prompts ni les réponses IA en base de données ; les suggestions sont renvoyées à votre navigateur et ne sont enregistrées que si vous les acceptez via les fonctionnalités habituelles.',
            'Données techniques et de sécurité : métadonnées de requête (identifiant, méthode HTTP, chemin, statut, durée de réponse, détails d’erreur), compteurs temporaires de limitation de débit en mémoire indexés par adresse IP, identifiant de compte ou adresse e-mail, et journaux techniques. Les secrets, cookies, jetons, mots de passe et en-têtes d’autorisation sont expurgés des journaux.',
          ],
        },
        {
          id: 'use',
          title: '3. Utilisation des données et bases légales',
          paragraphs: [
            'Nous utilisons les données personnelles pour fournir et exploiter le Service : créer et authentifier votre compte, stocker et afficher vos objectifs, habitudes, validations et journal, calculer les statistiques, préparer vos exports et envoyer les rappels que vous activez.',
            'Nous utilisons les données de sécurité et d’exploitation sur la base de notre intérêt légitime à protéger le Service et les utilisateurs : limitation de débit, prévention des abus et de la fraude, correction des erreurs, fiabilité et application des Conditions. Nous n’utilisons les fonctionnalités optionnelles comme le Web Push ou l’assistant IA que lorsque vous les demandez, et vous pouvez retirer votre consentement ou les désactiver à tout moment.',
            'Nous n’utilisons pas vos données pour des décisions automatisées ayant des effets juridiques ou significatifs similaires, pour du profilage publicitaire ni pour la vente de données. Nous traitons les données lorsque cela est nécessaire au respect d’obligations légales et à la constatation, l’exercice ou la défense de droits en justice.',
          ],
        },
        {
          id: 'ai',
          title: '4. Flux de données de l’assistant IA',
          paragraphs: [
            'L’assistant IA est désactivé par défaut et ne fonctionne que lorsque vous demandez des suggestions. Pour une demande liée à un objectif, le serveur envoie le titre, la description, l’année de l’objectif sélectionné et la langue de l’interface. Pour une décomposition d’étape, il envoie également le titre, la description et l’échéance de cette étape. Votre adresse e-mail, votre nom, vos entrées de journal, validations, tâches, habitudes et identifiants de compte ne sont pas envoyés comme contexte.',
            'Les requêtes sont transmises au fournisseur d’IA configuré pour le déploiement (par exemple Groq, un autre fournisseur compatible OpenAI ou une instance Ollama auto-hébergée). Ce fournisseur traite la requête pour renvoyer des suggestions et peut conserver les données de requête selon ses propres conditions et durées de conservation ; lorsque le fournisseur propose une conservation nulle des données, les exploitants doivent l’activer. Nous ne conservons que les métadonnées de requête indiquées ci-dessus, pas le prompt ni les suggestions générées.',
          ],
        },
        {
          id: 'cookies',
          title: '5. Cookies et stockage du navigateur',
          paragraphs: [
            'Nous utilisons un seul cookie de session essentiel pour vous maintenir connecté. En production, il s’appelle `__Host-session_token` (ou `session_token` en développement local) et est HttpOnly, SameSite=Lax et Secure en HTTPS. Il ne peut pas être lu par les scripts de la page et est nécessaire à l’authentification.',
            'Le frontend utilise également le stockage local (localStorage) du navigateur pour mémoriser votre langue et associer les points de terminaison push du navigateur aux identifiants d’abonnement serveur pour ce navigateur. Le Web Push repose aussi sur l’abonnement push de votre navigateur et sur un service worker. Nous n’utilisons pas de cookies publicitaires, de cookies d’analyse tiers ni de traçage inter-sites.',
          ],
        },
        {
          id: 'sharing',
          title: '6. Partage des données',
          paragraphs: [
            'Nous ne partageons les données personnelles qu’avec des prestataires qui nous aident à exploiter le Service, dans le cadre d’obligations appropriées de confidentialité et de protection des données, et uniquement dans la mesure nécessaire à leurs prestations :',
          ],
          bullets: [
            'des hébergeurs et fournisseurs d’infrastructure, tels que Render, qui hébergent l’application web et l’API ;',
            'des fournisseurs de bases de données PostgreSQL gérées, tels que Neon, ou une base PostgreSQL administrée par l’exploitant, pour stocker les données du compte et de l’application ;',
            'des fournisseurs d’envoi d’e-mails, tels que Sendliberty ou un fournisseur SMTP, pour envoyer les e-mails de bienvenue, de nouvelle connexion, de réinitialisation du mot de passe et de rappel ;',
            'les services push du navigateur (via votre navigateur et votre appareil) si vous activez les notifications Web Push ; et',
            'le fournisseur d’IA configuré pour le déploiement, uniquement lorsque vous demandez des suggestions IA.',
          ],
        },
        {
          id: 'sharing-more',
          title: '7. Autres divulgations et transferts internationaux',
          paragraphs: [
            'Nous pouvons divulguer des données si la loi, une procédure judiciaire ou une demande valable d’une autorité publique l’exige, ou lorsque cela est nécessaire pour protéger les droits, la sécurité et la sûreté de Habit Diary, de ses utilisateurs ou de tiers. Si le Service ou son exploitant participe à une fusion, une acquisition, un financement ou une cession d’actifs, les données peuvent être transférées dans le cadre de l’opération sous réserve de garanties appropriées et d’une information.',
            'Nos prestataires peuvent traiter des données dans des pays autres que le vôtre, notamment aux États-Unis et dans l’Union européenne. Lorsque cela est requis, nous nous appuyons sur des garanties appropriées telles que des clauses contractuelles types ou une décision d’adéquation. Vous pouvez nous contacter pour plus d’informations sur les garanties applicables à un transfert donné.',
          ],
        },
        {
          id: 'retention',
          title: '8. Durée de conservation des données',
          paragraphs: [
            'Les données de compte et vos objectifs, habitudes, validations et entrées de journal sont conservés tant que votre compte est actif. Lorsque vous supprimez votre compte, les suppressions en cascade en base effacent le compte et les contenus associés, les sessions, les jetons de réinitialisation du mot de passe, les préférences de notification, les abonnements push, les historiques de livraison push, les historiques de rappels par e-mail et les métadonnées de requêtes IA.',
            'Les sessions restent jusqu’à leur expiration, votre déconnexion ou leur révocation ; les sessions expirées et les jetons de réinitialisation expirés ou utilisés sont purgés par le nettoyage périodique. Les historiques de livraison des rappels par e-mail et les enregistrements de déduplication push sont conservés jusqu’à 90 jours puis purgés. Les métadonnées des requêtes IA sont conservées pendant la durée configurée (180 jours par défaut, avec un minimum configurable de 35 jours) puis purgées. Les journaux techniques sont conservés uniquement le temps nécessaire à la sécurité et au diagnostic. Les prestataires d’infrastructure peuvent conserver des sauvegardes chiffrées pendant une durée limitée selon leurs propres cycles de sauvegarde avant leur expiration.',
          ],
        },
        {
          id: 'rights',
          title: '9. Vos droits et choix',
          paragraphs: [
            'Selon votre lieu de résidence, vous pouvez disposer du droit d’accéder à vos données, de les corriger, de les mettre à jour, de les supprimer, d’en limiter ou d’en contester le traitement, d’en recevoir une copie portable et de retirer votre consentement. Nous ne vendons pas de données personnelles et ne les utilisons pas pour de la publicité ciblée.',
            'Vous pouvez exercer de nombreux choix directement dans l’application : modifier votre nom, votre langue et votre fuseau horaire dans les Paramètres ; télécharger un export JSON ou CSV ZIP de vos données ; activer ou désactiver les préférences de rappel ; gérer ou supprimer les abonnements push du navigateur ; et supprimer définitivement votre compte depuis les Paramètres en confirmant votre mot de passe. Les exports ne comportent ni mots de passe, ni jetons de session, ni clés push, ni métadonnées de requêtes IA.',
            'Pour toute autre demande ou question relative à la confidentialité, contactez privacy@habitdiary.app. Nous pouvons devoir vérifier votre identité avant de donner suite. Vous avez également le droit d’introduire une réclamation auprès de l’autorité de protection des données de votre pays.',
          ],
        },
        {
          id: 'security',
          title: '10. Sécurité',
          paragraphs: [
            'Nous mettons en œuvre des mesures techniques et organisationnelles destinées à protéger les données personnelles, notamment HTTPS en production, des cookies de session HttpOnly et SameSite, le hachage des mots de passe avec bcrypt, des jetons de session et de réinitialisation hachés, des contrôles CSRF de même origine, la limitation de débit, une isolation stricte des locataires par sécurité au niveau des lignes (RLS) dans la base et l’expurgation des secrets dans les journaux. Les identifiants et clés d’API restent côté serveur et ne sont pas exposés au frontend.',
            'Aucune méthode de transmission ou de conservation n’est totalement sûre. Si vous pensez que votre compte ou vos données ont été compromis, contactez-nous rapidement à support@habitdiary.app et changez votre mot de passe.',
          ],
        },
        {
          id: 'children',
          title: '11. Enfants',
          paragraphs: [
            'Le Service n’est pas destiné aux enfants de moins de 16 ans (ou de l’âge du consentement numérique applicable dans votre pays s’il est plus élevé). Nous ne collectons pas sciemment de données personnelles d’enfants en dessous de cet âge. Si nous apprenons qu’un compte appartient à un enfant de moins de l’âge applicable, nous le supprimerons. Contactez privacy@habitdiary.app si vous pensez que tel est le cas.',
          ],
        },
        {
          id: 'changes',
          title: '12. Modifications de cette Politique de confidentialité',
          paragraphs: [
            'Nous pouvons mettre à jour cette Politique de confidentialité pour refléter les évolutions du Service, de nos prestataires ou des exigences légales. Nous publierons la politique mise à jour avec une nouvelle date de « Dernière mise à jour » et, en cas de modification importante, fournirons un préavis raisonnable dans l’application ou par e-mail avant l’entrée en vigueur. La politique mise à jour s’applique à compter de sa publication.',
          ],
        },
        {
          id: 'contact-section',
          title: '13. Contact',
          paragraphs: [
            'Pour toute question, demande ou réclamation relative à la confidentialité, contactez privacy@habitdiary.app. Pour l’assistance générale ou signaler un incident de sécurité, contactez support@habitdiary.app.',
          ],
        },
      ],
    },
  },
}
