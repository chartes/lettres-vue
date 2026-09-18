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
  // les observateurs de tableaux déclarent eux-mêmes `deep: true`
  WATCH_ARRAY: false,
  // un attribut lié à `false` est retiré en écrivant `null`
  ATTR_FALSE_VALUE: false,
  // draggable, contenteditable et spellcheck reçoivent des chaînes explicites
  ATTR_ENUMERATED_COERCION: false,
  // class et style passent par $attrs, les composants concernés les reposent sur leur racine
  INSTANCE_ATTRS_CLASS_STYLE: false,
  // les render() restants sont écrits pour vue 3
  RENDER_FUNCTION: false,
})

const app = createApp(App)
app.use(store)
app.use(VueInputMask)
app.use(router)
app.mount('#app')
