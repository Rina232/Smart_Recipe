<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import type { ToastVariant } from '@/composables/useToast';

interface Props {
    id: number;
    title: string;
    message?: string;
    variant?: ToastVariant;
    duration?: number;
}

const props = withDefaults(defineProps<Props>(), {
    message: '',
    variant: 'error',
    duration: 5000,
});

const emit = defineEmits<{
    close: [id: number];
}>();

let timerId: ReturnType<typeof setTimeout> | null = null;

function handleClose() {
    if (timerId) {
        clearTimeout(timerId);
        timerId = null;
    }
    emit('close', props.id);
}

onMounted(() => {
    if (props.duration > 0) {
        timerId = setTimeout(() => {
            handleClose();
        }, props.duration);
    }
});

onUnmounted(() => {
    if (timerId) {
        clearTimeout(timerId);
    }
});
</script>

<template>
    <div
        class="toast"
        :class="`toast--${variant}`"
        role="alert"
        aria-live="assertive"
    >
        <div class="toast__body">
            <div class="toast__content">
                <h4 class="toast__title">{{ title }}</h4>
                <p v-if="message" class="toast__message">{{ message }}</p>
            </div>

            <button
                type="button"
                class="toast__close"
                aria-label="Закрыть уведомление"
                @click="handleClose"
            >
                <img
                    src="/icons/ui/multiply.svg"
                    alt=""
                    class="toast__close-icon"
                    aria-hidden="true"
                />
            </button>
        </div>

        <div class="toast__progress-track" aria-hidden="true">
            <div
                class="toast__progress-bar"
                :style="{ animationDuration: `${duration}ms` }"
            />
        </div>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.toast {
    position: relative;
    display: flex;
    width: 100%;
    min-width: 320px;
    max-width: 420px;
    flex-shrink: 0; // Запрещаем сжатие уведомлений в тонкие полоски
    flex-direction: column;
    background-color: $color-surface-1; // #FFFDF8
    border: 1px solid $color-border-main; // #E4D9CC
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba($color-charcoal-900, 0.12);
    pointer-events: auto;
    overflow: hidden;

    &__body {
        display: flex;
        padding: 14px 14px 16px 16px;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
    }

    &__content {
        display: flex;
        min-width: 0;
        flex: 1;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        text-align: left;
    }

    &__title {
        @include text-label-strong;
        margin: 0;
        color: $color-text-main;
        line-height: 20px;
        overflow-wrap: anywhere;
    }

    &__message {
        @include text-body-regular;
        margin: 0;
        color: $color-text-muted;
        font-size: $font-size-sm;
        line-height: 18px;
        overflow-wrap: anywhere;
    }

    &__close {
        display: inline-flex;
        width: 24px;
        height: 24px;
        padding: 0;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: none;
        border-radius: 6px;
        opacity: 0.65;
        transition: opacity 0.15s ease, background-color 0.15s ease;
        cursor: pointer;

        &:hover {
            background-color: $color-surface-highlight; // #F2E6D5
            opacity: 1;
        }
    }

    &__close-icon {
        display: block;
        width: 14px;
        height: 14px;
    }

    &__progress-track {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: 3px;
        background-color: rgba($color-charcoal-900, 0.08);
    }

    &__progress-bar {
        width: 100%;
        height: 100%;
        background-color: $color-status-danger; // #B93632 (по умолчанию для error)
        transform-origin: left center;
        animation-timing-function: linear;
        animation-fill-mode: forwards;
        animation-name: toast-timer-shrink;
    }

    &--error {
        border-left: 4px solid $color-status-danger;

        .toast__progress-bar {
            background-color: $color-status-danger;
        }
    }

    &--warning {
        border-left: 4px solid $color-status-warning;

        .toast__progress-bar {
            background-color: $color-status-warning;
        }
    }

    &--success {
        border-left: 4px solid $color-status-success;

        .toast__progress-bar {
            background-color: $color-status-success;
        }
    }

    &--info {
        border-left: 4px solid $color-status-info;

        .toast__progress-bar {
            background-color: $color-status-info;
        }
    }
}

@keyframes toast-timer-shrink {
    from {
        transform: scaleX(1);
    }
    to {
        transform: scaleX(0);
    }
}
</style>
