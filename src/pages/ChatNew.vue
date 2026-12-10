<script setup lang="ts">
import { ref } from 'vue';
import SidePanel, { type ChatSummary } from '@/components/SidePanel.vue';
import NewChatWindow from '@/components/NewChatWindow.vue';
// Inside ChatNew.vue
import { useRouter } from 'vue-router';

const router = useRouter();

function handlePromptSubmit(prompt: string) {
    // TODO: Replace with API call to create a new chat and send the initial prompt
    const newChatId = crypto.randomUUID();

    router.push({ name: 'chat', params: { chatId: newChatId } });
}


// Sidebar collapsed state
const isSidebarCollapsed = ref(false);

// Mock chat data (replace with API call later)
const chats = ref<ChatSummary[]>([
    { id: '1', title: 'Как приготовить пасту карбонара?' },
    { id: '2', title: 'Рецепт классического борща' },
]);

// Currently selected chat (null means "new chat" screen)
const activeChatId = ref<string | null>(null);

// --- SidePanel Handlers ---

function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function handleNewChat() {
    activeChatId.value = null;
}

function handleSelectChat(id: string) {
    activeChatId.value = id;
}

function handleDeleteChat(id: string) {
    chats.value = chats.value.filter(chat => chat.id !== id);
    if (activeChatId.value === id) {
        activeChatId.value = null; // Reset to new chat screen if active was deleted
    }
}

// --- NewChatWindow Handlers ---

// function handlePromptSubmit(prompt: string) {
//     // TODO: Replace with API call to generate recipe and create chat

//     // Mocking the creation of a new chat
//     const newChat: ChatSummary = {
//         id: crypto.randomUUID(), // Modern browsers support this
//         title: prompt.length > 40 ? prompt.slice(0, 40) + '…' : prompt,
//     };

//     chats.value.unshift(newChat);
//     activeChatId.value = newChat.id;
// }
</script>

<template>
    <div class="chat-layout">
        <!-- Side Panel - always rendered; width animates via `collapsed` prop -->
        <SidePanel
            :chats="chats"
            :active-chat-id="activeChatId"
            :collapsed="isSidebarCollapsed"
            @toggle-sidebar="toggleSidebar"
            @new-chat="handleNewChat"
            @select-chat="handleSelectChat"
            @delete-chat="handleDeleteChat"
        />

        <!-- Main Content Area -->
        <main class="chat-layout__main">
            <!-- Show NewChatWindow when no chat is selected -->
            <NewChatWindow
                v-if="activeChatId === null"
                @submit="handlePromptSubmit"
            />

            <!-- Placeholder for when a chat is active -->
            <div v-else class="chat-layout__active-chat">
                <h2>Чат: {{ chats.find(c => c.id === activeChatId)?.title }}</h2>
                <p>Здесь будет отображаться история сообщений и генерация рецептов.</p>
                <p style="color: gray; font-size: 14px; margin-top: 20px;">(TODO: Интегрировать ChatWindow.vue)</p>
            </div>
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
    overflow: hidden; // Prevents whole page scroll, lets inner areas scroll independently

    &__main {
        display: flex;
        min-width: 0; // Crucial for flex children to allow internal scrolling
        flex: 1;
        flex-direction: column;
        overflow-y: auto;
    }

    &__active-chat {
        display: flex;
        padding: 24px;
        flex: 1;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
    }
}
</style>
