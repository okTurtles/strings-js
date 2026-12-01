import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { astroBin, extractStrings, prepareApp, readJson, readText, run } from './helpers.ts'

const french = {
  'Donate now': 'Faire un don',
  'Hello world!': 'Bonjour le monde !',
  'Read {a_}the FAQ{_a}.': 'Lisez {a_}la FAQ{_a}.',
  'Thanks for visiting!': 'Merci de votre visite !'
}
const untranslated = 'Contact us'

describe('Astro site (astro build, test/fixtures/astro-site)', () => {
  let site = ''

  // Returns the HTML of the element with the given `id` (elements in the fixture are not nested in themselves).
  function element (path: string, id: string): string | undefined {
    const html = readText(site, 'dist', path, 'index.html')
    return html.match(new RegExp(`<(\\w+)[^>]* id="${id}"[^>]*>.*?</\\1>`))?.[0]
  }

  before(() => {
    site = prepareApp('astro-site')
    extractStrings(site)
    run(process.execPath, [astroBin, 'build'], site, { ASTRO_TELEMETRY_DISABLED: '1' })
  })

  it('extracts the trimmed slot text, `is:raw` text, and `L()` in the frontmatter and in a client script', () => {
    const keys = [...Object.keys(french), untranslated]
    assert.deepEqual(readJson(site, 'strings/english.json'), Object.fromEntries(keys.map(key => [key, key])))
  })

  it('marks the new string as missing in `french.strings`, and keeps the translations', () => {
    const strings = readText(site, 'strings/french.strings')
    assert.match(strings, /^\/\* MISSING TRANSLATION - pages\/\[locale\]\/index\.astro \*\/\n"Contact us" = "Contact us";$/m)
    assert.equal(strings.match(/MISSING TRANSLATION/g)?.length, 1)
    assert.deepEqual(readJson(site, 'strings/french.json'), { ...french, [untranslated]: untranslated })
  })

  it('translates the slot text into the language that the middleware loaded and stored in `Astro.locals`', () => {
    assert.equal(element('fr', 'tag-class-attrs'), '<h1 class="title" id="tag-class-attrs">Bonjour le monde\u00a0!</h1>')
    assert.equal(element('en', 'tag-class-attrs'), '<h1 class="title" id="tag-class-attrs">Hello world!</h1>')
  })

  it('prints a bare `class` when no class is given, and supports `class:list`', () => {
    assert.equal(element('fr', 'no-class'), '<span class id="no-class">Faire un don</span>')
    assert.equal(element('fr', 'class-list'), '<span class="a b" id="class-list">Faire un don</span>')
  })

  it('translates the `text` prop, trims the slot text, and fills `args` in `is:raw` text', () => {
    assert.equal(element('fr', 'text-prop'), '<span class id="text-prop">Faire un don</span>')
    assert.equal(element('fr', 'indented'), '<span class id="indented">Faire un don</span>')
    assert.equal(element('fr', 'args'), '<p class id="args">Lisez <a href="/faq">la FAQ</a>.</p>')
    assert.equal(element('en', 'args'), '<p class id="args">Read <a href="/faq">the FAQ</a>.</p>')
  })

  it('takes the language from the `locale` prop, then `Astro.locals.locale`, then `Astro.currentLocale`', () => {
    assert.equal(element('en', 'locale-prop'), '<span class id="locale-prop">Faire un don</span>')
    // `/es/` is not an Astro i18n locale, so `Astro.currentLocale` is `en` there.
    assert.equal(element('es', 'no-class'), '<span class id="no-class">Donar ahora</span>')
    assert.equal(element('fr/current-locale', 'current-locale'), '<span class id="current-locale">Faire un don</span>')
  })

  it('re-exports the core, which shares its tables with the middleware', () => {
    assert.equal(element('fr', 'frontmatter-L'), '<p id="frontmatter-L">Faire un don</p>')
  })

  it('shows the English text of a string that has no French translation', () => {
    assert.equal(element('fr', 'untranslated'), '<p id="untranslated">Contact us</p>')
  })
})
