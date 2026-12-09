<script setup lang="ts">
import { computed } from 'vue'

interface Props {
    variant?: 'primary' | 'secondary';
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    variant: 'primary',
    type: 'button',
    disabled: false,
})

defineEmits<{ click: [event: MouseEvent] }>()

const classes = computed(() => [
    'button',
    `button--${props.variant}`,
    { 'button--disabled': props.disabled },
])
</script>

<template>
    <button :type="type" :disabled="disabled" :class="classes" @click="$emit('click', $event)">
        <slot name="icon" />
        <span class="button__label">
            <slot />
        </span>
    </button>
</template>

<style scoped lang="scss">
@use 'sass:color';
@use '@/scss/mixins' as *; // Adjust path to match your project structure
@use '@/scss/variables' as *;

.button {
    @include text-label-strong;
    display: inline-flex;
    min-height: 35px;
    padding: 8px 12px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    line-height: 19px;
    border: 1px solid transparent;
    border-radius: 8px;
    transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, opacity 0.2s ease;

    // Sizes any SVG or img passed into the #icon slot
    :deep(svg),
    :deep(img) {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
    }

    &:focus-visible {
        outline: 2px solid $color-primary;
        outline-offset: 2px;
    }

    &--primary {
        color: $color-text-inverse; // #FFFDF8
        background-color: $color-primary; // #C94B3C
        border-color: $color-primary;

        &:hover:not(.button--disabled) {
            background-color: color.adjust($color-primary, $lightness: -6%);
            border-color: color.adjust($color-primary, $lightness: -6%);
        }
    }

    &--secondary {
        color: $color-primary; // #C94B3C
        background-color: $color-surface-1; // #FFFDF8
        border-color: $color-primary;

        &:hover:not(.button--disabled) {
            background-color: $color-surface-highlight; // #F2E6D5
        }
    }

    &--disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
}
</style>
