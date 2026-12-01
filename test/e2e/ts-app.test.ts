import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { assertExtractedKeys, assertStringsFile, extractStrings, prepareApp, readJson, run, runLines, tscBin } from './helpers.ts'

const spanish = {
  'Hello {name}, your account is ready.': 'Hola {name}, tu cuenta está lista.',
  Logout: 'Cerrar sesión',
  'Welcome!': '¡Bienvenido!',
  '{count} unread messages': '{count} mensajes sin leer'
}
const french = {
  'Hello {name}, your account is ready.': 'Bonjour {name}, votre compte est prêt.',
  'Welcome!': 'Bienvenue !',
  '{count} unread messages': '{count} messages non lus'
}
const untranslatedInFrench = 'Logout'

describe('TypeScript app (tsc, test/fixtures/ts-app)', () => {
  let app = ''

  before(() => {
    app = prepareApp('ts-app')
    extractStrings(app)
  })

  it('extracts the `L()` strings of `.ts` files, also from a local translator named `L`', () => {
    assertExtractedKeys(app, Object.keys(spanish))
  })

  it('writes a table for each language, with the English text for the untranslated string', () => {
    assertStringsFile(app, 'french', french, { key: untranslatedInFrench, file: 'main.ts' })
    assertStringsFile(app, 'spanish', spanish)
    assert.deepEqual(readJson(app, 'strings/french.json'), { ...french, [untranslatedInFrench]: untranslatedInFrench })
    assert.deepEqual(readJson(app, 'strings/spanish.json'), spanish)
  })

  describe('built with `tsc`', () => {
    // `tsconfig.json` is strict with `skipLibCheck: false`, and `src/type-checks.ts` has `@ts-expect-error` lines,
    // so the build also checks the types of the package.
    before(() => {
      run(process.execPath, [tscBin, '-p', '.'], app)
    })

    it('translates into the language of each user while `L` stays in Spanish', () => {
      assert.deepEqual(runLines(process.execPath, ['build/src/main.js'], app), [
        '3 mensajes sin leer',
        'Bienvenue\u00a0! | Bonjour Ana, votre compte est prêt. | Logout',
        '¡Bienvenido! | Hola Bruno, tu cuenta está lista. | Cerrar sesión',
        'Welcome! | Hello Chen, your account is ready. | Logout',
        'Cerrar sesión'
      ])
    })
  })
})
