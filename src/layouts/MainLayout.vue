<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SidePanel, { type ChatSummary } from '@/components/SidePanel.vue';
import { useUserStore } from '@/stores/user';
import { getChatList, deleteChat } from '@/api';

const route = useRoute();
const router = useRouter();

const isSidebarCollapsed = ref(false);
const chats = ref<ChatSummary[]>([]);

// Automatically highlights the active chat when on /chat/:chatId
const activeChatId = computed<string | null>(() => {
    if (route.name !== 'chat') return null;
    const rawId = route.params.chatId;
    return typeof rawId === 'string' && rawId ? rawId : null;
});


const userStore = useUserStore();

const isLoadingChats = ref(false);

async function loadChats() {
    if (userStore.isGuest) {
        chats.value = [];
        return;
    }
    isLoadingChats.value = true;
    try {
        const result = await getChatList();
        if (result.ok) {
            chats.value = result.data.chats.map((chat) => ({
                id: String(chat.chatId),
                title: chat.name,
            }));
        }
    } finally {
        isLoadingChats.value = false;
    }
}



onMounted(loadChats);

function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value;
}

function handleNewChat() {
    router.push({ name: 'chat-new' });
}

function handleSelectChat(id: string) {
    if (id === activeChatId.value) return;
    router.push({ name: 'chat', params: { chatId: id } });
}

async function handleDeleteChat(id: string) {
    const result = await deleteChat({ chatId: Number(id) });
    if (!result.ok) return;

    chats.value = chats.value.filter((chat) => chat.id !== id);

    if (activeChatId.value === id) {
        router.push({ name: 'chat-new' });
    }
}
</script>

<template>
    <div class="main-layout">
        <SidePanel :chats="chats" :active-chat-id="activeChatId" :collapsed="isSidebarCollapsed"
            :loading="isLoadingChats" @toggle-sidebar="toggleSidebar" @new-chat="handleNewChat"
            @select-chat="handleSelectChat" @delete-chat="handleDeleteChat" />

        <main class="main-layout__content">
            <RouterView @chat-created="loadChats" />
        </main>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;

.main-layout {
    display: flex;
    width: 100%;
    height: 100dvh;
    min-height: 0;
    background-color: $color-surface-0;
    overflow: hidden;

    &__content {
        display: flex;
        min-width: 0;
        min-height: 0;
        flex: 1;
        flex-direction: column;
        overflow: hidden;
    }
}
</style>
