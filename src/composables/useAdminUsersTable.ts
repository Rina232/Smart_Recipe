import { ref, watch, onMounted } from 'vue';
import type { StatPeriod } from '@/components/TimedStatGroup.vue';
import type { TableSortState } from '@/components/DataTable.vue';
import { getTimedUserStats } from '@/api';

const PERIOD_TO_DAYS: Record<StatPeriod, number> = {
    '1d': 1,
    '3d': 3,
    '7d': 7,
    '1m': 30,
};

export interface AdminUserRow extends Record<string, unknown> {
    id: string;
    name: string;
    totalChats: number;
    activeChats: number;
    totalMessages: number;
    periodMessages: number;
    lastActivity: Date;
}

export function useAdminUsersTable(pageSize = 5) {
    const searchQuery = ref('');
    const messagesPeriod = ref<StatPeriod>('7d');
    const currentPage = ref(1);
    const sortState = ref<TableSortState>({ key: null, order: 'off' });

    const users = ref<AdminUserRow[]>([]);
    const totalUsersCount = ref(0);
    const isLoading = ref(false);

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    async function fetchUsers() {
        isLoading.value = true;
        try {
            const filters: Record<string, 'asc' | 'desc' | 'off'> = {
                name: 'off',
                totalChats: 'off',
                activeChats: 'off',
                totalMessages: 'off',
                periodMessages: 'off',
                lastActivity: 'off',
            };

            if (sortState.value.key && sortState.value.order !== 'off') {
                filters[sortState.value.key] = sortState.value.order;
            }

            const res = await getTimedUserStats({
                query: searchQuery.value,
                timeSpan: PERIOD_TO_DAYS[messagesPeriod.value],
                page: currentPage.value,
                pageSize,
                filters: filters as any,
            });

            if (res.ok) {
                users.value = res.data.records.map((rec: any) => ({
                    ...rec,
                    id: String(rec.id ?? rec.userId),
                    lastActivity: new Date(rec.lastActivity),
                }));
                totalUsersCount.value = res.data.recordsTotal;
            }
        } finally {
            isLoading.value = false;
        }
    }

    watch(searchQuery, () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            currentPage.value = 1;
            fetchUsers();
        }, 300);
    });

    watch([messagesPeriod, currentPage, sortState], fetchUsers, { deep: true });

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
