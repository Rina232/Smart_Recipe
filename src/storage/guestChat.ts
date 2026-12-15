import { ChatDetailResponseSchema, type ChatDetailResponse } from '@/api/Chat/types';
import type { ChatHistoryMessage } from '@/types/chat';

const STORAGE_KEY = 'smart_recipe_guest_chat';
export const GUEST_CHAT_ROUTE_ID = 'guest';
export const GUEST_CHAT_NUMERIC_ID = 0;

export const guestChatStorage = {
    get(): ChatDetailResponse | null {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;

            const parsed = ChatDetailResponseSchema.safeParse(JSON.parse(raw));
            return parsed.success ? parsed.data : null;
        } catch {
            return null;
        }
    },

    exists(): boolean {
        return this.get() !== null;
    },

    create(firstMessage: string): ChatDetailResponse {
        const trimmed = firstMessage.trim().replace(/\s+/g, ' ');
        const maxLength = 52;
        const name =
            trimmed.length > maxLength
                ? `${trimmed.slice(0, maxLength).trimEnd()}…`
                : trimmed;

        const chat: ChatDetailResponse = {
            chatId: GUEST_CHAT_NUMERIC_ID,
            name,
            messages: [],
        };

        this.save(chat);
        return chat;
    },


    appendMessages(newMessages: ChatHistoryMessage[]): ChatDetailResponse | null {
        const current = this.get();
        if (!current) return null;

        const updated: ChatDetailResponse = {
            ...current,
            messages: [...current.messages, ...newMessages],
        };

        this.save(updated);
        return updated;
    },

    save(chat: ChatDetailResponse): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(chat));
        } catch (error) {
            console.error('Ошибка сохранения гостевого чата в localStorage:', error);
        }
    },

    clear(): void {
        localStorage.removeItem(STORAGE_KEY);
    },
};
