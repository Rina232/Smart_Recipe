<script setup lang="ts">
import { computed } from 'vue';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface Props {
    /** Lines/paragraphs of the LLM response from backend `_lines()`. */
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
        // Если соседние строки — элементы списка или цитаты, соединяем одним \n, иначе — двойным \n\n
        const separator = isListOrQuote(prev ?? '') && isListOrQuote(line) ? '\n' : '\n\n';
        return acc + separator + line;
    }, '');

    return DOMPurify.sanitize(marked.parse(rawMarkdown) as string);
});

</script>

<template>
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="llm-message" v-html="renderedHtml" />
</template>

<style scoped lang="scss">
@use '@/scss/mixins' as *;
@use '@/scss/variables' as *;

.llm-message {
    @include text-body-regular;
    display: flex;
    max-width: 508px;
    flex-direction: column;
    gap: 1lh;
    color: $color-text-main;
    line-height: 19px;
    overflow-wrap: anywhere;

    :deep(> *) {
        margin: 0;
    }

    :deep(p) {
        @include text-body-regular;
        line-height: 19px;
    }

    :deep(strong),
    :deep(b) {
        @include text-body-strong;
    }

    :deep(em),
    :deep(i) {
        font-style: italic;
    }

    :deep(h1),
    :deep(h2),
    :deep(h3) {
        @include text-heading-h4;
        color: $color-text-main;
        line-height: 22px;
    }

    :deep(h4),
    :deep(h5),
    :deep(h6) {
        @include text-label-strong;
        color: $color-text-main;
        line-height: 19px;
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
        line-height: 19px;

        &::marker {
            color: $color-primary;
        }
    }

    :deep(blockquote) {
        padding: 8px 12px;
        color: $color-text-muted;
        background-color: $color-surface-highlight;
        border-left: 3px solid $color-primary;
        border-radius: 0 8px 8px 0;
    }

    :deep(code) {
        padding: 1px 5px;
        font-size: $font-size-sm;
        background-color: $color-surface-highlight;
        border-radius: 4px;
    }

    :deep(pre) {
        padding: 12px;
        background-color: $color-surface-1;
        border: 1px solid $color-border-main;
        border-radius: 8px;
        overflow-x: auto;

        code {
            padding: 0;
            background-color: transparent;
        }
    }

    :deep(a) {
        color: $color-primary;
        text-decoration: underline;
        text-underline-offset: 2px;
    }

    :deep(hr) {
        height: 1px;
        background-color: $color-border-main;
        border: none;
    }
}
</style>
