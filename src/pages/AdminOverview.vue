<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import SidePanel, { type ChatSummary } from '@/components/SidePanel.vue';
import AdminPanel from '@/components/AdminPanel.vue';

const router = useRouter();

const isSidebarCollapsed = ref(false);

// TODO: Replace with shared chat store or API call to fetch user's chat list
const chats = ref<ChatSummary[]>([
    { id: '1', title: 'Как приготовить пасту карбонара?' },
    { id: '2', title: 'Рецепт классического борща' },
]);

function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function handleNewChat() {
    router.push({ name: 'chat-new' });
}

function handleSelectChat(id: string) {
    router.push({ name: 'chat', params: { chatId: id } });
}

function handleDeleteChat(id: string) {
    // TODO: Call API endpoint to delete chat
    chats.value = chats.value.filter((chat) => chat.id !== id);
}
</script>

<template>
    <div class="admin-layout">
        <SidePanel
            :chats="chats"
            :active-chat-id="null"
            :collapsed="isSidebarCollapsed"
            @toggle-sidebar="toggleSidebar"
            @new-chat="handleNewChat"
            @select-chat="handleSelectChat"
            @delete-chat="handleDeleteChat"
        />

        <main class="admin-layout__main">
            <AdminPanel />
        </main>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;

.admin-layout {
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
