import App from './App.vue'
import { createApp } from 'vue'
import { useMatomo } from './configuration/useMatomo'
import { router } from './router'
import { setupWatch } from './state/routeState'
import { initTheme } from './state/themeState'
import { initLocale } from './state/localeState'

import './assets/index.scss'

initTheme()
initLocale()

const app = createApp(App)

app.use(router)
useMatomo(router)

app.mount('#app')

router.isReady().then(() => {
  setupWatch()
})
