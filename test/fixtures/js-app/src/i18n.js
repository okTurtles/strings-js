import { readFile } from 'node:fs/promises'
import { setTranslationLoaders } from '@okturtles/strings'

export { L, LTags, setLanguage } from '@okturtles/strings'

// Node imports JSON only with `with { type: 'json' }`, and the extractor (v2.3.2) cannot parse import attributes
// in `.js` files, so the loader reads the file.
const table = name => () => readFile(new URL(`../strings/${name}.json`, import.meta.url), 'utf8').then(JSON.parse)

setTranslationLoaders({ fr: table('french') })
