<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from 'vue';

interface Props {
    label?: string;
    id: string;
    placeholder?: string;
    errors?: string[];
    trailingIcon?: string;
    disabled?: boolean;
    rows?: number;
    maxHeight?: number;
}

const props = withDefaults(defineProps<Props>(), {
    errors: () => [],
    trailingIcon: '/icons/ui/up-arrow-circle.svg',
    disabled: false,
    rows: 1,
    maxHeight: 180,
});

const model = defineModel<string>({ required: true });

const emit = defineEmits<{
    'trailing-click': [];
    focus: [event: FocusEvent];
    blur: [event: FocusEvent];
}>();

const textareaRef = ref<HTMLTextAreaElement | null>(null);
const hasContent = computed(() => model.value.trim().length > 0);

function resize() {
    const el = textareaRef.value;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, props.maxHeight)}px`;
}

watch(model, () => nextTick(resize));
onMounted(resize);

function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (hasContent.value && !props.disabled) {
            emit('trailing-click');
        }
    }
}

function handleTrailingClick() {
    if (!hasContent.value || props.disabled) return;
    emit('trailing-click');
}

function focusAtEnd() {
    const el = textareaRef.value;
    if (!el) return;
    el.focus();
    const length = el.value.length;
    el.setSelectionRange(length, length);
}

defineExpose({
    focusAtEnd,
});
</script>

<template>
    <div class="form-control" :class="{
        'form-control--error': errors.length > 0,
        'form-control--disabled': disabled,
    }">
        <label v-if="label" :for="id" class="form-control__label">{{ label }}</label>

        <div class="form-control__field">
            <textarea :id="id" ref="textareaRef" v-model="model" :rows="rows" :placeholder="placeholder"
                :disabled="disabled" class="form-control__textarea" :aria-invalid="errors.length > 0"
                :aria-describedby="errors.length > 0 ? `${id}-error` : undefined" @keydown="handleKeydown"
                @focus="emit('focus', $event)" @blur="emit('blur', $event)" />

            <button v-if="trailingIcon" type="button" class="form-control__trailing-button"
                :class="{ 'form-control__trailing-button--active': hasContent }" :disabled="!hasContent || disabled"
                aria-label="Отправить сообщение" @click="handleTrailingClick">
                <div class="form-control__trailing-icon" :class="{ 'form-control__trailing-icon--active': hasContent }"
                    :style="{ '--icon': `url('${trailingIcon}')` }" aria-hidden="true" />
            </button>
        </div>

        <ul v-if="errors.length > 0" :id="`${id}-error`" class="form-control__errors">
            <li v-for="(error, index) in errors" :key="index" class="form-control__error">
                {{ error }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/mixins' as *;
@use '@/scss/variables' as *;

.form-control {
    display: flex;
    width: 100%;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;

    &__label {
        @include text-label-strong;
        color: $color-text-main;
    }

    &__field {
        display: flex;
        width: 100%;
        min-height: 50px;
        padding: 9px 12px;
        align-items: flex-end;
        gap: 10px;
        background-color: $color-surface-1;
        border: 1px solid $color-charcoal-900;
        border-radius: 8px;
        transition: border-color 0.2s ease;

        &:focus-within {
            border-color: $color-primary; // #C94B3C
        }
    }

    &__textarea {
        @include text-body-regular;
        min-width: 0;
        margin: auto 0;
        padding: 0;
        flex: 1;
        color: $color-text-main;
        line-height: 24px; // Increased from 19px for better multi-line readability
        background: transparent;
        border: none;
        outline: none;
        resize: none;
        overflow-y: auto;

        &::placeholder {
            color: $color-text-muted;
        }
    }

    &__trailing-button {
        display: inline-flex;
        width: 32px;
        height: 32px;
        padding: 0;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: none;
        border-radius: 50%;
        cursor: default;

        &--active {
            cursor: pointer;
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }

    &__trailing-icon {
        width: 28px;
        height: 28px;
        flex-shrink: 0;
        background-color: $color-text-muted;
        mask-image: var(--icon);
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-image: var(--icon);
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;
        transition:
            width 0.15s ease,
            height 0.15s ease,
            background-color 0.15s ease;

        &--active {
            width: 32px;
            height: 32px;
            background-color: $color-primary; // #C94B3C
        }
    }

    &__errors {
        display: flex;
        width: 100%;
        flex-direction: column;
        gap: 4px;
    }

    &__error {
        @include text-caption-regular;
        color: $color-status-danger;
    }

    &--error {
        .form-control__field {
            border-color: $color-status-danger;

            &:focus-within {
                border-color: $color-status-danger;
            }
        }

        .form-control__trailing-icon {
            background-color: $color-status-danger;
        }
    }

    &--disabled {
        .form-control__field {
            background-color: rgba($color-surface-1, 0.6);
            border-color: $color-border-main;
            opacity: 0.65;
            cursor: not-allowed;
        }

        .form-control__textarea {
            cursor: not-allowed;
        }
    }
}
</style>
