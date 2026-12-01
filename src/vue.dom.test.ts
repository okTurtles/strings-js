import '../test/dom.ts'
import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp, nextTick, reactive } from 'vue'
import { StringsPlugin, setLanguage, setTranslationLoaders } from './vue.ts'

it('<i18n> translates again when its text or args change', async () => {
  setTranslationLoaders({ fr: async () => ({ 'Hello {name}': 'Bonjour {name}', 'Bye {name}': 'Au revoir {name}' }) })
  await setLanguage('fr')
  const state = reactive({ text: 'Hello {name}', name: 'Ana' })
  const root = document.createElement('div')
  const app = createApp({ setup: () => state, template: '<i18n :text="text" :args="{ name }" />' })
  const warnings: string[] = []
  app.config.warnHandler = (message) => { warnings.push(message) }
  app.use(StringsPlugin).mount(root)
  assert.equal(root.innerHTML, '<span>Bonjour Ana</span>')

  state.name = 'Bo'
  await nextTick()
  assert.equal(root.innerHTML, '<span>Bonjour Bo</span>')

  state.text = 'Bye {name}'
  await nextTick()
  assert.equal(root.innerHTML, '<span>Au revoir Bo</span>')
  assert.deepEqual(warnings, [])
})
