import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { extractStrings, prepareApp, readJson, readText, run, tscBin } from './helpers.ts'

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
    const keys = Object.keys(spanish)
    assert.deepEqual(readJson(app, 'strings/english.json'), Object.fromEntries(keys.map(key => [key, key])))
  })

  it('writes a table for each language, with the English text for the untranslated string', () => {
    assert.match(readText(app, 'strings/french.strings'), /^\/\* MISSING TRANSLATION - main\.ts \*\/\n"Logout"/m)
    assert.doesNotMatch(readText(app, 'strings/spanish.strings'), /MISSING TRANSLATION/)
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
      assert.deepEqual(run(process.execPath, ['build/src/main.js'], app).trimEnd().split('\n'), [
        '3 mensajes sin leer',
        'Bienvenue\u00a0! | Bonjour Ana, votre compte est prêt. | Logout',
        '¡Bienvenido! | Hola Bruno, tu cuenta está lista. | Cerrar sesión',
        'Welcome! | Hello Chen, your account is ready. | Logout',
        'Cerrar sesión'
      ])
    })
  })
})
