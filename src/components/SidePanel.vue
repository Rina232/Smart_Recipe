<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'
import Button from './Button.vue'
import Caption from './Caption.vue'
import SidePanelChatItem from './SidePanelChatItem.vue'

export interface ChatSummary {
    id: string;
    title: string;
}

interface Props {
    chats: ChatSummary[];
    activeChatId?: string | null;
    collapsed?: boolean;
}

withDefaults(defineProps<Props>(), {
    activeChatId: null,
    collapsed: false,
})

defineEmits<{
    'toggle-sidebar': [];
    'new-chat': [];
    'select-chat': [id: string];
    'delete-chat': [id: string];
}>()

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const activeTooltip = ref<{ text: string; top: string; left: string } | null>(null)
const lastChatRoute = ref<RouteLocationRaw>({ name: 'chat-new' })

const isAdminRoute = computed(() =>
    route.name === 'admin-overview' || route.name === 'admin-user-view'
)

watch(
    () => route.fullPath,
    () => {
        if (!isAdminRoute.value) {
            lastChatRoute.value =
                route.name === 'chat' && route.params.chatId
                    ? { name: 'chat', params: { chatId: route.params.chatId } }
                    : { name: 'chat-new' }
        }
    },
    { immediate: true }
)

const adminToggleLabel = computed(() =>
    isAdminRoute.value ? 'Вернуться в чат' : 'Панель администратора'
)

function handleAdminToggle() {
    if (isAdminRoute.value) {
        router.push(lastChatRoute.value)
    } else {
        router.push({ name: 'admin-overview' })
    }
}

function showActionTooltip(event: Event, text: string) {
    const target = event.currentTarget as HTMLElement | null
    if (!target) return
    const rect = target.getBoundingClientRect()
    activeTooltip.value = {
        text,
        top: `${rect.top + rect.height / 2}px`,
        left: `${rect.right + 8}px`,
    }
}

function hideActionTooltip() {
    activeTooltip.value = null
}

function handleLogout() {
    userStore.logout()
    router.push({ name: 'login' })
}
</script>


