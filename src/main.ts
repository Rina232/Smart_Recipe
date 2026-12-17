import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { router } from './router';
import { useUserStore } from '@/stores/user';

import '@/scss/reset.scss';
import '@/scss/typography.scss';
import '@/scss/global.scss';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);

const userStore = useUserStore(pinia);
await userStore.restoreSession();

app.use(router);
await router.isReady();

app.mount('#app');
