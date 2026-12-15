<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SidePanel from '@/components/SidePanel.vue';
import { useUserChats } from '@/composables/useUserChats';

const router = useRouter();
const route = useRoute();

const isSidebarCollapsed = ref(false);
const {
    sidebarChats: chats,
    isLoadingList: isLoadingChats,
    removeChat,
} = useUserChats(true);

// Automatically highlights the active chat when on /chat/:chatId
const activeChatId = computed<string | null>(() => {
    if (route.name !== 'chat') return null;
    const rawId = route.params.chatId;
    return typeof rawId === 'string' && rawId ? rawId : null;
});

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
    const deleted = await removeChat(id);
    if (!deleted) return;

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
            <RouterView />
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
