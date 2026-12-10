<script setup lang="ts">
import { ref } from 'vue'
import Caption from './Caption.vue'
import ConfirmPopup from './ConfirmPopup.vue'

interface Props {
    title: string;
    active?: boolean;
    collapsed?: boolean;
    deleteTooltip?: string;
}

const props = withDefaults(defineProps<Props>(), {
    active: false,
    collapsed: false,
    deleteTooltip: 'Удалить чат',
})

const emit = defineEmits<{
    select: [];
    delete: [];
}>()

const itemRef = ref<HTMLDivElement | null>(null)
const deleteBtnRef = ref<HTMLButtonElement | null>(null)
const isDeleteTooltipVisible = ref(false)
const isTitleTooltipVisible = ref(false)
const isConfirmOpen = ref(false)
const tooltipStyle = ref({ top: '0px', left: '0px' })

function showDeleteTooltip() {
    if (!deleteBtnRef.value) return
    const rect = deleteBtnRef.value.getBoundingClientRect()
    tooltipStyle.value = {
        top: `${rect.top - 6}px`,
        left: `${rect.left + rect.width / 2}px`,
    }
    isDeleteTooltipVisible.value = true
}

function hideDeleteTooltip() {
    isDeleteTooltipVisible.value = false
}

function openDeleteConfirm() {
    hideDeleteTooltip()
    isConfirmOpen.value = true
}

function handleConfirmDelete() {
    isConfirmOpen.value = false
    emit('delete')
}

function handleCancelDelete() {
    isConfirmOpen.value = false
}

function showTitleTooltip() {
    if (!props.collapsed || !itemRef.value) return
    const rect = itemRef.value.getBoundingClientRect()
    tooltipStyle.value = {
        top: `${rect.top + rect.height / 2}px`,
        left: `${rect.right + 8}px`,
    }
    isTitleTooltipVisible.value = true
}

function hideTitleTooltip() {
    isTitleTooltipVisible.value = false
}
</script>

<template>
    <div
        ref="itemRef"
        class="chat-item"
        :class="{
            'chat-item--active': active,
            'chat-item--collapsed': collapsed,
        }"
        role="button"
        tabindex="0"
        :aria-label="collapsed ? title : undefined"
        @click="$emit('select')"
        @keydown.enter.space.prevent="$emit('select')"
        @mouseenter="showTitleTooltip"
        @mouseleave="hideTitleTooltip"
        @focus="showTitleTooltip"
        @blur="hideTitleTooltip"
    >
        <!-- Collapsed icon layer -->
        <div class="chat-item__collapsed-layer" aria-hidden="true">
            <div class="chat-item__chat-icon" />
        </div>

        <!-- Expanded content layer (fixed width prevents text reflow during slide) -->
        <div class="chat-item__expanded-layer" :aria-hidden="collapsed">
            <span class="chat-item__title">{{ title }}</span>

            <div class="chat-item__delete-wrapper">
                <button
                    ref="deleteBtnRef"
                    type="button"
                    class="chat-item__delete"
                    :tabindex="collapsed ? -1 : 0"
                    :aria-label="deleteTooltip"
                    @click.stop="openDeleteConfirm"
                    @mouseenter="showDeleteTooltip"
                    @mouseleave="hideDeleteTooltip"
                    @focus="showDeleteTooltip"
                    @blur="hideDeleteTooltip"
                >
                    <div class="chat-item__icon" aria-hidden="true" />
                </button>
            </div>
        </div>

        <Teleport to="body">
            <Caption
                v-if="collapsed && isTitleTooltipVisible"
                type="default"
                class="chat-item-title-tooltip"
                :style="tooltipStyle"
                role="tooltip"
            >
                {{ title }}
            </Caption>
        </Teleport>

        <Teleport to="body">
            <Caption
                v-if="!collapsed && deleteTooltip && isDeleteTooltipVisible"
                type="danger"
                class="chat-item-tooltip"
                :style="tooltipStyle"
                role="tooltip"
            >
                {{ deleteTooltip }}
            </Caption>
        </Teleport>

        <ConfirmPopup
            :open="isConfirmOpen"
            title="Удалить чат?"
            :description="`Чат «${title}» будет удалён без возможности восстановления.`"
            confirm-label="Удалить"
            cancel-label="Отмена"
            @confirm="handleConfirmDelete"
            @cancel="handleCancelDelete"
        />
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.chat-item {
    position: relative;
    display: flex;
    width: 100%;
    height: 38px;
    min-height: 38px;
    padding: 0 8px;
    align-items: center;
    color: $color-text-main;
    border-radius: 8px;
    transition:
        background-color 0.15s ease,
        width 0.25s cubic-bezier(0.4, 0, 0.2, 1),
        padding 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    cursor: pointer;
    overflow: hidden;

    &:hover {
        background-color: rgba($color-surface-highlight, 0.65);
    }

    &--active {
        background-color: $color-surface-highlight; // #F2E6D5

        &:hover {
            background-color: $color-surface-highlight;
        }
    }

    &--collapsed {
        width: 40px;
        height: 38px;
        min-height: 38px;
        padding: 0;
        flex-shrink: 0;
    }

    &:focus-visible {
        outline: 2px solid $color-primary;
        outline-offset: -2px;
    }

    &:hover .chat-item__delete,
    &--active .chat-item__delete,
    &:focus-within .chat-item__delete {
        opacity: 1;
        pointer-events: auto;
    }

    &__collapsed-layer {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.2s ease;
        pointer-events: none;
    }

    &--collapsed &__collapsed-layer {
        opacity: 1;
        transition-delay: 0.08s;
    }

    &__expanded-layer {
        display: flex;
        width: 228px; // 292px panel - 48px padding - 16px item padding
        min-width: 228px;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        opacity: 1;
        transition: opacity 0.18s ease 0.06s;
    }

    &--collapsed &__expanded-layer {
        opacity: 0;
        transition: opacity 0.12s ease;
        pointer-events: none;
    }

    &__chat-icon {
        width: 24px;
        height: 24px;
        flex-shrink: 0;
        background-color: currentColor;
        mask-image: url('/icons/ui/chat.svg');
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-image: url('/icons/ui/chat.svg');
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;
    }

    &__title {
        @include text-body-regular;
        display: -webkit-box;
        min-width: 0;
        flex: 1;
        color: $color-text-main;
        line-height: 19px;
        word-break: break-word;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }

    &__delete-wrapper {
        position: relative;
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
    }

    &__delete {
        display: inline-flex;
        padding: 2px;
        align-items: center;
        justify-content: center;
        color: $color-text-main;
        background: transparent;
        border: none;
        border-radius: 4px;
        opacity: 0;
        transition: opacity 0.15s ease, transform 0.15s ease;
        pointer-events: none;

        &:hover {
            transform: scale(1.08);
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
            opacity: 1;
            pointer-events: auto;
        }
    }

    &__icon {
        width: 20px;
        height: 20px;
        background-color: currentColor;
        mask-image: url('/icons/ui/bin.svg');
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-image: url('/icons/ui/bin.svg');
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-position: center;
        -webkit-mask-size: contain;
    }
}
</style>
