import { setTranslationLoaders, type TranslationLoader } from '@okturtles/strings'

export { L, loadTranslationTable, setLanguage, useTranslation } from '@okturtles/strings'
export type { TranslationFn } from '@okturtles/strings'

const loaders: Record<string, TranslationLoader> = {
  fr: () => import('../strings/french.json', { with: { type: 'json' } }).then(module => module.default),
  es: () => import('../strings/spanish.json', { with: { type: 'json' } }).then(module => module.default)
}

setTranslationLoaders(loaders)
