<script setup lang="ts">
import { ref } from 'vue'
import Caption from './Caption.vue'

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

defineEmits<{
    select: [];
    delete: [];
}>()

const itemRef = ref<HTMLDivElement | null>(null)
const deleteBtnRef = ref<HTMLButtonElement | null>(null)
const isDeleteTooltipVisible = ref(false)
const isTitleTooltipVisible = ref(false)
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
        <template v-if="collapsed">
            <div class="chat-item__chat-icon" aria-hidden="true" />

            <Teleport to="body">
                <Caption
                    v-if="isTitleTooltipVisible"
                    type="default"
                    class="chat-item-title-tooltip"
                    :style="tooltipStyle"
                    role="tooltip"
                >
                    {{ title }}
                </Caption>
            </Teleport>
        </template>

        <template v-else>
            <span class="chat-item__title">{{ title }}</span>

            <div class="chat-item__delete-wrapper">
                <button
                    ref="deleteBtnRef"
                    type="button"
                    class="chat-item__delete"
                    :aria-label="deleteTooltip"
                    @click.stop="$emit('delete')"
                    @mouseenter="showDeleteTooltip"
                    @mouseleave="hideDeleteTooltip"
                    @focus="showDeleteTooltip"
                    @blur="hideDeleteTooltip"
                >
                    <div class="chat-item__icon" aria-hidden="true" />
                </button>

                <Teleport to="body">
                    <Caption
                        v-if="deleteTooltip && isDeleteTooltipVisible"
                        type="danger"
                        class="chat-item-tooltip"
                        :style="tooltipStyle"
                        role="tooltip"
                    >
                        {{ deleteTooltip }}
                    </Caption>
                </Teleport>
            </div>
        </template>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.chat-item {
    position: relative;
    display: flex;
    width: 100%;
    min-height: 36px;
    padding: 4px 8px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: $color-text-main;
    border-radius: 8px;
    transition: background-color 0.15s ease;
    cursor: pointer;

    &:hover {
        background-color: rgba($color-surface-highlight, 0.65);
    }

    &--active {
        padding-block: 8px;
        background-color: $color-surface-highlight; // #F2E6D5

        &:hover {
            background-color: $color-surface-highlight;
        }
    }

    &--collapsed {
        width: 36px;
        height: 36px;
        min-height: 36px;
        padding: 0;
        flex-shrink: 0;
        justify-content: center;
        gap: 0;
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

<style lang="scss">
.chat-item-tooltip {
    position: fixed;
    z-index: 1000;
    transform: translate(-50%, -100%);
    pointer-events: none;
}

.chat-item-title-tooltip {
    position: fixed;
    z-index: 1000;
    transform: translateY(-50%);
    pointer-events: none;
}
</style>
