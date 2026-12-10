<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'
import Button from './Button.vue'

interface Props {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
    confirmLabel: 'Подтвердить',
    cancelLabel: 'Отмена',
})

const emit = defineEmits<{
    confirm: [];
    cancel: [];
}>()

function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && props.open) {
        emit('cancel')
    }
}

watch(
    () => props.open,
    (isOpen) => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeydown)
        } else {
            document.removeEventListener('keydown', handleKeydown)
        }
    },
    { immediate: true },
)

onBeforeUnmount(() => {
    document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
    <Teleport to="body">
        <div
            v-if="open"
            class="confirm-popup-overlay"
            role="presentation"
            @click.self="emit('cancel')"
        >
            <div
                class="confirm-popup"
                role="dialog"
                aria-modal="true"
                :aria-labelledby="title ? 'confirm-popup-title' : undefined"
                @click.stop
            >
                <div class="confirm-popup__body">
                    <h2 id="confirm-popup-title" class="confirm-popup__title">
                        {{ title }}
                    </h2>
                    <p v-if="description" class="confirm-popup__description">
                        {{ description }}
                    </p>
                </div>

                <div class="confirm-popup__actions">
                    <Button variant="secondary" @click="emit('cancel')">
                        {{ cancelLabel }}
                    </Button>
                    <Button variant="primary" @click="emit('confirm')">
                        {{ confirmLabel }}
                    </Button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.confirm-popup-overlay {
    position: fixed;
    inset: 0;
    z-index: 1100;
    display: flex;
    padding: 24px 16px;
    align-items: center;
    justify-content: center;
    background-color: rgba($color-charcoal-900, 0.45);
}

.confirm-popup {
    display: flex;
    width: 100%;
    max-width: 420px;
    padding: 24px 32px;
    flex-direction: column;
    gap: 24px;
    background-color: $color-surface-1; // #FFFDF8
    border: 2px solid $color-border-main; // #E4D9CC
    border-radius: 12px;
    box-shadow: 0 12px 32px rgba($color-charcoal-900, 0.16);

    &__body {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    &__title {
        @include text-heading-h3; // Alegreya Sans 24px
        margin: 0;
        color: $color-text-main; // #29252A
        font-weight: 700;
        line-height: 29px;
    }

    &__description {
        @include text-body-regular; // Golos Text 16px
        margin: 0;
        color: $color-text-muted;
        line-height: 21px;
        word-break: break-word;
    }

    &__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
    }
}
</style>
