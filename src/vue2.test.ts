import '../test/dom.ts'
import assert from 'node:assert/strict'
import { afterEach, before, describe, it, mock } from 'node:test'
import Vue from 'vue2/dist/vue.common.dev.js'
import { StringsPlugin, setLanguage, setTranslationLoaders } from './vue2.ts'

Vue.config.productionTip = false
Vue.config.devtools = false
const warnings: string[] = []
Vue.config.warnHandler = (message) => { warnings.push(message) }

const french = {
  'Donate now': 'Faire un don',
  'Hello {name}': 'Bonjour {name}',
  'Read {a_}the FAQ{_a}.': 'Lisez {a_}la FAQ{_a}.',
  'Click here': 'Cliquez <b onclick="steal()">ici</b>',
  'Go {r1}home{r2}': 'Aller {r1}à l’accueil{r2}'
}

// A stand-in for DOMPurify: it removes `onclick` attributes, so the tests can see where it ran.
const sanitize = (html: string) => html.replace(/ onclick="[^"]*"/g, '')

function render (template: string, data: Record<string, unknown> = {}, Constructor = Vue): string {
  return new Constructor({ template, data }).$mount().$el.outerHTML
}

describe('Vue 2 entry', () => {
  before(async () => {
    setTranslationLoaders({ fr: async () => french })
    await setLanguage('fr')
    Vue.use(StringsPlugin, { sanitize })
    Vue.component('x-link', { props: ['to'], template: '<a :href="to"><slot /></a>' })
  })

  afterEach(() => {
    assert.deepEqual(warnings.splice(0), [])
  })

  it('<i18n>, L(), and LTags() use the current language', () => {
    const html = render(
      '<div><i18n>Donate now</i18n><p :title="L(\'Donate now\')">{{ L(\'Hello {name}\', { name: \'Ana\' }) }}</p>' +
      '<i18n :args="LTags(\'a\')">Read {a_}the FAQ{_a}.</i18n></div>'
    )
    assert.equal(
      html,
      '<div><span>Faire un don</span><p title="Faire un don">Bonjour Ana</p><span>Lisez <a>la FAQ</a>.</span></div>'
    )
  })

  it('<i18n> renders tag, attributes, the text prop, trimmed slot text, and object or array args', () => {
    const html = render(
      '<div><i18n tag="a" class="button" href="/donate">Donate now</i18n>' +
      '<i18n tag="p" text="Donate now">Ignored</i18n>' +
      '<i18n>\n      Donate now\n    </i18n>' +
      '<i18n :args="{ name: \'Ana\' }">Hello {name}</i18n>' +
      '<i18n :args="[\'Ana\']">Hello {0}</i18n></div>'
    )
    assert.equal(
      html,
      '<div><a href="/donate" class="button">Faire un don</a><p>Faire un don</p><span>Faire un don</span>' +
      '<span>Bonjour Ana</span><span>Hello Ana</span></div>'
    )
  })

  it('<i18n tag="a" target="_blank"> gets rel="noopener noreferrer"', () => {
    const html = render(
      '<div><i18n tag="a" href="/donate" target="_blank">Donate now</i18n><i18n tag="a">Donate now</i18n>' +
      '<i18n target="_blank">Donate now</i18n></div>'
    )
    assert.equal(
      html,
      '<div><a href="/donate" target="_blank" rel="noopener noreferrer">Faire un don</a><a>Faire un don</a>' +
      '<span target="_blank">Faire un don</span></div>'
    )
  })

  it('<i18n compile> renders components in the translation, on a root with the component data', () => {
    const html = render(
      '<div><i18n compile tag="p" class="note" :args="links">Go {r1}home{r2}</i18n></div>',
      { links: { r1: '<x-link to="/home">', r2: '</x-link>' } }
    )
    assert.equal(html, '<div><p class="note">Aller <a href="/home">à l’accueil</a></p></div>')
  })

  it('the sanitize option cleans the translation, with and without compile', () => {
    const html = render('<div><i18n>Click here</i18n><i18n compile>Click here</i18n></div>')
    assert.equal(html, '<div><span>Cliquez <b>ici</b></span><span>Cliquez <b>ici</b></span></div>')
  })

  it('without the sanitize option, the translation is rendered as it is', () => {
    const LocalVue = Vue.extend()
    LocalVue.use(StringsPlugin)
    assert.equal(render('<i18n>Click here</i18n>', {}, LocalVue), '<span>Cliquez <b onclick="steal()">ici</b></span>')
  })

  it('an empty translation logs a warning and renders the text', (t) => {
    const warn = mock.method(console, 'warn', () => {})
    t.after(() => warn.mock.restore())
    assert.equal(render('<i18n>{name}</i18n>'), '<span>{name}</span>')
    assert.deepEqual(warn.mock.calls.map((call) => call.arguments), [
      ['The following i18n text was not translated correctly:', '{name}']
    ])
  })
})
