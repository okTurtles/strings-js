import { defineMiddleware } from 'astro:middleware'
import { loadTranslationTable, setTranslationLoaders } from '@okturtles/strings'

// The groupincome.org setup: the middleware imports the core entry, loads the table of the `[locale]` route,
// and stores the locale in `Astro.locals`.
setTranslationLoaders({
  fr: () => import('../strings/french.json').then(m => m.default),
  es: () => import('../strings/spanish.json').then(m => m.default)
})

export const onRequest = defineMiddleware(async (context, next) => {
  const { locale } = context.params
  if (locale) {
    await loadTranslationTable(locale)
    context.locals.locale = locale
  }
  return next()
})
