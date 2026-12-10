<script setup lang="ts">
import { ref, watch, nextTick, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import type { RecipeOption } from '@/types/chat';
import UserMessage from '@/components/UserMessage.vue';
import LLMMessage from '@/components/LLMMessage.vue';
import LLMFail from '@/components/LLMFail.vue';
import RecipeCard from '@/components/RecipeCard.vue';
import RecipeOptions from '@/components/RecipeOptions.vue';
import TextArea from '@/components/TextArea.vue';
import { useUserStore } from '@/stores/user';
import { useUserChats } from '@/composables/useUserChats';

interface Props {
    chatId?: string | number;
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    chatId: undefined,
    disabled: false,
});

const route = useRoute();
const userStore = useUserStore();
const {
    messages,
    isSending,
    loadChatDetails,
    postMessage,
    selectRecipeOption,
} = useUserChats(false);

const resolvedChatId = computed(() =>
    String(props.chatId ?? route.params.chatId ?? route.params.id ?? '')
);
const isGuest = computed(
    () => Boolean(userStore.isGuest) || resolvedChatId.value === 'guest'
);

const prompt = ref('');
const feedRef = ref<HTMLElement | null>(null);

function scrollToBottom() {
    nextTick(() => {
        if (feedRef.value) {
            feedRef.value.scrollTop = feedRef.value.scrollHeight;
        }
    });
}

onMounted(() => {
    loadChatDetails(resolvedChatId.value, isGuest.value);
    scrollToBottom();
});

watch([resolvedChatId, isGuest], ([newId, guest]) => {
    loadChatDetails(newId, guest);
});

watch(
    () => messages.value.length,
    () => {
        scrollToBottom();
    }
);

async function handleSubmit() {
    const trimmed = prompt.value.trim();
    if (!trimmed || props.disabled || isSending.value) return;

    prompt.value = '';
    await postMessage(resolvedChatId.value, trimmed, isGuest.value);
}

async function handleSelectOption(option: RecipeOption) {
    if (props.disabled || isSending.value) return;
    await selectRecipeOption(resolvedChatId.value, option.optionId, option.name, isGuest.value);
}
</script>

<template>
    <section class="chat-window" aria-label="Окно чата">
        <!-- Scrollable message feed -->
        <div ref="feedRef" class="chat-window__feed">
            <div class="chat-window__messages">
                <template v-for="item in messages" :key="`${item.sender}-${item.messageId}`">
                    <!-- 1. User Message -->
                    <div v-if="item.sender === 'user'" class="chat-window__row chat-window__row--user">
                        <UserMessage :message="item.message" />
                    </div>

                    <!-- 2. LLM Fail Message -->
                    <div v-else-if="item.sender === 'llm' && item.responseType === 'fail'"
                        class="chat-window__row chat-window__row--llm">
                        <LLMFail :message="item.message" />
                    </div>

                    <!-- 3, 4, 5. LLM Text + RecipeCard or RecipeOptions -->
                    <div v-else-if="item.sender === 'llm'" class="chat-window__row chat-window__row--llm">
                        <template v-if="item.responseType === 'recipe'">
                            <RecipeCard :recipe="item" />
                            <LLMMessage v-if="item.message.length" :message="item.message" />
                        </template>

                        <template v-else>
                            <LLMMessage v-if="item.message.length" :message="item.message" />

                            <RecipeOptions v-if="item.responseType === 'suggestion'" :options="item.options"
                                :disabled="disabled || isSending" @select="handleSelectOption" />
                        </template>
                    </div>
                </template>
            </div>
        </div>

        <!-- Bottom Prompt Input -->
        <footer class="chat-window__footer">
            <form class="chat-window__form" @submit.prevent="handleSubmit">
                <TextArea
                    id="chat-prompt-input"
                    v-model="prompt"
                    placeholder="Спросите о рецепте или уточните детали..."
                    trailing-icon="/icons/ui/up-arrow-circle.svg"
                    :disabled="disabled || isSending"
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
        padding: 24px 24px 12px;
        flex: 1;
        flex-direction: column;
        align-items: center;
        overflow-y: auto;
    }

    &__messages {
        display: flex;
        width: 100%;
        max-width: 1100px;
        flex-direction: column;
        gap: 32px;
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
        padding: 12px 24px 24px;
        flex-shrink: 0;
        justify-content: center;
        background-color: $color-surface-0;
    }

    &__form {
        width: 100%;
        max-width: 1100px;
    }
}
</style>
