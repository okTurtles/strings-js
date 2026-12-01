import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { LTags, template } from './index.ts'
import type { TranslationLoader, TranslationTable } from './index.ts'

type Core = typeof import('./index.ts')

let instanceCount = 0

// Each test gets its own module instance, so the loader registry, the table cache, and the current language
// start empty.
async function freshCore (): Promise<Core> {
  return await import(`./index.ts?instance=${++instanceCount}`)
}

function deferred (): { promise: Promise<TranslationTable>, resolve: (table: TranslationTable) => void } {
  let resolve: (table: TranslationTable) => void = () => {}
  const promise = new Promise<TranslationTable>((_resolve) => { resolve = _resolve })
  return { promise, resolve }
}

const french = { Hello: 'Bonjour', 'Are you ready?': 'Êtes-vous prêt ?' }
const german = { Hello: 'Hallo' }
const tableLoader = (table: TranslationTable): TranslationLoader => async () => table

// Ported from group-income `frontend/common/stringTemplate.test.js`.
describe('template', () => {
  it('Named arguments are replaced', () => {
    assert.equal(template('Hello {name}, how are you?', { name: 'Mark' }), 'Hello Mark, how are you?')
  })
  it('Named arguments at the start of strings are replaced', () => {
    assert.equal(template('{likes} people have liked this', { likes: 123 }), '123 people have liked this')
  })
  it('Named arguments at the end of string are replaced', () => {
    assert.equal(template('Please respond by {date}', { date: '01/01/2015' }), 'Please respond by 01/01/2015')
  })
  it('Multiple named arguments are replaced', () => {
    assert.equal(
      template('Hello {name}, you have {emails} new messages', { name: 'Anna', emails: 5 }),
      'Hello Anna, you have 5 new messages'
    )
  })
  it('Missing named arguments become 0 characters', () => {
    assert.equal(template('Hello{name}, how are you?', {}), 'Hello, how are you?')
  })
  it('Named arguments can be escaped', () => {
    assert.equal(template('Hello {{name}}, how are you?', { name: 'Mark' }), 'Hello {name}, how are you?')
  })
  it('Array arguments are replaced', () => {
    assert.equal(template('Hello {0}, how are you?', ['Mark']), 'Hello Mark, how are you?')
  })
  it('Array arguments at the start of strings are replaced', () => {
    assert.equal(template('{0} people have liked this', [123]), '123 people have liked this')
  })
  it('Array arguments at the end of string are replaced', () => {
    assert.equal(template('Please respond by {0}', ['01/01/2015']), 'Please respond by 01/01/2015')
  })
  it('Multiple array arguments are replaced', () => {
    assert.equal(
      template('Hello {0}, you have {1} new messages', ['Anna', 5]),
      'Hello Anna, you have 5 new messages'
    )
  })
  it('Missing array arguments become 0 characters', () => {
    assert.equal(template('Hello{0}, how are you?', []), 'Hello, how are you?')
  })
  it('Array arguments can be escaped', () => {
    assert.equal(template('Hello {{0}}, how are you?', ['Mark']), 'Hello {0}, how are you?')
  })
  it('Array keys are not accessible', () => {
    assert.equal(template('Function{splice}', []), 'Function')
  })
  it('Listed arguments are replaced', () => {
    assert.equal(template('Hello {0}, how are you?', 'Mark'), 'Hello Mark, how are you?')
  })
  it('Listed arguments at the start of strings are replaced', () => {
    assert.equal(template('{0} people have liked this', 123), '123 people have liked this')
  })
  it('Listed arguments at the end of string are replaced', () => {
    assert.equal(template('Please respond by {0}', '01/01/2015'), 'Please respond by 01/01/2015')
  })
  it('Multiple listed arguments are replaced', () => {
    assert.equal(
      template('Hello {0}, you have {1} new messages', 'Anna', 5),
      'Hello Anna, you have 5 new messages'
    )
  })
  it('Missing listed arguments become 0 characters', () => {
    assert.equal(template('Hello{1}, how are you?', 'no'), 'Hello, how are you?')
  })
  it('Listed arguments can be escaped', () => {
    assert.equal(template('Hello {{0}}, how are you?', 'Mark'), 'Hello {0}, how are you?')
  })
  it('Allow null data', () => {
    assert.equal(template('Hello{0}', null), 'Hello')
  })
  it('Allow undefined data', () => {
    assert.equal(template('Hello{0}'), 'Hello')
    assert.equal(template('Hello{0}', undefined), 'Hello')
  })
  it('Null keys become 0 characters', () => {
    assert.equal(template('Hello{name}', { name: null }), 'Hello')
    assert.equal(template('Hello{0}', [null]), 'Hello')
    assert.equal(template('Hello{0}{1}{2}', null, null, null), 'Hello')
  })
  it('Undefined keys become 0 characters', () => {
    assert.equal(template('Hello{firstName}{lastName}', { name: undefined }), 'Hello')
    assert.equal(template('Hello{0}{1}', [undefined]), 'Hello')
    assert.equal(template('Hello{0}{1}{2}', undefined, undefined), 'Hello')
  })
  it('Works across multiline strings', () => {
    assert.equal(template('{zero}\n{one}\n{two}', { zero: 'A', one: 'B', two: 'C' }), 'A\nB\nC')
    assert.equal(template('{0}\n{1}\n{2}', ['A', 'B', 'C']), 'A\nB\nC')
    assert.equal(template('{0}\n{1}\n{2}', 'A', 'B', 'C'), 'A\nB\nC')
  })
  it('Allow multiple references', () => {
    const expected = 'onetwothree\nonetwothree\nonetwothree'
    assert.equal(template('{a}{b}{c}\n{a}{b}{c}\n{a}{b}{c}', { a: 'one', b: 'two', c: 'three' }), expected)
    assert.equal(template('{0}{1}{2}\n{0}{1}{2}\n{0}{1}{2}', ['one', 'two', 'three']), expected)
    assert.equal(template('{0}{1}{2}\n{0}{1}{2}\n{0}{1}{2}', 'one', 'two', 'three'), expected)
  })
  it('Template string without arguments', () => {
    assert.equal(template('Hello, how are you?'), 'Hello, how are you?')
  })
  it('Template string with underscores', () => {
    assert.equal(
      template('Hello {FULL_NAME}, how are you?', { FULL_NAME: 'James Bond' }),
      'Hello James Bond, how are you?'
    )
  })
})

