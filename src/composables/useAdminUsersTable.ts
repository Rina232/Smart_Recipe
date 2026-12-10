import { ref, watch, onMounted } from 'vue';
import type { StatPeriod } from '@/components/TimedStatGroup.vue';
import type { TableSortState } from '@/components/DataTable.vue';
import type { FilterOrder } from '@/types/stats';
import type { UserStatsRequest } from '@/api/Stats/types';
import { getTimedUserStats } from '@/api';

const PERIOD_TO_DAYS: Record<StatPeriod, number> = {
    '1d': 1,
    '3d': 3,
    '7d': 7,
    '1m': 30,
};

export interface AdminUserRow extends Record<string, unknown> {
    id: string;
    userId: number;
    name: string;
    totalChats: number;
    activeChats: number;
    totalMessages: number;
    periodMessages: number;
    lastActivity: Date;
}

const COLUMN_TO_FILTER_KEY: Record<string, keyof UserStatsRequest['filters']> = {
    name: 'name',
    totalChats: 'chatsTotal',
    activeChats: 'activeChats',
    totalMessages: 'messagesTotal',
    periodMessages: 'messagesPeriod',
    lastActivity: 'lastActivity',
};

export function useAdminUsersTable(initialPageSize = 5) {
    const searchQuery = ref('');
    const messagesPeriod = ref<StatPeriod>('7d');
    const currentPage = ref(1);
    const pageSize = ref(initialPageSize);
    const sortState = ref<TableSortState>({ key: null, order: 'off' });

    const users = ref<AdminUserRow[]>([]);
    const totalUsersCount = ref(0);
    const isLoading = ref(false);

    const pageCursors = ref<Record<number, number>>({ 1: 0 });
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let skipPageWatch = false;

    async function fetchUsers() {
        isLoading.value = true;
        try {
            const filters: UserStatsRequest['filters'] = {
                name: 'off',
                chatsTotal: 'off',
                activeChats: 'off',
                messagesTotal: 'off',
                messagesPeriod: 'off',
                lastActivity: 'off',
            };

            if (sortState.value.key && sortState.value.order !== 'off') {
                const filterKey = COLUMN_TO_FILTER_KEY[sortState.value.key];
                if (filterKey) {
                    filters[filterKey] = sortState.value.order as FilterOrder;
                }
            }

            const lastUserId = pageCursors.value[currentPage.value] ?? 0;

            const res = await getTimedUserStats({
                timeSpan: PERIOD_TO_DAYS[messagesPeriod.value],
                filters,
                lastUserId,
                query: searchQuery.value,
            });

            if (res.ok) {
                const mapped: AdminUserRow[] = res.data.records.map((rec) => ({
                    id: String(rec.userId),
                    userId: rec.userId,
                    name: rec.name,
                    totalChats: rec.chatsTotal,
                    activeChats: rec.activeChats,
                    totalMessages: rec.messagesTotal,
                    periodMessages: rec.messagesPeriod,
                    lastActivity: new Date(rec.lastActivity),
                }));

                users.value = mapped;
                totalUsersCount.value = res.data.recordsTotal;

                // Sync pageSize to the actual batch size returned on page 1
                if (currentPage.value === 1 && mapped.length > 0 && res.data.recordsTotal > mapped.length) {
                    pageSize.value = mapped.length;
                }

                const lastRecord = mapped[mapped.length - 1];
                if (lastRecord) {
                    pageCursors.value[currentPage.value + 1] = lastRecord.userId;
                }
            }
        } finally {
            isLoading.value = false;
        }
    }

    function resetAndFetch() {
        pageCursors.value = { 1: 0 };
        if (currentPage.value !== 1) {
            skipPageWatch = true;
            currentPage.value = 1;
        }
        fetchUsers();
    }

    watch(searchQuery, () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(resetAndFetch, 300);
    });

    watch([messagesPeriod, sortState], resetAndFetch, { deep: true });

    watch(currentPage, () => {
        if (skipPageWatch) {
            skipPageWatch = false;
            return;
        }
        fetchUsers();
    });

    onMounted(fetchUsers);

    return {
        searchQuery,
        messagesPeriod,
        currentPage,
        pageSize,
        sortState,
        users,
        totalUsersCount,
        isLoading,
        refreshUsers: fetchUsers,
    };
}
