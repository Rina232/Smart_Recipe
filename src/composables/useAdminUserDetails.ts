import { ref, watch, onMounted, type Ref } from 'vue';
import type { ChatStatus } from '@/types/chat';
import { getUserDetails, getUserChatList } from '@/api';

export interface UserChatRow extends Record<string, unknown> {
    id: string;
    chatId: number;
    title: string;
    createdAt: Date;
    lastActivity: Date;
    messagesCount: number;
    status: ChatStatus;
}

export interface RecentActivity {
    id: string;
    text: string;
}

export function useAdminUserDetails(userId: Ref<string>, initialChatPageSize = 3) {
    const isLoadingDetails = ref(false);
    const isLoadingChats = ref(false);

    const user = ref({
        id: userId.value,
        username: '',
        isAdmin: false,
        joinedAt: new Date(),
        lastSeenAt: new Date(),
        stats: {
            totalChats: 0,
            activeChats: 0,
            totalMessages: 0,
            periodMessages: 0,
        },
    });

    const recentActivities = ref<RecentActivity[]>([]);
    const userChats = ref<UserChatRow[]>([]);
    const chatPage = ref(1);
    const chatPageSize = ref(initialChatPageSize);
    const totalChatsCount = ref(0);
    const chatPageCursors = ref<Record<number, number>>({ 1: 0 });

    async function fetchUserDetails() {
        const numericId = Number(userId.value);
        if (!numericId) return;

        isLoadingDetails.value = true;
        try {
            const res = await getUserDetails({ userId: numericId });
            if (res.ok) {
                const d = res.data;
                user.value = {
                    id: String(d.userId),
                    username: d.name,
                    isAdmin: d.role === 'admin',
                    joinedAt: new Date(d.joinDate),
                    lastSeenAt: new Date(d.lastActivity),
                    stats: {
                        totalChats: d.chatsTotal,
                        activeChats: d.activeChats,
                        totalMessages: d.messagesTotal,
                        periodMessages: d.messagesWeekly,
                    },
                };

                recentActivities.value = d.lastActivityRecords.map((text, idx) => ({
                    id: String(idx + 1),
                    text,
                }));
            }
        } finally {
            isLoadingDetails.value = false;
        }
    }

    async function fetchUserChats() {
        const numericId = Number(userId.value);
        if (!numericId) return;

        isLoadingChats.value = true;
        try {
            const lastChatId = chatPageCursors.value[chatPage.value] ?? 0;

            const res = await getUserChatList({
                userId: numericId,
                lastChatId,
            });

            if (res.ok) {
                const mapped: UserChatRow[] = res.data.chats.map((c) => ({
                    id: String(c.chatId),
                    chatId: c.chatId,
                    title: c.name,
                    createdAt: new Date(c.createdAt),
                    lastActivity: new Date(c.lastActivity),
                    messagesCount: c.messages,
                    status: c.status,
                }));

                userChats.value = mapped;
                totalChatsCount.value = res.data.recordsTotal;

                if (
                    chatPage.value === 1 &&
                    mapped.length > 0 &&
                    res.data.recordsTotal > mapped.length
                ) {
                    chatPageSize.value = mapped.length;
                }

                const lastChat = mapped[mapped.length - 1];
                if (lastChat) {
                    chatPageCursors.value[chatPage.value + 1] = lastChat.chatId;
                }
            }
        } finally {
            isLoadingChats.value = false;
        }
    }

    watch(userId, () => {
        chatPage.value = 1;
        chatPageCursors.value = { 1: 0 };
        fetchUserDetails();
        fetchUserChats();
    });

    watch(chatPage, fetchUserChats);

    onMounted(() => {
        fetchUserDetails();
        fetchUserChats();
    });

    return {
        user,
        recentActivities,
        userChats,
        chatPage,
        chatPageSize,
        totalChatsCount,
        isLoadingDetails,
        isLoadingChats,
    };
}
