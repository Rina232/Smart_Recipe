<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import type { GlobalStatResponse } from '@/types/stats';
import GlobalStatCard from '@/components/GlobalStatCard.vue';
import TimedStatGroup, { type StatPeriod } from '@/components/TimedStatGroup.vue';
import Field from './Field.vue';
import DropBox, { type DropBoxOption } from '@/components/DropBox.vue';
import DataTable, {
    type TableColumn,
    type TableSortState,
} from '@/components/DataTable.vue';

const router = useRouter();

// --- Stats State ---
const statsPeriod = ref<StatPeriod>('7d');

// TODO: Replace with API call to fetch global & timed stats based on `statsPeriod`
const totalUsersStat = ref<GlobalStatResponse>({
    count: 247,
    growth: 3.2,
});

const activeUsersStat = ref<GlobalStatResponse>({
    count: 64,
    growth: -4.7,
});

const newChatsStat = ref<GlobalStatResponse>({
    count: 312,
    growth: 5.1,
});

const messagesStat = ref<GlobalStatResponse>({
    count: 1315,
    growth: 0,
});

// --- Table Filters & Pagination ---
const searchQuery = ref('');
const messagesPeriod = ref<StatPeriod>('7d');
const currentPage = ref(1);
const pageSize = 5;
const sortState = ref<TableSortState>({ key: null, order: 'off' });

const PERIOD_DROPBOX_OPTIONS: DropBoxOption<StatPeriod>[] = [
    { value: '1d', label: '1 день' },
    { value: '3d', label: '3 дня' },
    { value: '7d', label: '7 дней' },
    { value: '1m', label: '1 месяц' },
];

const USER_COLUMNS: TableColumn[] = [
    { key: 'name', label: 'Имя', type: 'string', width: '162px' },
    { key: 'totalChats', label: 'Всего чатов', type: 'number', width: '140px' },
    { key: 'activeChats', label: 'Активные чаты', type: 'number', width: '165px' },
    { key: 'totalMessages', label: 'Всего сообщений', type: 'number', width: '185px' },
    { key: 'periodMessages', label: 'Сообщений за период', type: 'number', width: '221px' },
    { key: 'lastActivity', label: 'Последняя активность', type: 'date', width: '227px' },
];

// TODO: Replace with API call to fetch paginated/sorted/filtered users
const users = ref([
    {
        id: '1',
        name: 'user_1',
        totalChats: 31,
        activeChats: 4,
        totalMessages: 123,
        periodMessages: 16,
        lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
        id: '2',
        name: 'Aertna',
        totalChats: 8,
        activeChats: 1,
        totalMessages: 97,
        periodMessages: 9,
        lastActivity: new Date(Date.now() - 32 * 24 * 60 * 60 * 1000),
    },
    {
        id: '3',
        name: 'CoolBoi',
        totalChats: 47,
        activeChats: 9,
        totalMessages: 58,
        periodMessages: 2,
        lastActivity: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000),
    },
    {
        id: '4',
        name: 'Дария',
        totalChats: 2,
        activeChats: 2,
        totalMessages: 19,
        periodMessages: 4,
        lastActivity: new Date(2025, 3, 4, 14, 30),
    },
    {
        id: '5',
        name: 'かめりあ',
        totalChats: 20,
        activeChats: 13,
        totalMessages: 173,
        periodMessages: 34,
        lastActivity: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
]);

const totalUsersCount = ref(247);

// Client-side preview filter until backend search/sort/pagination is wired
const filteredUsers = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    if (!query) return users.value;
    return users.value.filter((user) => user.name.toLowerCase().includes(query));
});

function handleUserClick(row: Record<string, unknown>) {
    const userId = String(row.id ?? '');
    if (!userId) return;
    router.push({ name: 'admin-user-view', params: { userId } });
}
</script>

<template>
    <section class="admin-panel" aria-label="Панель администратора">
        <div class="admin-panel__container">
            <!-- Top Row: Global Stat + Timed Stat Group -->
            <div class="admin-panel__stats-row">
                <div class="admin-panel__global-stat">
                    <GlobalStatCard
                        title="Всего пользователей"
                        :stat="totalUsersStat"
                    />
                </div>

                <div class="admin-panel__timed-stats">
                    <TimedStatGroup
                        v-model="statsPeriod"
                        :active-users="activeUsersStat"
                        :new-chats="newChatsStat"
                        :messages="messagesStat"
                    />
                </div>
            </div>

            <!-- Middle Row: Search Input + Period DropBox -->
            <div class="admin-panel__filters">
                <div class="admin-panel__search">
                    <Field
                        id="admin-user-search"
                        v-model="searchQuery"
                        placeholder="Найти пользователя"
                        leading-icon="/icons/ui/search.svg"
                    />
                </div>

                <div class="admin-panel__period-filter">
                    <label for="admin-messages-period" class="admin-panel__filter-label">
                        Сообщения за:
                    </label>
                    <DropBox
                        id="admin-messages-period"
                        v-model="messagesPeriod"
                        :options="PERIOD_DROPBOX_OPTIONS"
                    />
                </div>
            </div>

            <!-- Bottom Section: Users DataTable -->
            <DataTable
                v-model:page="currentPage"
                v-model:sort="sortState"
                :columns="USER_COLUMNS"
                :rows="filteredUsers"
                :total-items="totalUsersCount"
                :page-size="pageSize"
                @row-click="handleUserClick"
            />
        </div>
    </section>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.admin-panel {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    padding: 24px;
    flex: 1;
    flex-direction: column;
    align-items: center;
    background-color: $color-surface-0; // #FAF7F0
    overflow-y: auto;

    &__container {
        display: flex;
        width: 100%;
        max-width: 1100px;
        flex-direction: column;
        gap: 40px;
    }

    &__stats-row {
        display: flex;
        width: 100%;
        flex-wrap: wrap;
        align-items: stretch;
        gap: 20px;
    }

    &__global-stat {
        display: flex;
        flex: 1 1 320px;
    }

    &__timed-stats {
        display: flex;
        flex: 2 1 640px;
    }

    &__filters {
        display: flex;
        width: 100%;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px 24px;
    }

    &__search {
        max-width: 800px;
        flex: 1 1 320px;
    }

    &__period-filter {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        gap: 12px;
    }

    &__filter-label {
        @include text-body-regular; // Golos Text 16px, 400
        color: $color-text-main; // #29252A
        line-height: 19px;
        white-space: nowrap;
    }
}
</style>
