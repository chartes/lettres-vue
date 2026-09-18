import Vue from 'vue';
import App from './App.vue';
import store from './store';
import router from './routes/index';

import './assets/sass/main.scss'
import './assets/css/ui-components.css'


Vue.config.productionTip = false;

new Vue({
  el: '#app',
  store,
  router,
  created () {
   
  },
  render(h) {
    return h(App, {})
  }
});
