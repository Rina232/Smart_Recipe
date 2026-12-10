<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { ChatHistoryMessage } from '@/types/chat';
import SidePanel, { type ChatSummary } from '@/components/SidePanel.vue';
import ChatWindow from '@/components/ChatWindow.vue';

const route = useRoute();
const router = useRouter();

const isSidebarCollapsed = ref(false);

// Active chat ID comes directly from the /chat/:chatId route param
const activeChatId = computed(() => String(route.params.chatId ?? ''));

// TODO: Replace with API call to fetch user's chat list
const chats = ref<ChatSummary[]>([
    { id: '1', title: 'Как приготовить пасту карбонара?' },
    { id: '2', title: 'Рецепт классического борща' },
]);

// TODO: Replace with API call to load messages for activeChatId
const messagesByChatId = ref<Record<string, ChatHistoryMessage[]>>({
    '1': [
        {
            sender: 'user',
            messageId: 1,
            message: 'Как приготовить пасту карбонара?',
        },
        {
            sender: 'llm',
            responseType: 'recipe',
            messageId: 2,
            name: 'Классическая паста Карбонара',
            message: [
                'Классическая римская карбонара готовится без сливок — нежный соус получается за счёт эмульсии из яичных желтков, сыра пекорино и воды от варки пасты.',
                'Вот проверенный пошаговый рецепт:',
            ],
            cookingTime: 20,
            nutritionalValue: {
                calorie: 540,
                protein: 24,
                fat: 26,
                carbohydrate: 52,
            },
            imageUrl: '/assets/dish-placeholder.png',
            ingredientList: [
                { name: 'Спагетти', quantity: 200, unit: 'г', pluralize: false },
                { name: 'Гуанчале или бекон', quantity: 100, unit: 'г', pluralize: false },
                { name: 'Яичный желток', quantity: 3, unit: 'шт.', pluralize: false },
                { name: 'Сыр Пекорино Романо', quantity: 50, unit: 'г', pluralize: false },
            ],
        },
    ],
    '2': [
        {
            sender: 'user',
            messageId: 1,
            message: 'Рецепт классического борща',
        },
        {
            sender: 'llm',
            responseType: 'recipe',
            messageId: 2,
            name: 'Классический борщ с говядиной',
            message: [
                'Наваристый борщ с насыщенным рубиновым цветом получается, если отдельно пассеровать свёклу с добавлением небольшого количества кислоты.',
            ],
            cookingTime: 90,
            nutritionalValue: {
                calorie: 110,
                protein: 7,
                fat: 5,
                carbohydrate: 9,
            },
            imageUrl: '/assets/dish-placeholder.png',
            ingredientList: [
                { name: 'Говядина на кости', quantity: 500, unit: 'г', pluralize: false },
                { name: 'Свёкла', quantity: 2, unit: 'шт.', pluralize: false },
                { name: 'Картофель', quantity: 3, unit: 'шт.', pluralize: false },
                { name: 'Капуста белокочанная', quantity: 300, unit: 'г', pluralize: false },
            ],
        },
    ],
});

const activeMessages = computed<ChatHistoryMessage[]>(() => {
    return messagesByChatId.value[activeChatId.value] ?? [];
});

// --- SidePanel Handlers ---

function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function handleNewChat() {
    router.push({ name: 'chat-new' });
}

function handleSelectChat(id: string) {
    if (id === activeChatId.value) return;
    router.push({ name: 'chat', params: { chatId: id } });
    // TODO: Fetch chat history from API for `id`
}

function handleDeleteChat(id: string) {
    // TODO: Call API endpoint to delete chat
    chats.value = chats.value.filter((chat) => chat.id !== id);
    delete messagesByChatId.value[id];

    if (activeChatId.value === id) {
        router.push({ name: 'chat-new' });
    }
}

// --- ChatWindow Handlers ---

function handleMessageSubmit(prompt: string) {
    if (!activeChatId.value) return;

    if (!messagesByChatId.value[activeChatId.value]) {
        messagesByChatId.value[activeChatId.value] = [];
    }

    messagesByChatId.value[activeChatId.value].push({
        sender: 'user',
        messageId: Date.now(),
        message: prompt,
    });

    // TODO: Send prompt to LLM API for activeChatId.value and append LLMMessageResponse
}
</script>

<template>
    <div class="chat-layout">
        <SidePanel
            :chats="chats"
            :active-chat-id="activeChatId"
            :collapsed="isSidebarCollapsed"
            @toggle-sidebar="toggleSidebar"
            @new-chat="handleNewChat"
            @select-chat="handleSelectChat"
            @delete-chat="handleDeleteChat"
        />

        <main class="chat-layout__main">
            <ChatWindow
                :messages="activeMessages"
                @submit="handleMessageSubmit"
            />
        </main>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;

.chat-layout {
    display: flex;
    width: 100vw;
    height: 100vh;
    background-color: $color-surface-0;
    overflow: hidden;

    &__main {
        display: flex;
        min-width: 0;
        flex: 1;
        flex-direction: column;
        overflow: hidden;
    }
}
</style>
