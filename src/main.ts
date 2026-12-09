import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { router } from './router';

import '@/scss/reset.scss'
import '@/scss/typography.scss'
import '@/scss/global.scss'

const app = createApp(App);

app.use(createPinia());

app.use(router);

app.mount('#app');
