import { createRouter, createWebHistory } from 'vue-router';
import { accessGuard } from './guards';
import { Access } from './types';
import type { AppRoute } from './types';

import MainLayout from '@/layouts/MainLayout.vue';
import AdminOverview from '@/pages/AdminOverview.vue';
import UserDetails from '@/pages/UserDetails.vue';
import Login from '@/pages/Login.vue';
import Register from '@/pages/Register.vue';
import ChatNew from '@/pages/ChatNew.vue';
import Chat from '@/pages/Chat.vue';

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
        path: '/',
        component: MainLayout,
        name: 'main-layout',
        redirect: { name: 'chat-new' },
        meta: {
            access: Access.Everyone,
        },
        children: [
            {
                path: 'chat/new',
                component: ChatNew,
                name: 'chat-new',
                meta: {
                    access: Access.Everyone,
                },
            },
            {
                path: 'chat/:chatId',
                component: Chat,
                name: 'chat',
                meta: {
                    access: Access.Everyone,
                },
            },
            {
                path: 'admin/overview',
                component: AdminOverview,
                name: 'admin-overview',
                meta: {
                    access: Access.AdminOnly,
                },
            },
            {
                path: 'admin/user/:userId',
                component: UserDetails,
                name: 'admin-user-view',
                meta: {
                    access: Access.AdminOnly,
                },
            },
        ],
    },
];

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});

router.beforeEach(accessGuard);
