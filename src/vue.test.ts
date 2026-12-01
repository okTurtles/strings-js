import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { createSSRApp, defineComponent, h, type App } from 'vue'
import { renderToString } from 'vue/server-renderer'
import {
  I18n, LKey, StringsPlugin, loadTranslationTable, setLanguage, setTranslationLoaders, useL, useTranslation
} from './vue.ts'

const french = {
  'Donate now': 'Faire un don',
  'Hello {name}': 'Bonjour {name}',
  'Read {a_}the FAQ{_a}.': 'Lisez {a_}la FAQ{_a}.'
}
const spanish = { 'Donate now': 'Donar ahora' }

// Uses the translator from `useL()`, like the site's components.
const UsesL = defineComponent({
  setup () {
    const L = useL()
    return () => h('em', L('Donate now'))
  }
})

// Renders `template` the way Astro renders Vue components: with templates compiled in SSR mode.
async function render (template: string, setup: (app: App) => void): Promise<string> {
  const app = createSSRApp({ template, components: { UsesL } })
  const warnings: string[] = []
  app.config.warnHandler = (message) => { warnings.push(message) }
  setup(app)
  const html = await renderToString(app)
  assert.deepEqual(warnings, [])
  return html
}

describe('Vue 3 entry (SSR)', () => {
  before(async () => {
    setTranslationLoaders({ fr: async () => french, es: async () => spanish })
    await Promise.all([setLanguage('fr'), loadTranslationTable('es')])
  })

  it('StringsPlugin without options: <i18n>, L(), LTags(), and useL() use the current language', async () => {
    const html = await render(
      '<div><i18n>Donate now</i18n><p :title="L(\'Donate now\')">{{ L(\'Hello {name}\', { name: \'Ana\' }) }}</p>' +
      '<i18n :args="LTags(\'a\')">Read {a_}the FAQ{_a}.</i18n><UsesL /></div>',
      (app) => { app.use(StringsPlugin) }
    )
    assert.equal(
      html,
      '<div><span>Faire un don</span><p title="Faire un don">Bonjour Ana</p>' +
      '<span>Lisez <a>la FAQ</a>.</span><em>Faire un don</em></div>'
    )
  })

  it('StringsPlugin with a translator: <i18n>, L(), and useL() use that translator', async () => {
    const html = await render(
      '<div><i18n>Donate now</i18n><p>{{ L(\'Donate now\') }}</p><UsesL /></div>',
      (app) => { app.use(StringsPlugin, { L: useTranslation('es') }) }
    )
    assert.equal(html, '<div><span>Donar ahora</span><p>Donar ahora</p><em>Donar ahora</em></div>')
  })

  it('I18n registered by hand uses the translator provided under LKey (site setup)', async () => {
    const html = await render('<div><i18n>Donate now</i18n><UsesL /></div>', (app) => {
      app.component('I18n', I18n)
      app.provide(LKey, useTranslation('es'))
    })
    assert.equal(html, '<div><span>Donar ahora</span><em>Donar ahora</em></div>')
  })

  it('<i18n> renders tag, attributes, the text prop, trimmed slot text, and object or array args', async () => {
    const html = await render(
      '<div><i18n tag="a" class="button" href="/donate">Donate now</i18n>' +
      '<i18n tag="p" text="Donate now">Ignored</i18n>' +
      '<i18n>\n      Donate now\n    </i18n>' +
      '<i18n :args="{ name: \'Ana\' }">Hello {name}</i18n>' +
      '<i18n :args="[\'Ana\']">Hello {0}</i18n></div>',
      (app) => { app.use(StringsPlugin) }
    )
    assert.equal(
      html,
      '<div><a class="button" href="/donate">Faire un don</a><p>Faire un don</p><span>Faire un don</span>' +
      '<span>Bonjour Ana</span><span>Hello Ana</span></div>'
    )
  })

  it('<i18n> translates the slot text after a leading comment, as the extractor does', async () => {
    const html = await render(
      '<div><i18n :args="{ name: \'Ana\' }"><!-- c -->Hello {name}</i18n><i18n><b>x</b></i18n></div>',
      (app) => { app.use(StringsPlugin) }
    )
    assert.equal(html, '<div><span>Bonjour Ana</span><span></span></div>')
  })
})
