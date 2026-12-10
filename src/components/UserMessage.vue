<script setup lang="ts">
interface Props {
    message: string;
}

defineProps<Props>()
</script>

<template>
    <div class="user-message">
        <p class="user-message__text">{{ message }}</p>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.user-message {
    display: flex;
    width: fit-content;
    max-width: 300px;
    padding: 8px 12px;
    align-items: center;
    justify-content: center;
    background-color: $color-surface-primary; // #C94B3C
    border-radius: 12px 12px 2px 12px;

    &__text {
        @include text-body-regular; // Golos Text 16px, 400
        margin: 0;
        color: $color-text-inverse; // #FFFDF8
        line-height: 19px;
        white-space: pre-wrap;
        word-break: break-word;
    }
}
</style>
