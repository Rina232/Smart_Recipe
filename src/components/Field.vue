<script setup lang="ts">
interface Props {
    label?: string;
    id: string;
    type?: 'text' | 'password';
    placeholder?: string;
    errors?: string[];
    leadingIcon?: string;
    trailingIcon?: string;
    showErrorIcon?: boolean;
    errorIcon?: string;
    autocomplete?: string;
}

withDefaults(defineProps<Props>(), {
    type: 'text',
    errors: () => [],
    showErrorIcon: false,
    errorIcon: '/icons/ui/exclamation.svg',
})

const model = defineModel<string>({ required: true })

const emit = defineEmits<{
    'trailing-click': []
    focus: [event: FocusEvent]
    blur: [event: FocusEvent]
}>()

function onFocus(event: FocusEvent) {
    emit('focus', event)
}

function onBlur(event: FocusEvent) {
    emit('blur', event)
}
</script>

<template>
    <div class="form-control" :class="{ 'form-control--error': errors.length > 0 }">
        <label v-if="label" :for="id" class="form-control__label">{{ label }}</label>

        <div class="form-control__field">
            <img v-if="leadingIcon" :src="leadingIcon" alt="" class="form-control__leading-icon" />
            <input :id="id" v-model="model" :type="type" :placeholder="placeholder" :autocomplete="autocomplete"
                class="form-control__input" :aria-invalid="errors.length > 0"
                :aria-describedby="errors.length > 0 ? `${id}-error` : undefined" @focus="onFocus" @blur="onBlur" />
            <button v-if="showErrorIcon || trailingIcon" type="button" class="form-control__trailing-button"
                :aria-label="showErrorIcon ? 'Ошибка в поле' : undefined" @click="emit('trailing-click')">
                <span class="form-control__trailing-icon"
                    :class="{ 'form-control__trailing-icon--error': showErrorIcon }"
                    :style="{ '--icon': `url('${showErrorIcon ? errorIcon : trailingIcon}')` }" aria-hidden="true" />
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
        min-height: 42px;
        padding: 8px 12px;
        align-items: center;
        gap: 4px;
        background-color: $color-surface-1;
        border: 1px solid $color-charcoal-900;
        border-radius: 8px;
        transition: border-color 0.2s ease;

        &:focus-within {
            border-color: $color-primary; // #C94B3C
        }
    }

    &__leading-icon {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
    }

    &__input {
        @include text-body-regular;
        min-width: 0; // Prevents input from overflowing flex container
        padding: 0;
        flex: 1;
        color: $color-text-main;
        background: transparent;
        border: none;
        outline: none;

        &::placeholder {
            color: $color-text-muted;
        }
    }

    &__trailing-button {
        display: inline-flex;
        margin-left: 6px; // Matches the 10px total gap between input group and trailing icon
        padding: 0;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: none;
        border-radius: 4px;

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }

    &__trailing-icon {
        display: inline-block;
        width: 24px;
        height: 24px;
        flex-shrink: 0;
        background-color: currentColor; // ← цвет иконки = цвет текста
        mask-image: var(--icon);
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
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

    // Error state modifier
    &--error {
        .form-control__field {
            border-color: $color-status-danger;

            &:focus-within {
                border-color: $color-status-danger;
            }
        }

        .form-control__trailing-icon {
            color: $color-status-danger;
        }
    }
}
</style>
