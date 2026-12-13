<script setup lang="ts">
interface Props {
    /** Paragraphs of the error response — each item is rendered as a separate paragraph. */
    message: string[];
}

withDefaults(defineProps<Props>(), {
    message: () => [],
});
</script>

<template>
    <div class="llm-fail" role="alert">
        <p
            v-for="(paragraph, index) in message"
            :key="index"
            class="llm-fail__paragraph"
        >
            {{ paragraph }}
        </p>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.llm-fail {
    display: flex;
    max-width: 508px;
    flex-direction: column;
    gap: 1lh;
    color: $color-status-danger; // #B93632

    &__paragraph {
        @include text-body-regular;
        margin: 0;
        line-height: 19px;
        white-space: pre-line;
        overflow-wrap: anywhere;
    }
}
</style>
