<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import TextArea from '@/components/TextArea.vue';
import Button from '@/components/Button.vue';
import { useUserStore } from '@/stores/user';
import { useUserChats } from '@/composables/useUserChats';
import { onMounted } from 'vue';
import { guestChatStorage, GUEST_CHAT_ROUTE_ID } from '@/storage/guestChat';

interface Props {
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    disabled: false,
});

onMounted(() => {
    if (userStore.isGuest && guestChatStorage.exists()) {
        router.replace({ name: 'chat', params: { chatId: GUEST_CHAT_ROUTE_ID } });
    }
});

const router = useRouter();
const userStore = useUserStore();
const { startNewChat, isSending } = useUserChats(false);

const prompt = ref('');
const textAreaRef = ref<InstanceType<typeof TextArea> | null>(null);

const PROMPT_EXAMPLES = [
    'Что приготовить из курицы и грибов, но без лука?',
    'Салат с помидорами, но не люблю огурцы',
    'Что быстро приготовить на завтрак из яиц?',
    'Вегетарианское блюдо из картофеля',
] as const;

async function handleExampleClick(example: string) {
    prompt.value = example;
    await nextTick();
    textAreaRef.value?.focusAtEnd();
}

async function handleSubmit() {
    const trimmed = prompt.value.trim();
    if (!trimmed || props.disabled || isSending.value) return;

    const isGuest = Boolean(userStore.isGuest);
    prompt.value = '';

    await startNewChat(trimmed, isGuest, (chatId) => {
        router.push({ name: 'chat', params: { chatId } });
    });

}
</script>

<template>
    <section class="new-chat">
        <div class="new-chat__hero">
            <h1 class="new-chat__title">Smart Recipe</h1>
            <p class="new-chat__subtitle">Чтобы вы хотели сегодня приготовить?</p>
        </div>

        <div class="new-chat__input-area">
            <div class="new-chat__examples"
                 role="group"
                 aria-label="Примеры запросов">
                <Button v-for="example in PROMPT_EXAMPLES"
                        :key="example"
                        variant="secondary"
                        type="button"
                        class="new-chat__example-btn"
                        :disabled="disabled || isSending"
                        @click="handleExampleClick(example)">
                    {{ example }}
                </Button>
            </div>

            <form class="new-chat__form"
                  @submit.prevent="handleSubmit">
                <TextArea id="new-chat-prompt"
                          ref="textAreaRef"
                          v-model="prompt"
                          placeholder="Напишите, что хотите приготовить или какие продукты у вас есть…"
                          trailing-icon="/icons/ui/up-arrow-circle.svg"
                          :disabled="disabled || isSending"
                          @trailing-click="handleSubmit" />
            </form>
        </div>
    </section>
</template>


<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.new-chat {
    display: flex;
    min-height: 100vh;
    padding: 24px;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 60px; // Frame 123 gap
    background: radial-gradient(50% 50% at 50% 50%,
            $color-surface-highlight 0%, // #F2E6D5
            $color-surface-0 100% // #FAF7F0
        );

    &__hero {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px; // Frame 125 gap
        text-align: center;
    }

    &__title {
        @include text-heading-h1; // 48px Alegreya Sans Bold (Heading/H0 in Figma)
        margin: 0;
        color: $color-text-muted; // rgba(41, 37, 42, 0.7)
        line-height: 58px;
    }

    &__subtitle {
        @include text-body-regular; // 16px Golos Text
        margin: 0;
        color: $color-text-main; // #29252A
        line-height: 19px;
    }

    &__input-area {
        display: flex;
        width: 100%;
        max-width: 800px; // Field width in Figma
        flex-direction: column;
        gap: 12px;
    }

    &__examples {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
    }

    &__example-btn {
        @include text-body-regular;
        color: $color-text-main;
        font-size: $font-size-sm;
        text-align: left;
        border-color: $color-border-main;
        border-radius: 20px;

        &:hover:not(.button--disabled) {
            color: $color-primary;
            border-color: $color-primary;
        }
    }

    &__form {
        width: 100%;
    }
}
</style>
