<script setup lang="ts">
import Toast from '@/components/Toast.vue';
import { useToast } from '@/composables/useToast';

const { toasts, removeToast } = useToast();
</script>

<template>
    <Teleport to="body">
        <div class="toast-stack" aria-label="Уведомления">
            <TransitionGroup name="toast-slide">
                <Toast
                    v-for="item in toasts"
                    :id="item.id"
                    :key="item.id"
                    :title="item.title"
                    :message="item.message"
                    :variant="item.variant"
                    :duration="item.duration"
                    @close="removeToast"
                />
            </TransitionGroup>
        </div>
    </Teleport>
</template>

<style scoped lang="scss">
.toast-stack {
    position: fixed;
    top: 24px;
    right: 24px;
    z-index: 1000;
    display: flex;
    width: 420px;
    max-width: calc(100vw - 48px);
    flex-direction: column;
    align-items: flex-end;
    gap: 12px;
    pointer-events: none;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
    transition: all 0.25s ease;
}

.toast-slide-enter-from {
    opacity: 0;
    transform: translateX(24px);
}

.toast-slide-leave-to {
    opacity: 0;
    transform: translateX(24px);
}

.toast-slide-move {
    transition: transform 0.25s ease;
}
</style>
