import { createApp, configureCompat } from 'vue';
import App from './App.vue';
import store from './store';
import router from './routes/index';
import VueInputMask from './plugins/vue-Inputmask';

import './assets/sass/main.scss'
import './assets/css/ui-components.css'

// mode de compatibilité vue 2 pendant la migration ; les options sont retirées une à une
configureCompat({
  MODE: 2,
  // les écouteurs posés sur un composant retombent sur son élément racine, comme en vue 3
  INSTANCE_LISTENERS: false,
  // v-model sur un composant utilise modelValue / update:modelValue, comme en vue 3
  COMPONENT_V_MODEL: false,
})

const app = createApp(App)
app.use(store)
app.use(VueInputMask)
app.use(router)
app.mount('#app')