describe('LTags', () => {
  it('returns br_ plus an opening and a closing tag for each tag', () => {
    assert.deepEqual(LTags('a', 'strong'), {
      br_: '<br/>',
      a_: '<a>',
      _a: '</a>',
      strong_: '<strong>',
      _strong: '</strong>'
    })
  })
})

describe('L', () => {
  it('returns the key when no language is set', async () => {
    const { L } = await freshCore()
    assert.equal(L('Hello'), 'Hello')
  })

  it('always fills placeholders, even without args', async () => {
    const { L } = await freshCore()
    assert.equal(L('Hello {name}'), 'Hello ')
    assert.equal(L('Hello {length}'), 'Hello ')
    assert.equal(L('Use {{name}} here'), 'Use {name} here')
    assert.equal(L('Hello {name}', { name: 'Ann' }), 'Hello Ann')
    assert.equal(L('Hello {0} and {1}', ['Ann', 'Bob']), 'Hello Ann and Bob')
  })

  it('puts a non-breaking space before ; : ? !', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    assert.equal(L('Ready ? Go !'), 'Ready\u00a0? Go\u00a0!')
    assert.equal(L('Note : {what} ; done', { what: 'x' }), 'Note\u00a0: x\u00a0; done')
    setTranslationLoaders({ fr: tableLoader(french) })
    await setLanguage('fr')
    assert.equal(L('Are you ready?'), 'Êtes-vous prêt\u00a0?')
  })

  it('looks up the key as written before the normalized key', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    setTranslationLoaders({ fr: tableLoader({ 'Total: ': 'Montant : ', 'Total:': 'Total :' }) })
    await setLanguage('fr')
    assert.equal(L('Total: '), 'Montant\u00a0: ')
    assert.equal(L('Total:'), 'Total\u00a0:')
  })

  it('then looks up the key without trailing whitespace and line indentation', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    setTranslationLoaders({ fr: tableLoader({ 'Hello\nworld': 'Bonjour\nle monde' }) })
    await setLanguage('fr')
    assert.equal(L('Hello\n    world  '), 'Bonjour\nle monde')
  })

  it('falls back to the key as written for missing, empty, and inherited entries', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    setTranslationLoaders({ fr: tableLoader({ Empty: '' }) })
    await setLanguage('fr')
    assert.equal(L('Empty'), 'Empty')
    assert.equal(L('Missing'), 'Missing')
    assert.equal(L('Missing\n\t  line \n'), 'Missing\n\t  line \n')
    assert.equal(L('constructor'), 'constructor')
  })
})

