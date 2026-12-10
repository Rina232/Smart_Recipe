<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { ChatStatus } from '@/types/chat';
import SidePanel, { type ChatSummary } from '@/components/SidePanel.vue';
import Caption from '@/components/Caption.vue';
import DataTable, {
    type TableColumn,
    type TableSortState,
} from '@/components/DataTable.vue';
import {
    formatFullJoinedDate,
    formatRelativeDateWithCaption,
} from '@/utils/dateFormat';

const route = useRoute();
const router = useRouter();

const isSidebarCollapsed = ref(false);

// TODO: Replace with shared chat store or API call
const sidebarChats = ref<ChatSummary[]>([
    { id: '1', title: 'Как приготовить пасту карбонара?' },
    { id: '2', title: 'Рецепт классического борща' },
]);

function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function handleNewChat() {
    router.push({ name: 'chat-new' });
}

function handleSelectChat(id: string) {
    router.push({ name: 'chat', params: { chatId: id } });
}

function handleDeleteChat(id: string) {
    sidebarChats.value = sidebarChats.value.filter((chat) => chat.id !== id);
}

function handleBack() {
    router.push({ name: 'admin-overview' });
}

// --- User Profile Mock State (TODO: Fetch by route.params.userId) ---
const userId = computed(() => String(route.params.userId ?? '5'));

const user = ref({
    id: userId.value,
    username: 'かめりあ',
    isAdmin: true,
    joinedAt: new Date(2026, 8, 7, 10, 0),
    lastSeenAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    stats: {
        totalChats: 20,
        activeChats: 13,
        totalMessages: 173,
        periodMessages: 34,
    },
});

const joinedDateText = computed(() => formatFullJoinedDate(user.value.joinedAt));
const lastSeenFormatted = computed(() =>
    formatRelativeDateWithCaption(user.value.lastSeenAt)
);

// --- User Chats Table ---
const chatPage = ref(1);
const chatPageSize = 3;
const chatSort = ref<TableSortState>({ key: null, order: 'off' });

const USER_CHAT_COLUMNS: TableColumn[] = [
    { key: 'title', label: 'Название', type: 'string', sortable: false },
    { key: 'createdAt', label: 'Дата создания', type: 'date', sortable: false },
    { key: 'lastActivity', label: 'Последняя активность', type: 'date', sortable: false },
    { key: 'messagesCount', label: 'Сообщения', type: 'number', sortable: false },
    {
        key: 'status',
        label: 'Статус',
        type: 'enum',
        sortable: false,
        enumMap: {
            active: { label: 'Активен', variant: 'success' },
            deleted: { label: 'Удален', variant: 'danger' },
        },
    },
];

interface UserChatRow extends Record<string, unknown> {
    id: string;
    title: string;
    createdAt: Date;
    lastActivity: Date;
    messagesCount: number;
    status: ChatStatus;
}

// TODO: Replace with API call to fetch user's chats
const userChats = ref<UserChatRow[]>([
    {
        id: '101',
        title: 'Идея для ужина',
        createdAt: new Date(Date.now() - 45 * 60 * 1000),
        lastActivity: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        messagesCount: 19,
        status: 'deleted',
    },
    {
        id: '102',
        title: 'Высокопротеиновая диета',
        createdAt: new Date(Date.now() - 95 * 24 * 60 * 60 * 1000),
        lastActivity: new Date(Date.now() - 62 * 24 * 60 * 60 * 1000),
        messagesCount: 78,
        status: 'active',
    },
    {
        id: '103',
        title: 'Блюда из тофу',
        createdAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000),
        lastActivity: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        messagesCount: 7,
        status: 'active',
    },
]);

// --- Recent Activity Feed (TODO: Fetch from API) ---
interface RecentActivity {
    id: string;
    text: string;
}

const recentActivities = ref<RecentActivity[]>([
    { id: '1', text: 'Создал чат “Японская еда”' },
    { id: '2', text: 'Отправил сообщение в “Идеи для ужина”' },
    { id: '3', text: 'Удалил чат “Блюда из тофу”' },
    { id: '4', text: 'Выполнил вход' },
]);

