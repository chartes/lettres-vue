import Inputmask from 'inputmask'

// v-mask directive, formerly provided by vue-inputmask whose eval-based
// dist bundle breaks under webpack 5 ("exports is not defined")
export default {
  install(app) {
    app.directive('mask', {
      mounted(el, binding) {
        Inputmask(binding.value).mask(el);
      }
    });
  }
};
