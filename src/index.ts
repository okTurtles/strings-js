export type TranslationTable = Record<string, string>
export type TranslationArgs = Record<string, unknown> | unknown[]
export type TranslationFn = (key: string, args?: TranslationArgs) => string
export type TranslationLoader = () => Promise<TranslationTable | null | undefined>

const placeholder = /\{([0-9a-zA-Z_]+)\}/g
const hasOwn = Object.prototype.hasOwnProperty

/**
 * Replaces `{name}` placeholders in `string`. If the first argument is an object or an array, it is the
 * replacement table; otherwise the listed arguments are (`template('{0} {1}', 'a', 'b')`).
 * Missing, `null`, and `undefined` values become `''`. `{{name}}` renders as `{name}`.
 */
export function template (string: string, ...args: unknown[]): string {
  const firstArg = args[0]
  const replacements = (typeof firstArg === 'object' && firstArg !== null ? firstArg : args) as Record<string, unknown>

  return string.replace(placeholder, (match: string, name: string, index: number) => {
    if (string[index - 1] === '{' && string[index + match.length] === '}') return name
    // Own properties only, so `{splice}` or `{constructor}` never reads from the prototype.
    const value = hasOwn.call(replacements, name) ? replacements[name] : undefined
    return value === null || value === undefined ? '' : String(value)
  })
}

/** Returns `{ br_: '<br/>' }` plus `{ '<tag>_': '<tag>', '_<tag>': '</tag>' }` for each tag. */
export function LTags (...tags: string[]): Record<string, string> {
  const result: Record<string, string> = { br_: '<br/>' }
  for (const tag of tags) {
    result[`${tag}_`] = `<${tag}>`
    result[`_${tag}`] = `</${tag}>`
  }
  return result
}

let loaders: Record<string, TranslationLoader> = {}
const tables = new Map<string, TranslationTable>()
const loadingTables = new Map<string, Promise<void>>()
let currentTable: TranslationTable | undefined
let latestLanguageRequest = 0

// Returns the loader key for a BCP 47 tag: a case-insensitive exact match, else the primary subtag
// (`fr-CA` → `fr`). `undefined` means the default language, which needs no table.
function resolveLanguage (lang: string): string | undefined {
  const wanted = lang.toLowerCase()
  const primary = wanted.split('-')[0]
  let primaryMatch: string | undefined
  for (const language of Object.keys(loaders)) {
    const candidate = language.toLowerCase()
    if (candidate === wanted) return language
    if (candidate === primary) primaryMatch = language
  }
  return primaryMatch
}

function loadTable (language: string): Promise<void> {
  let loading = loadingTables.get(language)
  if (loading === undefined) {
    const loader = loaders[language]
    loading = (async () => { tables.set(language, (await loader()) ?? {}) })()
    loadingTables.set(language, loading)
    // Forget a failed load, so that a later call tries again.
    loading.catch(() => loadingTables.delete(language))
  }
  return loading
}

function tableOf (language: string | undefined): TranslationTable | undefined {
  return language === undefined ? undefined : tables.get(language)
}

function lookup (table: TranslationTable | undefined, key: string): string {
  return table !== undefined && hasOwn.call(table, key) ? table[key] : ''
}

function translate (table: TranslationTable | undefined, key: string, args?: TranslationArgs): string {
  // The extractor writes `L()` literals as they are, so the key as written is tried first. The normalized
  // key (no trailing whitespace, no indentation after a newline) is the groupincome.org lookup rule.
  const translation = lookup(table, key) || lookup(table, key.trimEnd().replace(/\n[ \t]+/g, '\n'))
  // Without `{}`, `template()` uses its rest array `[undefined]` as the table, and `{length}` gives `1`.
  return template(translation || key, args ?? {})
    // A non-breaking space keeps `; : ? !` on the same line as the word before them.
    .replace(/\s(?=[;:?!])/g, '\u00a0')
}

/**
 * Replaces the loader registry. Keys are language tags (`fr`, `pt-BR`). Languages without a loader use the
 * English keys as they are. Tables that were already loaded stay cached.
 */
export function setTranslationLoaders (newLoaders: Record<string, TranslationLoader>): void {
  loaders = { ...newLoaders }
}

/** Loads the table for `lang` once and caches it. Does nothing if no loader matches `lang`. */
export async function loadTranslationTable (lang: string): Promise<void> {
  const language = resolveLanguage(lang)
  if (language !== undefined) await loadTable(language)
}

/**
 * Returns a translator for `lang`, or `L` if `lang` is omitted. The translator does not load anything: it uses
 * the table for `lang` once `loadTranslationTable()` or `setLanguage()` has loaded it.
 */
export function useTranslation (lang?: string): TranslationFn {
  if (lang === undefined) return L
  let resolvedWith: Record<string, TranslationLoader> | undefined
  let language: string | undefined
  return (key, args) => {
    if (resolvedWith !== loaders) {
      resolvedWith = loaders
      language = resolveLanguage(lang)
    }
    return translate(tableOf(language), key, args)
  }
}

/**
 * Loads the table for `lang`, then makes it the language of `L`. If loading fails, the promise rejects and the
 * previous language stays. If calls overlap, the last call wins.
 */
export async function setLanguage (lang: string): Promise<void> {
  const request = ++latestLanguageRequest
  const language = resolveLanguage(lang)
  if (language !== undefined) await loadTable(language)
  if (request === latestLanguageRequest) {
    currentTable = tableOf(language)
  }
}

/** Translates `key` into the current language and fills in `args`. */
export function L (key: string, args?: TranslationArgs): string {
  return translate(currentTable, key, args)
}
