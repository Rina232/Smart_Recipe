<script setup lang="ts">
import { ref, watch, nextTick, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { RecipeOption } from '@/types/chat';
import UserMessage from '@/components/UserMessage.vue';
import LLMMessage from '@/components/LLMMessage.vue';
import LLMFail from '@/components/LLMFail.vue';
import RecipeCard from '@/components/RecipeCard.vue';
import RecipeOptions from '@/components/RecipeOptions.vue';
import TextArea from '@/components/TextArea.vue';
import { useUserStore } from '@/stores/user';
import { useUserChats } from '@/composables/useUserChats';
import { guestChatStorage, GUEST_CHAT_ROUTE_ID } from '@/storage/guestChat';

interface Props {
    chatId?: string | number;
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    chatId: undefined,
    disabled: false,
});

const route = useRoute();
const router = useRouter();

const userStore = useUserStore();
const {
    messages,
    isSending,
    loadChatDetails,
    postMessage,
    selectRecipeOption,
    isLoadingChat,
} = useUserChats(false);

const resolvedChatId = computed(() =>
    String(props.chatId ?? route.params.chatId ?? route.params.id ?? '')
);
const isGuest = computed(
    () => Boolean(userStore.isGuest) || resolvedChatId.value === 'guest'
);

const prompt = ref('');
const feedRef = ref<HTMLElement | null>(null);

function scrollToLastUserMessage(smooth = true) {
    nextTick(() => {
        const feed = feedRef.value;
        if (!feed) return;

        const userRows = feed.querySelectorAll<HTMLElement>('.chat-window__row--user');
        const lastUserRow = userRows[userRows.length - 1];
        if (!lastUserRow) return;

        const topOffset = 120; // Небольшое пространство над сообщением пользователя (в px)
        const feedRect = feed.getBoundingClientRect();
        const rowRect = lastUserRow.getBoundingClientRect();
        const targetScrollTop = feed.scrollTop + (rowRect.top - feedRect.top) - topOffset;

        feed.scrollTo({
            top: Math.max(0, targetScrollTop),
        });
    });
}

onMounted(() => {
    if ((isGuest.value || resolvedChatId.value === GUEST_CHAT_ROUTE_ID) && !guestChatStorage.exists() && !isSending.value) {
        router.replace({ name: 'chat-new' });
        return;
    }
    loadChatDetails(resolvedChatId.value, isGuest.value);
    scrollToLastUserMessage(false);
});

watch([resolvedChatId, isGuest], ([newId, guest]) => {
    if ((guest || newId === GUEST_CHAT_ROUTE_ID) && !guestChatStorage.exists() && !isSending.value) {
        router.replace({ name: 'chat-new' });
        return;
    }
    loadChatDetails(newId, guest);
});

