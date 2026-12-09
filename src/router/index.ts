import { createMemoryHistory, createRouter } from 'vue-router';
import { accessGuard } from './guards';
import { createWebHistory } from 'vue-router';
import { useUserStore } from '@/stores/user';

import AdminOverview from '@/pages/AdminOverview/AdminOverview.vue';
import Chat from '@/pages/Chat/Chat.vue';
import Login from '@/pages/Login/Login.vue';
import Register from '@/pages/Register/Register.vue';

import { Access } from './types';

import type { AppRoute } from './types';
import UserDetails from '@/pages/UserDetails/UserDetails.vue';

const routes: AppRoute[] = [
    {
        path: '/login',
        component: Login,
        name: 'login',
        meta: {
            access: Access.GuestOnly,
        },
    },
    {
        path: '/register',
        component: Register,
        name: 'register',
        meta: {
            access: Access.GuestOnly,
        },
    },
    {
        path: '/chat/new',
        component: Chat,
        name: 'chat-new',
        meta: {
            access: Access.Everyone,
        },
    },
    {
        path: '/chat/:chatId',
        component: Chat,
        name: 'chat',
        meta: {
            access: Access.Everyone,
        },
    },
    {
        path: '/admin/overview',
        component: AdminOverview,
        name: 'admin-overview',
        meta: {
            access: Access.AdminOnly,
        },
    },
    {
        path: '/admin/user/:userId',
        component: UserDetails,
        name: 'admin-user-view',
        meta: {
            access: Access.AdminOnly,
        },
    },
];

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});

router.beforeEach(accessGuard);
