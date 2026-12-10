<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import Field from '@/components/Field.vue';
import { useUserStore } from '@/stores/user';
import { useUserChats } from '@/composables/useUserChats';

interface Props {
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    disabled: false,
});

const emit = defineEmits<{
    'chat-created': [];
}>();

const router = useRouter();
const userStore = useUserStore();
const { startNewChat, isSending } = useUserChats(false);

const prompt = ref('');

async function handleSubmit() {
    const trimmed = prompt.value.trim();
    if (!trimmed || props.disabled || isSending.value) return;

    const isGuest = Boolean(userStore.isGuest);
    const chatId = await startNewChat(trimmed, isGuest);
    prompt.value = '';

    if (chatId) {
        if (!isGuest) {
            emit('chat-created');
        }
        router.push({ name: 'chat', params: { chatId } });
    }
}
</script>



<template>
    <section class="new-chat">
        <div class="new-chat__hero">
            <h1 class="new-chat__title">Smart Recipe</h1>
            <p class="new-chat__subtitle">Чтобы вы хотели сегодня приготовить?</p>
        </div>

        <form class="new-chat__form" @submit.prevent="handleSubmit">
            <Field
                id="new-chat-prompt"
                v-model="prompt"
                placeholder="Напишите, что хотите приготовить или какие продукты у вас есть…"
                trailing-icon="/icons/ui/arrow-circle-up.svg"
                @trailing-click="handleSubmit"
            />
        </form>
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
    background: radial-gradient(
        50% 50% at 50% 50%,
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
        color: $color-text-muted; // rgba(41, 37, 42, 0.7)
        line-height: 58px;
    }

    &__subtitle {
        @include text-body-regular; // 16px Golos Text
        color: $color-text-main; // #29252A
        line-height: 19px;
    }

    &__form {
        width: 100%;
        max-width: 800px; // Field width in Figma

        // Adapts standard 42px/24px Field to the 50px/32px hero prompt input in Figma
        :deep(.form-control__field) {
            min-height: 50px;
        }

        :deep(.form-control__trailing-icon) {
            width: 32px;
            height: 32px;
            opacity: 0.7; // Matches rgba(41, 37, 42, 0.7) vector fill
            transition: opacity 0.2s ease;
        }

        :deep(.form-control__trailing-button:hover .form-control__trailing-icon) {
            opacity: 1;
        }
    }
}
</style>
