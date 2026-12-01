import { L, loadTranslationTable, setLanguage, useTranslation, type TranslationFn } from './i18n.js'

interface User {
  name: string
  language: string
}

const users: User[] = [
  { name: 'Ana', language: 'fr-CA' },
  { name: 'Bruno', language: 'es' },
  { name: 'Chen', language: 'de' }
]

// Each email is in the language of its user, whatever the language of `L`. The translator is named `L`, so
// that the extractor finds its strings.
function welcomeEmail (user: User): string[] {
  const L: TranslationFn = useTranslation(user.language)
  return [L('Welcome!'), L('Hello {name}, your account is ready.', { name: user.name }), L('Logout')]
}

await setLanguage('es')
await Promise.all(users.map(user => loadTranslationTable(user.language)))

console.log(L('{count} unread messages', { count: 3 }))
for (const user of users) console.log(welcomeEmail(user).join(' | '))
console.log(L('Logout'))
