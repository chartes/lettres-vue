import { createApp } from 'vue';
import App from './App.vue';
import store from './store';
import router from './routes/index';
import VueInputMask from './plugins/vue-Inputmask';

import './assets/sass/main.scss'
import './assets/css/ui-components.css'

const app = createApp(App)
app.use(store)
app.use(VueInputMask)
app.use(router)
app.mount('#app')
