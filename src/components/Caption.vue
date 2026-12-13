<script setup lang="ts">
interface Props {
    type?: 'default' | 'danger';
}

withDefaults(defineProps<Props>(), {
    type: 'default',
})
</script>

<template>
    <span class="caption" :class="`caption--${type}`">
        <slot />
    </span>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.caption {
    @include text-caption-regular;
    display: inline-flex;
    padding: 6px 8px;
    align-items: center;
    justify-content: center;
    line-height: 14px;
    white-space: nowrap;
    border-radius: 8px;

    &--default {
        color: $color-text-main; // #29252A
        background-color: $color-surface-highlight; // #F2E6D5
        border: 1px solid $color-border-main; // #E4D9CC
    }

    &--danger {
        color: $color-text-inverse; // #FFFDF8
        background-color: $color-status-danger; // #B93632
    }
}
</style>
