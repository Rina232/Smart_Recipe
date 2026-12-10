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

// Shared across NewChatView -> Chat.vue navigation for guest sessions
const sharedGuestMessages = ref<ChatHistoryMessage[]>([]);

export function useUserChats(autoFetchList = true) {
    const sidebarChats = ref<ChatSummary[]>([]);
    const messages = ref<ChatHistoryMessage[]>([]);
    const isLoadingList = ref(false);
    const isLoadingChat = ref(false);
    const isSending = ref(false);

    async function fetchChatList() {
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
        if (isGuest) {
            messages.value = [...sharedGuestMessages.value];
            return;
        }

        const numericId = Number(chatId);
        if (!numericId || Number.isNaN(numericId)) return;

        isLoadingChat.value = true;
        try {
            const res = await getChatDetails({ chatId: numericId });
            if (res.ok) {
                messages.value = res.data.messages;
            } else {
                console.warn('Failed to load chat details:', res.message);
                messages.value = [];
            }
        } finally {
            isLoadingChat.value = false;
        }
    }

    async function startNewChat(prompt: string, isGuest = false): Promise<string | null> {
        isSending.value = true;
        try {
            if (isGuest) {
                sharedGuestMessages.value = [
                    { sender: 'user', messageId: Date.now(), message: prompt },
                ];
                const replyRes = await sendGuestMessage({ content: prompt });
                if (replyRes.ok) {
                    sharedGuestMessages.value.push(replyRes.data.message);
                }
                messages.value = [...sharedGuestMessages.value];
                return 'guest';
            }

            const createRes = await createChat({ message: prompt });
            if (!createRes.ok) return null;

            const newId = String(createRes.data.chatId);
            sidebarChats.value.unshift({
                id: newId,
                title: createRes.data.name,
            });

            await sendMessage({
                chatId: createRes.data.chatId,
                content: prompt,
            });

            return newId;
        } finally {
            isSending.value = false;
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
        if (isGuest) sharedGuestMessages.value.push(optimisticUserMsg);

        try {
            const res = isGuest
                ? await sendGuestMessage({ content })
                : await sendMessage({ chatId: Number(chatId), content });

            if (res.ok) {
                messages.value.push(res.data.message);
                if (isGuest) sharedGuestMessages.value.push(res.data.message);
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
        if (isGuest) sharedGuestMessages.value.push(userChoiceMsg);

        try {
            const res = isGuest
                ? await sendGuestFollowUp({ optionId })
                : await sendFollowUp({ chatId: Number(chatId), optionId });

            if (res.ok) {
                messages.value.push(res.data.message);
                if (isGuest) sharedGuestMessages.value.push(res.data.message);
            }
        } finally {
            isSending.value = false;
        }
    }

    async function removeChat(chatId: string) {
        const res = await deleteChat({ chatId: Number(chatId) });
        if (res.ok) {
            sidebarChats.value = sidebarChats.value.filter((c) => c.id !== chatId);
        }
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
