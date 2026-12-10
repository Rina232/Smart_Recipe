<script setup lang="ts">
interface Props {
    /** Paragraphs of the LLM response — each item is rendered as a separate paragraph. */
    message: string[];
}

withDefaults(defineProps<Props>(), {
    message: () => [],
});
</script>

<template>
    <div class="llm-message">
        <p v-for="(paragraph, index) in message" :key="index" class="llm-message__paragraph">
            {{ paragraph }}
        </p>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/mixins' as *;
/* adjust path to your styles folder */
@use '@/scss/variables' as *;

.llm-message {
    display: flex;
    max-width: 508px;
    flex-direction: column;
    /* one empty line between paragraphs = one line-height */
    gap: 1lh;
    color: $color-text-main;
}

.llm-message__paragraph {
    @include text-body-regular;
    margin: 0;
    line-height: 19px;
    /* per llmtext.txt spec */
    white-space: pre-line;
    /* preserves any intentional \n inside a paragraph */
    overflow-wrap: anywhere;
}
</style>
