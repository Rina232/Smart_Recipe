import { ref, watch, onMounted, type Ref } from 'vue';
import type { ChatStatus } from '@/types/chat';
import { getUserDetails, getUserChatList } from '@/api';

export interface UserChatRow extends Record<string, unknown> {
    id: string;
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

export function useAdminUserDetails(userId: Ref<string>, chatPageSize = 3) {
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
    const totalChatsCount = ref(0);

    async function fetchUserDetails() {
        if (!userId.value) return;
        isLoadingDetails.value = true;
        try {
            const res = await getUserDetails({ userId: Number(userId.value) });
            if (res.ok) {
                const d = res.data as any;
                user.value = {
                    id: String(d.userId),
                    username: d.name ?? d.username ?? '',
                    isAdmin: d.role === 'admin' || Boolean(d.isAdmin),
                    joinedAt: new Date(d.joinedAt ?? d.createdAt),
                    lastSeenAt: new Date(d.lastSeenAt ?? d.lastActivity),
                    stats: {
                        totalChats: d.totalChats ?? d.stats?.totalChats ?? 0,
                        activeChats: d.activeChats ?? d.stats?.activeChats ?? 0,
                        totalMessages: d.totalMessages ?? d.stats?.totalMessages ?? 0,
                        periodMessages: d.periodMessages ?? d.stats?.periodMessages ?? 0,
                    },
                };

                recentActivities.value = (d.recentActivity ?? d.recentActivities ?? []).map(
                    (item: string | RecentActivity, idx: number) =>
                        typeof item === 'string'
                            ? { id: String(idx + 1), text: item }
                            : item
                );
            }
        } finally {
            isLoadingDetails.value = false;
        }
    }

    async function fetchUserChats() {
        if (!userId.value) return;
        isLoadingChats.value = true;
        try {
            const res = await getUserChatList({
                userId: Number(userId.value),
                page: chatPage.value,
                pageSize: chatPageSize,
            } as any);

            if (res.ok) {
                const list = (res.data as any).chats ?? (res.data as any).records ?? [];
                userChats.value = list.map((c: any) => ({
                    id: String(c.chatId ?? c.id),
                    title: c.name ?? c.title,
                    createdAt: new Date(c.createdAt),
                    lastActivity: new Date(c.lastActivity),
                    messagesCount: c.messagesCount ?? 0,
                    status: c.status ?? 'active',
                }));
                totalChatsCount.value =
                    (res.data as any).recordsTotal ?? user.value.stats.totalChats;
            }
        } finally {
            isLoadingChats.value = false;
        }
    }

    watch(userId, () => {
        chatPage.value = 1;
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
