import { createApp, configureCompat } from 'vue';
import App from './App.vue';
import store from './store';
import router from './routes/index';
import VueInputMask from './plugins/vue-Inputmask';

import './assets/sass/main.scss'
import './assets/css/ui-components.css'

// mode de compatibilité vue 2 pendant la migration ; les options seront retirées une à une
configureCompat({ MODE: 2 })

const app = createApp(App)
app.use(store)
app.use(VueInputMask)
app.use(router)
app.mount('#app')
