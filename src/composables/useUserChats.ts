import { ref, onMounted } from 'vue';
import type { ChatSummary } from '@/components/SidePanel.vue';
import type { ChatHistoryMessage } from '@/types/chat';
import {
    getChatList,
    createChat,
    deleteChat,
    renameChat,
    getChatDetails,
    sendMessage,
    sendFollowUp,
    sendGuestMessage,
    sendGuestFollowUp,
} from '@/api';
import { useUserStore } from '@/stores/user';
import { guestChatStorage, GUEST_CHAT_ROUTE_ID } from '@/storage/guestChat';

const sharedSidebarChats = ref<ChatSummary[]>([]);
const sharedGuestMessages = ref<ChatHistoryMessage[]>(guestChatStorage.get()?.messages ?? []);
const sharedActiveMessages = ref<ChatHistoryMessage[]>([]);
const sharedIsSending = ref(false);
const activeStreamChatId = ref<string | null>(null);

export function useUserChats(autoFetchList = true) {
    const userStore = useUserStore();
    const sidebarChats = sharedSidebarChats;
    const messages = sharedActiveMessages;
    const isLoadingList = ref(false);
    const isLoadingChat = ref(false);
    const isSending = sharedIsSending;

    async function fetchChatList() {
        if (userStore.isGuest) {
            const saved = guestChatStorage.get();
            sidebarChats.value = saved
                ? [{ id: GUEST_CHAT_ROUTE_ID, title: saved.name }]
                : [];
            return;
        }

        isLoadingList.value = true;
        try {
            const res = await getChatList();
            if (res.ok) {
                sidebarChats.value = res.data.chats.map((c) => ({
                    id: String(c.chatId),
                    title: c.name,
                }));
            }
        } finally {
            isLoadingList.value = false;
        }
    }

    async function loadChatDetails(chatId: string, isGuest = false) {
        if (isGuest || chatId === GUEST_CHAT_ROUTE_ID) {
            if (activeStreamChatId.value === GUEST_CHAT_ROUTE_ID && isSending.value) {
                messages.value = [...sharedGuestMessages.value];
                return;
            }
            const saved = guestChatStorage.get();
            sharedGuestMessages.value = saved ? [...saved.messages] : [];
            messages.value = [...sharedGuestMessages.value];
            return;
        }

        // If this chat is currently awaiting its initial LLM reply from ChatNew, keep optimistic state
        if (activeStreamChatId.value === chatId && isSending.value) {
            return;
        }

        const numericId = Number(chatId);
        if (!numericId || Number.isNaN(numericId)) return;

        isLoadingChat.value = true;
        messages.value = [];
        try {
            const res = await getChatDetails({ chatId: numericId });
            if (res.ok) {
                messages.value = res.data.messages;
            } else {
                messages.value = [];
            }
        } finally {
            isLoadingChat.value = false;
        }
    }

    async function startNewChat(
        prompt: string,
        isGuest = false,
        onCreated?: (chatId: string) => void
    ): Promise<string | null> {
        if (isGuest && guestChatStorage.exists()) {
            onCreated?.(GUEST_CHAT_ROUTE_ID);
            return GUEST_CHAT_ROUTE_ID;
        }

        isSending.value = true;
        const userMsg: ChatHistoryMessage = {
            sender: 'user',
            messageId: Date.now(),
            message: prompt,
        };

        try {
            if (isGuest) {
                const created = guestChatStorage.create(prompt);
                guestChatStorage.appendMessages([userMsg]);

                sidebarChats.value = [{ id: GUEST_CHAT_ROUTE_ID, title: created.name }];
                sharedGuestMessages.value = [userMsg];
                messages.value = [userMsg];
                activeStreamChatId.value = GUEST_CHAT_ROUTE_ID;
                onCreated?.(GUEST_CHAT_ROUTE_ID);

                const replyRes = await sendGuestMessage({ content: prompt });
                if (replyRes.ok) {
                    const updated = guestChatStorage.appendMessages([replyRes.data.message]);
                    sharedGuestMessages.value = updated
                        ? [...updated.messages]
                        : [...sharedGuestMessages.value, replyRes.data.message];
                    messages.value = [...sharedGuestMessages.value];
                }
                return GUEST_CHAT_ROUTE_ID;
            }

            const createRes = await createChat({ message: prompt });
            if (!createRes.ok) return null;

            const newId = String(createRes.data.chatId);
            sidebarChats.value.unshift({
                id: newId,
                title: createRes.data.name,
            });

            messages.value = [userMsg];
            activeStreamChatId.value = newId;
            onCreated?.(newId);

            const replyRes = await sendMessage({
                chatId: createRes.data.chatId,
                content: prompt,
            });
            if (replyRes.ok) {
                messages.value.push(replyRes.data.message);
            }

            return newId;
        } finally {
            isSending.value = false;
            activeStreamChatId.value = null;
        }
    }

    async function postMessage(chatId: string, content: string, isGuest = false) {
        isSending.value = true;
        const optimisticUserMsg: ChatHistoryMessage = {
            sender: 'user',
            messageId: Date.now(),
            message: content,
        };
        messages.value.push(optimisticUserMsg);
        if (isGuest) {
            sharedGuestMessages.value.push(optimisticUserMsg);
            guestChatStorage.appendMessages([optimisticUserMsg]);
        }

        try {
            const res = isGuest
                ? await sendGuestMessage({ content })
                : await sendMessage({ chatId: Number(chatId), content });

            if (res.ok) {
                messages.value.push(res.data.message);
                if (isGuest) {
                    sharedGuestMessages.value.push(res.data.message);
                    guestChatStorage.appendMessages([res.data.message]);
                }
            }
        } finally {
            isSending.value = false;
        }
    }

    async function selectRecipeOption(chatId: string, optionId: number, title: string, isGuest = false) {
        isSending.value = true;
        const userChoiceMsg: ChatHistoryMessage = {
            sender: 'user',
            messageId: Date.now(),
            message: `Покажи рецепт «${title}»`,
        };
        messages.value.push(userChoiceMsg);
        if (isGuest) {
            sharedGuestMessages.value.push(userChoiceMsg);
            guestChatStorage.appendMessages([userChoiceMsg]);
        }

        try {
            const res = isGuest
                ? await sendGuestFollowUp({ optionId })
                : await sendFollowUp({ chatId: Number(chatId), optionId });

            if (res.ok) {
                messages.value.push(res.data.message);
                if (isGuest) {
                    sharedGuestMessages.value.push(res.data.message);
                    guestChatStorage.appendMessages([res.data.message]);
                }
            }
        } finally {
            isSending.value = false;
        }
    }

    async function removeChat(chatId: string): Promise<boolean> {
        if (userStore.isGuest || chatId === GUEST_CHAT_ROUTE_ID) {
            guestChatStorage.clear();
            sharedGuestMessages.value = [];
            messages.value = [];
            sidebarChats.value = [];
            return true;
        }

        const res = await deleteChat({ chatId: Number(chatId) });
        if (res.ok) {
            sidebarChats.value = sidebarChats.value.filter((c) => c.id !== chatId);
            return true;
        }
        return false;
    }

    async function updateChatTitle(chatId: string, name: string) {
        const res = await renameChat({ chatId: Number(chatId), name });
        if (res.ok) {
            const target = sidebarChats.value.find((c) => c.id === chatId);
            if (target) target.title = res.data.name;
        }
    }

    if (autoFetchList) {
        onMounted(fetchChatList);
    }

    return {
        sidebarChats,
        messages,
        isLoadingList,
        isLoadingChat,
        isSending,
        fetchChatList,
        loadChatDetails,
        startNewChat,
        postMessage,
        selectRecipeOption,
        removeChat,
        updateChatTitle,
    };
}
