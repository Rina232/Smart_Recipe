import { defineStore } from 'pinia';
import { guestChatStorage } from '@/storage/guestChat';
import type { LoginData } from './types';
import type { User } from '@/types/user';
import { GUEST } from '@/types/user';
import { Access } from '@/router/types';
import { getMe } from '@/api';

interface State {
    user: User;
}

let restorePromise: Promise<void> | null = null;

export const useUserStore = defineStore('user', {
    state: (): State => ({
        user: GUEST,
    }),

    getters: {
        isGuest: (state) => {
            return state.user.role === 'guest';
        },

        isAdmin: (state) => {
            return state.user.role === 'admin';
        },
    },

    actions: {
        restoreSession(): Promise<void> {
            // Если пользователь уже авторизован вручную — запрос не нужен
            if (!this.isGuest) {
                restorePromise = Promise.resolve();
                return restorePromise;
            }

            // Возвращаем уже запущенный/завершённый промис, чтобы попытка была строго одна
            if (!restorePromise) {
                restorePromise = (async () => {
                    const result = await getMe();
                    if (result.ok) {
                        this.user = { ...result.data };
                    }
                })();
            }

            return restorePromise;
        },

        loginAsGuest() {
            this.user = { ...GUEST };
        },

        checkAccess(requiredAccess: Access): boolean {
            switch (requiredAccess) {
                case Access.Everyone:
                    return true;
                case Access.GuestOnly:
                    return this.isGuest;
                case Access.AdminOnly:
                    return this.isAdmin;
                default:
                    return false;
            }
        },

        login(data: LoginData) {
            guestChatStorage.clear();
            this.user = { ...data };
            restorePromise = Promise.resolve();
        },

        logout() {
            guestChatStorage.clear();
            this.user = { ...GUEST };
            restorePromise = Promise.resolve();
        },
    },
});