describe('setLanguage', () => {
  it('matches tags case-insensitively, then by primary subtag', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    setTranslationLoaders({
      fr: tableLoader(french),
      pt: tableLoader({ Hello: 'Olá (pt)' }),
      'pt-BR': tableLoader({ Hello: 'Olá (pt-BR)' })
    })
    await setLanguage('FR-ca')
    assert.equal(L('Hello'), 'Bonjour')
    await setLanguage('pt-br')
    assert.equal(L('Hello'), 'Olá (pt-BR)')
    await setLanguage('pt-PT')
    assert.equal(L('Hello'), 'Olá (pt)')
    await setLanguage('en-US')
    assert.equal(L('Hello'), 'Hello')
  })

  it('treats a null loader result as an empty table', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    setTranslationLoaders({ fr: tableLoader(french), de: async () => null })
    await setLanguage('fr')
    await setLanguage('de')
    assert.equal(L('Hello'), 'Hello')
  })

  it('keeps the previous language when loading fails, and retries on the next call', async (t) => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    const failure = new Error('offline')
    const germanLoader = t.mock.fn<TranslationLoader>(async () => { throw failure })
    setTranslationLoaders({ fr: tableLoader(french), de: germanLoader })
    await setLanguage('fr')
    await assert.rejects(setLanguage('de'), failure)
    assert.equal(L('Hello'), 'Bonjour')
    germanLoader.mock.mockImplementation(async () => german)
    await setLanguage('de')
    assert.equal(L('Hello'), 'Hallo')
    assert.equal(germanLoader.mock.callCount(), 2)
  })

  it('lets the last call win when calls overlap', async () => {
    const { L, setLanguage, setTranslationLoaders } = await freshCore()
    const slowFrench = deferred()
    setTranslationLoaders({ fr: () => slowFrench.promise, de: tableLoader(german) })
    const first = setLanguage('fr')
    await setLanguage('de')
    slowFrench.resolve(french)
    await first
    assert.equal(L('Hello'), 'Hallo')
  })

  it('keeps tables that were loaded before the loaders were replaced', async (t) => {
    const { L, loadTranslationTable, setLanguage, setTranslationLoaders } = await freshCore()
    const replacement = t.mock.fn(tableLoader(german))
    setTranslationLoaders({ fr: tableLoader(french) })
    await loadTranslationTable('fr')
    setTranslationLoaders({ fr: replacement })
    await setLanguage('fr')
    assert.equal(L('Hello'), 'Bonjour')
    assert.equal(replacement.mock.callCount(), 0)
  })
})

describe('loadTranslationTable', () => {
  it('calls each loader once, also for concurrent calls', async (t) => {
    const { loadTranslationTable, setTranslationLoaders } = await freshCore()
    const frenchLoader = t.mock.fn(tableLoader(french))
    setTranslationLoaders({ fr: frenchLoader })
    await Promise.all([loadTranslationTable('fr'), loadTranslationTable('fr-FR'), loadTranslationTable('FR')])
    await loadTranslationTable('fr')
    assert.equal(frenchLoader.mock.callCount(), 1)
  })
})

describe('useTranslation', () => {
  it('translates into its own language, independently of L', async () => {
    const { L, loadTranslationTable, setLanguage, setTranslationLoaders, useTranslation } = await freshCore()
    setTranslationLoaders({ fr: tableLoader(french), de: tableLoader(german) })
    await loadTranslationTable('fr')
    await setLanguage('de')
    assert.equal(useTranslation('fr')('Hello'), 'Bonjour')
    assert.equal(L('Hello'), 'Hallo')
  })

  it('uses loaders and tables that arrive after the translator was created', async () => {
    const { loadTranslationTable, setTranslationLoaders, useTranslation } = await freshCore()
    const translate = useTranslation('fr')
    assert.equal(translate('Hello'), 'Hello')
    setTranslationLoaders({ fr: tableLoader(french) })
    assert.equal(translate('Hello'), 'Hello')
    await loadTranslationTable('fr')
    assert.equal(translate('Hello'), 'Bonjour')
  })

  it('follows the current language when lang is omitted', async () => {
    const { setLanguage, setTranslationLoaders, useTranslation } = await freshCore()
    const translate = useTranslation()
    setTranslationLoaders({ fr: tableLoader(french) })
    await setLanguage('fr')
    assert.equal(translate('Hello'), 'Bonjour')
  })
})