function handleUserChatClick(row: Record<string, unknown>) {
    const chatId = String(row.id ?? '');
    if (!chatId) return;
    // TODO: Navigate to admin chat inspection view if available
}
</script>

<template>
    <div class="user-details-layout">
        <SidePanel
            :chats="sidebarChats"
            :active-chat-id="null"
            :collapsed="isSidebarCollapsed"
            @toggle-sidebar="toggleSidebar"
            @new-chat="handleNewChat"
            @select-chat="handleSelectChat"
            @delete-chat="handleDeleteChat"
        />

        <main class="user-details-layout__main">
            <section class="user-details" aria-label="Профиль пользователя">
                <div class="user-details__container">
                    <!-- Top Header -->
                    <header class="user-details__header">
                        <button
                            type="button"
                            class="user-details__back-btn"
                            @click="handleBack"
                        >
                            <span class="user-details__back-icon" aria-hidden="true" />
                            <span>Назад</span>
                        </button>

                        <div class="user-details__title-row">
                            <h1 class="user-details__username">{{ user.username }}</h1>
                            <Caption v-if="user.isAdmin" type="danger">
                                Администратор
                            </Caption>
                        </div>

                        <div class="user-details__meta-row">
                            <span>Присоединился {{ joinedDateText }}</span>
                            <span class="user-details__dot" aria-hidden="true">•</span>

                            <div class="user-details__last-seen">
                                <div
                                    v-if="lastSeenFormatted.caption"
                                    class="user-details__last-seen-caption"
                                >
                                    <Caption>{{ lastSeenFormatted.caption }}</Caption>
                                </div>
                                <span>
                                    Последний раз в сети {{ lastSeenFormatted.display }}
                                </span>
                            </div>
                        </div>
                    </header>

                    <!-- Summary Stats Bar -->
                    <div class="user-details__stats-card">
                        <div class="user-details__stat-item">
                            <span class="user-details__stat-label">Всего чатов</span>
                            <span class="user-details__stat-value">
                                {{ user.stats.totalChats }}
                            </span>
                        </div>

                        <div class="user-details__stat-divider" aria-hidden="true" />

                        <div class="user-details__stat-item">
                            <span class="user-details__stat-label">Активные чаты</span>
                            <span class="user-details__stat-value">
                                {{ user.stats.activeChats }}
                            </span>
                        </div>

                        <div class="user-details__stat-divider" aria-hidden="true" />

                        <div class="user-details__stat-item">
                            <span class="user-details__stat-label">Всего сообщений</span>
                            <span class="user-details__stat-value">
                                {{ user.stats.totalMessages }}
                            </span>
                        </div>

                        <div class="user-details__stat-divider" aria-hidden="true" />

                        <div class="user-details__stat-item">
                            <span class="user-details__stat-label">
                                Сообщения — 7 дней
                            </span>
                            <span class="user-details__stat-value">
                                {{ user.stats.periodMessages }}
                            </span>
                        </div>
                    </div>

                    <!-- Bottom Two-Column Content -->
                    <div class="user-details__content">
                        <!-- Left: Chats Table -->
                        <div class="user-details__chats-section">
                            <h2 class="user-details__section-title">Чаты</h2>

                            <DataTable
                                v-model:page="chatPage"
                                v-model:sort="chatSort"
                                :columns="USER_CHAT_COLUMNS"
                                :rows="userChats"
                                :total-items="user.stats.totalChats"
                                :page-size="chatPageSize"
                                @row-click="handleUserChatClick"
                            />
                        </div>

                        <!-- Vertical Divider -->
                        <div class="user-details__vertical-divider" aria-hidden="true" />

                        <!-- Right: Recent Activity -->
                        <div class="user-details__activity-section">
                            <h2 class="user-details__section-title">Последняя активность</h2>
                            <ul class="user-details__activity-list">
                                <li
                                    v-for="item in recentActivities"
                                    :key="item.id"
                                    class="user-details__activity-item"
                                >
                                    • {{ item.text }}
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    </div>
</template>