<template>
    <aside class="side-panel" :class="{ 'side-panel--collapsed': collapsed }">
        <div class="side-panel__top">
            <!-- Header (Frame 81) -->
            <div class="side-panel__header">
                <h2 v-if="!collapsed" class="side-panel__heading">ЧАТЫ</h2>
                <button type="button" class="side-panel__toggle"
                    :aria-label="collapsed ? 'Развернуть боковую панель' : 'Свернуть боковую панель'"
                    :aria-expanded="!collapsed" @click="$emit('toggle-sidebar')">
                    <div class="side-panel__icon side-panel__icon--toggle" aria-hidden="true" />
                </button>
            </div>

            <!-- New Chat Action with top & bottom borders (Frame 10) -->
            <button type="button" class="side-panel__new-chat" :aria-label="collapsed ? 'Новый чат' : undefined"
                @click="$emit('new-chat')" @mouseenter="collapsed && showActionTooltip($event, 'Новый чат')"
                @mouseleave="hideActionTooltip" @focus="collapsed && showActionTooltip($event, 'Новый чат')"
                @blur="hideActionTooltip">
                <span class="side-panel__new-chat-inner">
                    <div class="side-panel__icon side-panel__icon--plus" aria-hidden="true" />
                    <span v-if="!collapsed">Новый чат</span>
                </span>
            </button>

            <!-- Chat List (Frame 43 / Frame 138) -->
            <nav class="side-panel__list" aria-label="История чатов">
                <SidePanelChatItem v-for="chat in chats" :key="chat.id" :title="chat.title"
                    :active="chat.id === activeChatId" :collapsed="collapsed" @select="$emit('select-chat', chat.id)"
                    @delete="$emit('delete-chat', chat.id)" />
            </nav>
        </div>

        <!-- Bottom Actions (Frame 139 / Frame 140) -->
        <div class="side-panel__footer">
            <Button v-if="userStore.isAdmin" variant="primary" :aria-label="collapsed ? adminToggleLabel : undefined"
                @click="handleAdminToggle" @mouseenter="collapsed && showActionTooltip($event, adminToggleLabel)"
                @mouseleave="hideActionTooltip" @focus="collapsed && showActionTooltip($event, adminToggleLabel)"
                @blur="hideActionTooltip">
                <template #icon>
                    <div class="side-panel__icon"
                        :class="isAdminRoute ? 'side-panel__icon--chat' : 'side-panel__icon--dashboard'"
                        aria-hidden="true" />
                </template>
                <template v-if="!collapsed">{{ adminToggleLabel }}</template>
            </Button>

            <Button variant="secondary" :aria-label="collapsed ? 'Выйти' : undefined" @click="handleLogout"
                @mouseenter="collapsed && showActionTooltip($event, 'Выйти')" @mouseleave="hideActionTooltip"
                @focus="collapsed && showActionTooltip($event, 'Выйти')" @blur="hideActionTooltip">
                <template #icon>
                    <div class="side-panel__icon side-panel__icon--door" aria-hidden="true" />
                </template>
                <template v-if="!collapsed">Выйти</template>
            </Button>
        </div>

        <Teleport to="body">
            <Caption v-if="collapsed && activeTooltip" type="default" class="side-panel-tooltip"
                :style="{ top: activeTooltip.top, left: activeTooltip.left }" role="tooltip">
                {{ activeTooltip.text }}
            </Caption>
        </Teleport>
    </aside>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.side-panel {
    display: flex;
    width: 292px;
    height: 100%;
    padding: 24px;
    flex-shrink: 0;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
    background-color: $color-surface-1; // #FFFDF8
    border-right: 1px solid $color-border-main; // #E4D9CC
    transition: width 0.2s ease, padding 0.2s ease;

    &__top {
        display: flex;
        min-height: 0;
        flex: 1;
        flex-direction: column;
        gap: 12px;
    }

    &__header {
        display: flex;
        min-height: 36px;
        flex-shrink: 0;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
    }

    &__heading {
        @include text-heading-h3; // Alegreya Sans
        margin: 0;
        color: $color-text-main;
        font-weight: 700;
        font-size: $font-size-lg; // 18px
        line-height: 22px;
        white-space: nowrap;
        letter-spacing: 0.02em;
    }

    &__toggle {
        display: inline-flex;
        width: 36px;
        height: 36px;
        padding: 8px;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        color: $color-text-main;
        background: transparent;
        border: none;
        border-radius: 50%;
        transition: background-color 0.15s ease;

        &:hover {
            background-color: $color-surface-highlight;
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }


    &__new-chat {
        @include text-body-regular;
        display: flex;
        width: 100%;
        padding: 4px 0;
        flex-shrink: 0;
        align-items: center;
        color: $color-text-main;
        line-height: 19px;
        background: transparent;
        border-top: 1px solid $color-charcoal-900;
        border-right: none;
        border-bottom: 1px solid $color-charcoal-900;
        border-left: none;

        &:hover .side-panel__new-chat-inner {
            background-color: rgba($color-surface-highlight, 0.65);
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }

    &__new-chat-inner {
        display: flex;
        width: 100%;
        padding: 7px 8px; // 7px + 24px icon + 7px + 8px outer + 2px borders = 48px exact
        align-items: center;
        justify-content: flex-start;
        gap: 4px;
        white-space: nowrap;
        border-radius: 8px;
        transition: background-color 0.15s ease;
    }

    &__icon {
        flex-shrink: 0;
        background-color: currentColor;
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-position: center;
        -webkit-mask-size: contain;

        &--toggle {
            width: 20px;
            height: 20px;
            mask-image: url('/icons/ui/sidebar-left.svg');
            -webkit-mask-image: url('/icons/ui/sidebar-left.svg');
        }

        &--plus {
            width: 24px;
            height: 24px;
            mask-image: url('/icons/ui/plus.svg');
            -webkit-mask-image: url('/icons/ui/plus.svg');
        }

        &--dashboard {
            width: 16px;
            height: 16px;
            mask-image: url('/icons/ui/dashboard.svg');
            -webkit-mask-image: url('/icons/ui/dashboard.svg');
        }

        &--door {
            width: 16px;
            height: 16px;
            mask-image: url('/icons/ui/door.svg');
            -webkit-mask-image: url('/icons/ui/door.svg');
        }

        &--chat {
            width: 16px;
            height: 16px;
            mask-image: url('/icons/ui/chat.svg');
            -webkit-mask-image: url('/icons/ui/chat.svg');
        }
    }

    &__list {
        display: flex;
        min-height: 0;
        flex: 1;
        flex-direction: column;
        gap: 12px;
        overflow-y: auto;
    }

    &__footer {
        display: flex;
        flex-shrink: 0;
        flex-direction: column;
        align-items: stretch;
        gap: 10px;

        :deep(.button) {
            width: 100%;
        }
    }

    // Collapsed State (65px per Figma Frame 13)
    &--collapsed {
        width: 65px;
        padding: 24px 12px;
        align-items: center;

        .side-panel__top {
            width: 40px;
            align-items: center;
        }

        .side-panel__header {
            justify-content: center;
        }

        .side-panel__new-chat {
            padding: 8px 0;
            justify-content: center;
            border-top-color: $color-text-muted;
            border-bottom-color: $color-text-muted;
        }

        .side-panel__new-chat-inner {
            width: 32px;
            height: 32px;
            padding: 0;
            justify-content: center;
        }

        .side-panel__list {
            width: 100%;
            align-items: center;
        }

        .side-panel__footer {
            width: 40px;

            :deep(.button) {
                width: 40px;
                height: 32px;
                min-height: 32px;
                padding: 8px 12px;
                gap: 0;
            }

            :deep(.button__label) {
                display: none;
            }
        }
    }
}
</style>
<style lang="scss">
.side-panel-tooltip {
    position: fixed;
    z-index: 1000;
    transform: translateY(-50%);
    pointer-events: none;
}
</style>
