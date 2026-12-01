import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { assertExtractedKeys, assertStringsFile, extractStrings, prepareApp, readJson, runLines } from './helpers.ts'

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
    return runLines(process.execPath, ['src/main.js', lang], app)
  }

  before(() => {
    app = prepareApp('js-app')
    extractStrings(app)
  })

  it('extracts the `L()` string literals, and skips template literals and variables', () => {
    assertExtractedKeys(app, [...Object.keys(french), untranslated])
  })

  it('marks the new string as missing in `french.strings`, and keeps the translations', () => {
    assertStringsFile(app, 'french', french, { key: untranslated, file: 'main.js' })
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
