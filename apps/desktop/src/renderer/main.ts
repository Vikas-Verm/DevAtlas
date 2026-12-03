import { createApp } from 'vue';
import { QBtn, QCard, QCardActions, QCardSection, QInput, QSelect, Quasar } from 'quasar';
import 'quasar/src/css/index.sass';
import '@devatlas/design-tokens/tokens.css';
import App from './App.vue';

createApp(App)
  .use(Quasar, {})
  .component('QBtn', QBtn)
  .component('QCard', QCard)
  .component('QCardActions', QCardActions)
  .component('QCardSection', QCardSection)
  .component('QInput', QInput)
  .component('QSelect', QSelect)
  .mount('#app');
