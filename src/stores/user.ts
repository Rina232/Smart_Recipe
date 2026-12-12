import { defineStore } from "pinia"
import type { LoginData } from "./types";
import type { User } from "@/types/user";
import { GUEST } from "@/types/user";
import { Access } from "@/router/types";

interface State {
    user: User;
}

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
        loginAsGuest() {
            this.user = { ...GUEST }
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
                    return false
            }
        },

        login(data: LoginData) {
            this.user = { ...data };
        },

        logout() {
            this.user = { ...GUEST }
        }
    }
})
