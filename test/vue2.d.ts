// Vue 2's full build (with the template compiler) has no types of its own.
declare module 'vue2/dist/vue.common.dev.js' {
  import type { VueConstructor } from 'vue2'
  const Vue: VueConstructor
  export = Vue
}
