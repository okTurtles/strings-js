import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { extractStrings, prepareApp, readJson, readText, run } from './helpers.ts'

const french = {
  'Are you sure?': 'Êtes-vous sûr ?',
  'Hello world': 'Bonjour le monde',
  'Hello {name}!': 'Bonjour {name} !',
  'Read {a_}the FAQ{_a}.': 'Lisez {a_}la FAQ{_a}.',
  '{0} of {1} files': '{0} fichiers sur {1}'
}
const untranslated = 'Logout'

describe('JavaScript app (Node ESM, test/fixtures/js-app)', () => {
  let app = ''

  // Prints one line per message of `src/main.js` in `lang`.
  function output (lang: string): string[] {
    return run(process.execPath, ['src/main.js', lang], app).trimEnd().split('\n')
  }

  before(() => {
    app = prepareApp('js-app')
    extractStrings(app)
  })

  it('extracts the `L()` string literals, and skips template literals and variables', () => {
    const keys = [...Object.keys(french), untranslated]
    assert.deepEqual(readJson(app, 'strings/english.json'), Object.fromEntries(keys.map(key => [key, key])))
  })

  it('marks the new string as missing in `french.strings`, and keeps the translations', () => {
    const strings = readText(app, 'strings/french.strings')
    assert.match(strings, /^\/\* MISSING TRANSLATION - main\.js \*\/\n"Logout" = "Logout";$/m)
    assert.equal(strings.match(/MISSING TRANSLATION/g)?.length, 1)
    for (const [key, value] of Object.entries(french)) assert.ok(strings.includes(`"${key}" = "${value}";`), key)
    assert.deepEqual(readJson(app, 'strings/french.json'), { ...french, [untranslated]: untranslated })
  })

  it('shows French for `fr-CA`, and the English text of the untranslated string', () => {
    assert.deepEqual(output('fr-CA'), [
      'Bonjour le monde',
      'Bonjour Ana\u00a0!',
      '3 fichiers sur 10',
      'Lisez <a href="/faq">la FAQ</a>.',
      'Êtes-vous sûr\u00a0?',
      'Logout',
      '2 new messages',
      'Not extracted: variable'
    ])
  })

  it('shows English for `en` and for a language without a loader', () => {
    const english = [
      'Hello world',
      'Hello Ana!',
      '3 of 10 files',
      'Read <a href="/faq">the FAQ</a>.',
      'Are you sure?',
      'Logout',
      '2 new messages',
      'Not extracted: variable'
    ]
    assert.deepEqual(output('en'), english)
    assert.deepEqual(output('de'), english)
  })
})
