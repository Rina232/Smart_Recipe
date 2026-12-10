<script setup lang="ts">
import { useRouter } from 'vue-router';
import GlobalStatCard from '@/components/GlobalStatCard.vue';
import TimedStatGroup from '@/components/TimedStatGroup.vue';
import Field from '@/components/Field.vue';
import DropBox, { type DropBoxOption } from '@/components/DropBox.vue';
import DataTable, { type TableColumn } from '@/components/DataTable.vue';
import type { StatPeriod } from '@/components/TimedStatGroup.vue';
import { useGlobalUserStats } from '@/composables/useGlobalUserStats';
import { useTimedGlobalStats } from '@/composables/useTimedGlobalStats';
import { useAdminUsersTable } from '@/composables/useAdminUsersTable';

const router = useRouter();

const { totalUsersStat } = useGlobalUserStats();

const {
    statsPeriod,
    activeUsersStat,
    newChatsStat,
    messagesStat,
} = useTimedGlobalStats('7d');

const {
    searchQuery,
    messagesPeriod,
    currentPage,
    pageSize,
    sortState,
    users,
    totalUsersCount,
} = useAdminUsersTable(5);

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

function handleUserClick(row: Record<string, unknown>) {
    const userId = String(row.id ?? '');
    if (!userId) return;
    router.push({ name: 'admin-user-view', params: { userId } });
}
</script>



<template>
    <section class="admin-panel" aria-label="Панель администратора">
        <div class="admin-panel__container">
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

            <DataTable
                v-model:page="currentPage"
                v-model:sort="sortState"
                :columns="USER_COLUMNS"
                :rows="users"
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
        flex-wrap: nowrap;
        align-items: stretch;
        gap: 20px;

        @media (max-width: 900px) {
            flex-wrap: wrap;
        }
    }

    &__global-stat {
        display: flex;
        min-width: 0;
        flex: 1 1 0;
    }

    &__timed-stats {
        display: flex;
        min-width: 0;
        flex: 3 1 0;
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
