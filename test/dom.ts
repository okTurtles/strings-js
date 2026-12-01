// Vue reads `document` (Vue 2 also `window`) when it loads, so a test file must import this module before
// it imports Vue.
import { after } from 'node:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register()

// Closing the window cancels its timers (Vue's dev build waits 3 s for devtools), so the test process can exit.
after(() => GlobalRegistrator.unregister())
