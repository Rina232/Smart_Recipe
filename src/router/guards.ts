import { useUserStore } from '@/stores/user';
import type { NavigationGuard } from 'vue-router';
import { Access } from './types';

export const accessGuard: NavigationGuard = async (to) => {
    const store = useUserStore();

    if (store.isGuest) {
        await store.restoreSession();
    }

    if (store.checkAccess(to.meta.access)) return true;

    if (to.meta.access === Access.AdminOnly) {
        return store.isGuest ? { name: 'login' } : { name: 'chat-new' };
    }

    if (to.meta.access === Access.GuestOnly) {
        return { name: 'chat-new' };
    }

    return { name: 'login' };
};
