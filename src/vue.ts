import { Text, defineComponent, h, inject, type App, type DefineComponent, type InjectionKey, type PropType } from 'vue'
import { L, LTags, type TranslationArgs, type TranslationFn } from './index.ts'

export * from './index.ts'

declare module 'vue' {
  interface ComponentCustomProperties {
    L: TranslationFn
    LTags: typeof LTags
  }
}

export interface StringsVueOptions {
  /** Translator for `<i18n>`, `useL()`, and `L()` in templates. Defaults to `L` (the current language). */
  L?: TranslationFn
}

/** Injection key of the translator that `<i18n>` and `useL()` use. */
export const LKey: InjectionKey<TranslationFn> = Symbol('L')

/** Returns the translator provided under `LKey`, else `L`. Call it in `setup()`. */
export function useL (): TranslationFn {
  return inject(LKey, L)
}

const i18nProps = {
  tag: { type: String, default: 'span' },
  text: { type: String, default: '' },
  args: [Object, Array] as PropType<TranslationArgs>
}

const i18nComponent = defineComponent({
  name: 'I18n',
  props: i18nProps,
  setup (props, { slots }) {
    const translate = useL()
    return () => {
      // Only a Text vnode is slot text: dev builds keep template comments (string `children`), and an element
      // with one text child also has string `children`. The extractor skips both.
      const firstText = slots.default?.().find((child) => child.type === Text)
      const slotText = typeof firstText?.children === 'string' ? firstText.children : ''
      return h(props.tag, { innerHTML: translate((props.text || slotText).trim(), props.args) })
    }
  }
})

// The inferred type passes all of Vue 3.5's `DefineComponent` type parameters. Older Vue 3 versions have fewer,
// so a `.d.ts` with the inferred type would not compile against them.
/**
 * Renders `<tag>` with the translation of the `text` prop (or of the slot text) as its HTML. The translation is
 * not sanitized. Templates must write `<i18n>`: the `strings` extractor only reads that element name.
 */
export const I18n: DefineComponent<typeof i18nProps, {}, {}, {}, {}> = i18nComponent

/** Registers `I18n` and adds `L` and `LTags` to every template. `options.L` is also provided under `LKey`. */
export const StringsPlugin = {
  install (app: App, options: StringsVueOptions = {}): void {
    app.component('I18n', I18n)
    if (options.L) app.provide(LKey, options.L)
    app.config.globalProperties.L = options.L ?? L
    app.config.globalProperties.LTags = LTags
  }
}