<style lang="scss" scoped>
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.user-details-layout {
    display: flex;
    width: 100vw;
    height: 100vh;
    background-color: $color-surface-0; // #FAF7F0
    overflow: hidden;

    &__main {
        display: flex;
        min-width: 0;
        flex: 1;
        flex-direction: column;
        overflow: hidden;
    }
}

.user-details {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    padding: 24px;
    flex: 1;
    flex-direction: column;
    align-items: center;
    overflow-y: auto;

    &__container {
        display: flex;
        width: 100%;
        max-width: 1100px;
        flex-direction: column;
        gap: 32px;
    }

    // --- Header ---
    &__header {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
    }

    &__back-btn {
        @include text-label-strong; // Golos Text 16px, 600
        display: inline-flex;
        padding: 0;
        align-items: center;
        gap: 6px;
        color: $color-text-main; // #29252A
        background: transparent;
        border: none;
        transition: color 0.15s ease;

        &:hover {
            color: $color-primary;
        }
    }

    &__back-icon {
        display: inline-block;
        width: 18px;
        height: 18px;
        background-color: currentColor;
        mask-image: url('/icons/ui/right-arrow.svg');
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-image: url('/icons/ui/right-arrow.svg');
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;
        transform: scaleX(-1);
    }

    &__title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
    }

    &__username {
        @include text-heading-h1; // Alegreya Sans 36px, 700
        margin: 0;
        color: $color-text-main; // #29252A
        line-height: 1.15;
    }

    &__meta-row {
        @include text-label-strong; // Golos Text 16px, 600
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        color: $color-text-main; // #29252A
        line-height: 19px;
    }

    &__dot {
        color: $color-text-main;
    }

    &__last-seen {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        cursor: default;
    }

    &__last-seen-caption {
        position: absolute;
        bottom: calc(100% + 6px);
        left: 50%;
        z-index: 20;
        opacity: 0;
        transform: translateX(-50%);
        transition: opacity 0.15s ease;
        pointer-events: none;
    }

    &__last-seen:hover &__last-seen-caption {
        opacity: 1;
    }

    // --- Stats Strip ---
    &__stats-card {
        display: flex;
        width: 100%;
        padding: 16px 24px;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px 24px;
        background-color: $color-surface-1; // #FFFDF8
        border: 1px solid $color-border-main; // #E4D9CC
        border-radius: 8px;
    }

    &__stat-item {
        display: flex;
        flex: 1 1 160px;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
    }

    &__stat-label {
        @include text-body-regular; // Golos Text 16px, 400
        color: $color-text-main;
        line-height: 19px;
    }

    &__stat-value {
        @include text-body-strong; // Golos Text 16px, 600
        color: $color-text-main;
        line-height: 19px;
    }

    &__stat-divider {
        width: 1px;
        height: 44px;
        background-color: $color-border-main; // #E4D9CC
    }

    // --- Lower Two-Column Section ---
    &__content {
        display: flex;
        width: 100%;
        align-items: stretch;
        gap: 24px;

        @media (max-width: 960px) {
            flex-direction: column;
        }
    }

    &__chats-section {
        display: flex;
        min-width: 0;
        flex: 1 1 68%;
        flex-direction: column;
        gap: 16px;
    }

    &__vertical-divider {
        width: 1px;
        align-self: stretch;
        background-color: $color-border-main; // #E4D9CC

        @media (max-width: 960px) {
            width: 100%;
            height: 1px;
        }
    }

    &__activity-section {
        display: flex;
        min-width: 240px;
        flex: 1 1 28%;
        flex-direction: column;
        gap: 20px;
    }

    &__section-title {
        @include text-heading-h3; // Alegreya Sans 24px
        margin: 0;
        color: $color-text-main; // #29252A
        font-weight: 700;
        line-height: 29px;
    }

    &__activity-list {
        display: flex;
        margin: 0;
        padding: 0;
        flex-direction: column;
        gap: 18px;
        list-style: none;
    }

    &__activity-item {
        @include text-body-regular; // Golos Text 16px, 400
        color: $color-text-main; // #29252A
        line-height: 21px;
    }
}
</style>
