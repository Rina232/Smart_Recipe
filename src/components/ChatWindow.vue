<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue';
import type { ChatHistoryMessage } from '@/types/chat';
import UserMessage from '@/components/UserMessage.vue';
import LLMMessage from '@/components/LLMMessage.vue';
import RecipeCard from '@/components/RecipeCard.vue';
import Field from './Field.vue';

interface Props {
    messages: ChatHistoryMessage[];
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    disabled: false,
});

const emit = defineEmits<{
    submit: [prompt: string];
}>();

const prompt = ref('');
const feedRef = ref<HTMLElement | null>(null);

function scrollToBottom() {
    nextTick(() => {
        if (feedRef.value) {
            feedRef.value.scrollTop = feedRef.value.scrollHeight;
        }
    });
}

onMounted(scrollToBottom);

watch(
    () => props.messages.length,
    () => {
        scrollToBottom();
    }
);

function handleSubmit() {
    const trimmed = prompt.value.trim();
    if (!trimmed || props.disabled) return;

    emit('submit', trimmed);
    prompt.value = '';
}
</script>

<template>
    <section class="chat-window" aria-label="Окно чата">
        <!-- Scrollable message feed -->
        <div ref="feedRef" class="chat-window__feed">
            <div class="chat-window__messages">
                <template v-for="item in messages" :key="`${item.sender}-${item.messageId}`">
                    <!-- User Message -->
                    <div
                        v-if="item.sender === 'user'"
                        class="chat-window__row chat-window__row--user"
                    >
                        <UserMessage :message="item.message" />
                    </div>

                    <!-- LLM Message (text + optional recipe card) -->
                    <div
                        v-else-if="item.sender === 'llm'"
                        class="chat-window__row chat-window__row--llm"
                    >
                        <LLMMessage v-if="item.message.length" :message="item.message" />

                        <RecipeCard
                            v-if="item.responseType === 'recipe'"
                            :recipe="item"
                        />

                        <!-- TODO: Add support for item.responseType === 'suggestion' (RecipeOption cards) -->
                        <!-- TODO: Add support for item.responseType === 'fail' -->
                    </div>
                </template>
            </div>
        </div>

        <!-- Bottom Prompt Input -->
        <footer class="chat-window__footer">
            <form class="chat-window__form" @submit.prevent="handleSubmit">
                <Field
                    id="chat-prompt-input"
                    v-model="prompt"
                    placeholder="Спросите о рецепте или уточните детали..."
                    trailing-icon="/icons/ui/up-arrow-circle.svg"
                    @trailing-click="handleSubmit"
                />
            </form>
        </footer>
    </section>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.chat-window {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    background-color: $color-surface-0; // #FAF7F0

    &__feed {
        display: flex;
        min-height: 0;
        padding: 32px 24px 16px;
        flex: 1;
        flex-direction: column;
        align-items: center;
        overflow-y: auto;
    }

    &__messages {
        display: flex;
        width: 100%;
        max-width: 760px;
        flex-direction: column;
        gap: 24px;
    }

    &__row {
        display: flex;
        width: 100%;
        flex-direction: column;

        &--user {
            align-items: flex-end;
        }

        &--llm {
            align-items: flex-start;
            gap: 16px;
        }
    }

    &__footer {
        display: flex;
        width: 100%;
        padding: 16px 24px 24px;
        flex-shrink: 0;
        justify-content: center;
        background-color: $color-surface-0;
    }

    &__form {
        width: 100%;
        max-width: 760px;
    }
}
</style>
