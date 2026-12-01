import { defineConfig } from 'astro/config'

export default defineConfig({
  compressHTML: true,
  // Gives pages `Astro.currentLocale`. Manual routing adds no locale redirects. `es` is left out on purpose.
  i18n: { defaultLocale: 'en', locales: ['en', 'fr'], routing: 'manual' }
})
