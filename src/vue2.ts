import { L, LTags, type TranslationArgs } from './index.ts'

export * from './index.ts'

export interface StringsVue2Options {
  /** Cleans each translation before `<i18n>` renders it as HTML (for example with DOMPurify). Default: none. */
  sanitize?: (html: string) => string
}

// Small structural types instead of Vue 2's types: this file must not import `vue`, which can be Vue 3.
type CreateElement = (tag: string, ...args: unknown[]) => unknown

interface RenderContext {
  props: { args?: TranslationArgs, tag: string, text?: string, compile: boolean }
  data: { attrs?: Record<string, unknown>, domProps?: Record<string, unknown> }
  children?: Array<{ text?: string }>
}

interface CompiledTemplateHelpers {
  _c: CreateElement
  _v: (text: string) => string
}

/** The parts of the Vue 2 constructor that `StringsPlugin` uses. */
interface Vue2Constructor {
  prototype: object
  component (id: string, definition: object): unknown
  // `compile` exists only in the full build (with the template compiler). Only `<i18n compile>` needs it.
  compile (template: string): { render: (this: CompiledTemplateHelpers, ...args: never[]) => unknown }
}

/**
 * Adds `L` and `LTags` to every template and registers the functional `<i18n>` component. `<i18n>` renders
 * `<tag>` with the translation of its text (or of the `text` prop) as HTML. With the `compile` prop, the
 * translation is compiled as a template, so it can contain components such as `<router-link>`.
 */
export const StringsPlugin = {
  install (Vue: Vue2Constructor, options: StringsVue2Options = {}): void {
    const sanitize = options.sanitize ?? ((html: string) => html)
    Object.assign(Vue.prototype, { L, LTags })
    Vue.component('i18n', {
      functional: true,
      props: {
        args: [Object, Array],
        tag: { type: String, default: 'span' },
        text: String,
        compile: Boolean
      },
      render (h: CreateElement, context: RenderContext): unknown {
        const { args, tag } = context.props
        const text = (context.props.text || context.children?.[0]?.text || '').trim()
        const translation = L(text, args || {})
        if (!translation) {
          console.warn('The following i18n text was not translated correctly:', text)
          return h(tag, context.data, text)
        }
        // Prevents reverse tabnabbing when the element is a link that opens in a new tab.
        if (tag === 'a' && context.data.attrs?.target === '_blank') {
          context.data.attrs.rel = 'noopener noreferrer'
        }
        if (context.props.compile) {
          // The compiled render function builds elements with `this._c` and text with `this._v`. These
          // replacements build them with `h` instead, and render the `<wrap>` root as `<tag>` with the
          // component's data (class, attributes, listeners).
          const { render } = Vue.compile('<wrap>' + sanitize(translation) + '</wrap>')
          return render.call({
            _c: (elementTag, ...elementArgs) => elementTag === 'wrap'
              ? h(tag, context.data, ...elementArgs)
              : h(elementTag, ...elementArgs),
            _v: (elementText) => elementText
          })
        }
        context.data.domProps = { ...context.data.domProps, innerHTML: sanitize(translation) }
        return h(tag, context.data)
      }
    })
  }
}