watch(
    () => messages.value.length,
    (newLen, oldLen) => {
        if (newLen === 0) return;

        const lastMessage = messages.value[newLen - 1];
        // Скроллим при отправке нового сообщения пользователем или при первоначальной загрузке истории
        if (lastMessage?.sender === 'user' || oldLen === 0) {
            scrollToLastUserMessage(oldLen > 0);
        }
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
    <section class="chat-window"
             :class="{ 'chat-window--loading': isLoadingChat }"
             aria-label="Окно чата">
        <!-- Dimmed loading overlay for chat history -->
        <div v-if="isLoadingChat"
             class="chat-window__loading-overlay"
             role="status"
             aria-live="polite">
            <div class="chat-window__loading-card">
                <div class="chat-window__wave-dots"
                     aria-hidden="true">
                    <span class="chat-window__wave-dot" />
                    <span class="chat-window__wave-dot" />
                    <span class="chat-window__wave-dot" />
                </div>
                <span class="chat-window__loading-label">Загружаем чат</span>
            </div>
        </div>

        <!-- Scrollable message feed -->
        <div ref="feedRef"
             class="chat-window__feed">
            <div class="chat-window__messages"
                 :class="{ 'chat-window__messages--pending': isSending }">

                <template v-for="item in messages"
                          :key="`${item.sender}-${item.messageId}`">
                    <!-- 1. User Message -->
                    <div v-if="item.sender === 'user'"
                         class="chat-window__row chat-window__row--user">
                        <UserMessage :message="item.message" />
                    </div>

                    <!-- 2. LLM Fail Message -->
                    <div v-else-if="item.sender === 'llm' && item.responseType === 'fail'"
                         class="chat-window__row chat-window__row--llm">
                        <LLMFail :message="item.message" />
                    </div>

                    <!-- 3, 4, 5. LLM Text + RecipeCard or RecipeOptions -->
                    <div v-else-if="item.sender === 'llm'"
                         class="chat-window__row chat-window__row--llm">
                        <template v-if="item.responseType === 'recipe'">
                            <RecipeCard :recipe="item" />
                            <LLMMessage v-if="item.message.length"
                                        :message="item.message" />
                        </template>

                        <template v-else>
                            <LLMMessage v-if="item.message.length"
                                        :message="item.message" />

                            <RecipeOptions v-if="item.responseType === 'suggestion'"
                                           :options="item.options"
                                           :disabled="disabled || isSending || isLoadingChat"
                                           @select="handleSelectOption" />
                        </template>
                    </div>
                </template>

                <div v-if="isSending"
                     class="chat-window__row chat-window__row--llm"
                     role="status"
                     aria-live="polite">
                    <div class="chat-window__thinking">
                        <span class="chat-window__thinking-label">Ищем подходящие рецепты</span>
                        <span class="chat-window__dots"
                              aria-hidden="true">
                            <span class="chat-window__dot" />
                            <span class="chat-window__dot" />
                            <span class="chat-window__dot" />
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Bottom Prompt Input -->
        <footer class="chat-window__footer">
            <form class="chat-window__form"
                  @submit.prevent="handleSubmit">
                <TextArea id="chat-prompt-input"
                          v-model="prompt"
                          placeholder="Спросите о рецепте или уточните детали..."
                          trailing-icon="/icons/ui/up-arrow-circle.svg"
                          :disabled="disabled || isSending || isLoadingChat"
                          @trailing-click="handleSubmit" />
            </form>
        </footer>
    </section>
</template>


<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.chat-window {
    position: relative;
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    background-color: $color-surface-0; // #FAF7F0

    &__wave-dots {
        display: inline-flex;
        height: 14px;
        align-items: center;
        gap: 6px;
    }

    &__wave-dot {
        display: inline-block;
        width: 8px;
        height: 8px;
        background-color: $color-primary; // #C94B3C
        border-radius: 50%;
        animation: chat-history-pulse 1.1s ease-in-out infinite;

        &:nth-child(2) {
            animation-delay: 0.18s;
        }

        &:nth-child(3) {
            animation-delay: 0.36s;
        }
    }

    @keyframes chat-history-pulse {

        0%,
        80%,
        100% {
            opacity: 0.3;
            transform: scale(0.75);
        }

        40% {
            opacity: 1;
            transform: scale(1.2);
        }
    }

    &__loading-overlay {
        position: absolute;
        inset: 0;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: rgba($color-charcoal-900, 0.08);
        backdrop-filter: blur(1.5px);
        transition: opacity 0.2s ease;
    }

    &__loading-card {
        display: flex;
        padding: 16px 24px;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        background-color: $color-surface-1; // #FFFDF8
        border: 1px solid $color-border-main; // #E4D9CC
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba($color-charcoal-900, 0.08);
    }

    &__loading-label {
        @include text-label-strong;
        color: $color-text-main;
        line-height: 19px;
    }

    &__thinking {
        @include text-body-regular;
        display: inline-flex;
        align-items: baseline;
        gap: 4px;
        color: $color-text-muted;
        line-height: 19px;
    }

    &__dots {
        display: inline-flex;
        align-items: center;
        gap: 3px;
    }

    &__dot {
        display: inline-block;
        width: 4px;
        height: 4px;
        background-color: $color-primary; // #C94B3C
        border-radius: 50%;
        animation: llm-dot-bounce 1.2s ease-in-out infinite;

        &:nth-child(2) {
            animation-delay: 0.2s;
        }

        &:nth-child(3) {
            animation-delay: 0.4s;
        }
    }

    @keyframes llm-dot-bounce {

        0%,
        80%,
        100% {
            opacity: 0.25;
            transform: translateY(0);
        }

        40% {
            opacity: 1;
            transform: translateY(-3px);
        }
    }


    &__skeleton-feed {
        display: flex;
        width: 100%;
        flex-direction: column;
        gap: 28px;
    }

    &__skeleton-bubble,
    &__skeleton-line,
    &__skeleton-card {
        position: relative;
        background-color: $color-surface-highlight; // #F2E6D5
        filter: blur(1.5px);
        overflow: hidden;

        &::after {
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg,
                    transparent 0%,
                    rgba($color-surface-1, 0.85) 50%,
                    transparent 100%);
            transform: translateX(-100%);
            animation: chat-skeleton-flash 1.35s ease-in-out infinite;
            content: '';
        }
    }

    &__skeleton-bubble {
        height: 44px;
        border-radius: 12px;

        &--user {
            width: 320px;
            max-width: 75%;
        }

        &--user-short {
            width: 220px;
            max-width: 60%;
        }
    }

    &__skeleton-line {
        height: 12px;
        border-radius: 999px;
    }

    &__skeleton-card {
        width: 100%;
        max-width: 508px;
        height: 160px;
        border-radius: 12px;
    }

    @keyframes chat-skeleton-flash {
        100% {
            transform: translateX(100%);
        }
    }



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

        &--pending {
            padding-bottom: calc(100vh - 340px);
        }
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
