<script setup lang="ts">
import { computed } from 'vue';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface Props {
    /** Paragraphs of the error response — each item is rendered as a separate block. */
    message: string[];
}

const props = withDefaults(defineProps<Props>(), {
    message: () => [],
});

marked.setOptions({
    gfm: true,
    breaks: true,
});

const renderedHtml = computed(() => {
    const isListOrQuote = (line: string) => /^(\s*([-*+]|\d+\.)\s+|>\s)/.test(line);

    const rawMarkdown = props.message.reduce((acc, line, idx) => {
        if (idx === 0) return line;
        const prev = props.message[idx - 1];
        const separator = isListOrQuote(prev ?? '') && isListOrQuote(line) ? '\n' : '\n\n';
        return acc + separator + line;
    }, '');

    return DOMPurify.sanitize(marked.parse(rawMarkdown) as string);
});
</script>

<template>
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="llm-fail" role="alert" v-html="renderedHtml" />
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.llm-fail {
    @include text-body-regular;
    display: flex;
    max-width: 508px;
    flex-direction: column;
    gap: 1lh;
    color: $color-status-danger; // #B93632
    line-height: 19px;
    overflow-wrap: anywhere;

    :deep(> *) {
        margin: 0;
    }

    :deep(p) {
        @include text-body-regular;
        color: inherit;
        line-height: 19px;
    }

    :deep(strong),
    :deep(b) {
        @include text-body-strong;
        color: inherit;
    }

    :deep(em),
    :deep(i) {
        font-style: italic;
    }

    :deep(ul),
    :deep(ol) {
        display: flex;
        padding-left: 20px;
        flex-direction: column;
        gap: 6px;
    }

    :deep(li) {
        @include text-body-regular;
        color: inherit;
        line-height: 19px;

        &::marker {
            color: $color-status-danger;
        }
    }

    :deep(code) {
        padding: 1px 5px;
        font-size: $font-size-sm;
        background-color: rgba($color-status-danger, 0.08);
        border-radius: 4px;
    }

    :deep(blockquote) {
        padding: 8px 12px;
        background-color: rgba($color-status-danger, 0.06);
        border-left: 3px solid $color-status-danger;
        border-radius: 0 8px 8px 0;
    }

    :deep(a) {
        color: inherit;
        text-decoration: underline;
        text-underline-offset: 2px;
    }
}
</style>
