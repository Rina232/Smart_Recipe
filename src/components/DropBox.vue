<script setup lang="ts" generic="T extends string | number = string">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

export interface DropBoxOption<V = string> {
    value: V;
    label: string;
}

interface Props {
    id: string;
    options: DropBoxOption<T>[];
    label?: string;
    placeholder?: string;
    leadingIcon?: string;
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    placeholder: 'Выберите...',
    disabled: false,
});

const model = defineModel<T>({ required: true });

const isOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);

const selectedOption = computed(() =>
    props.options.find((opt) => opt.value === model.value)
);

const displayLabel = computed(() =>
    selectedOption.value ? selectedOption.value.label : props.placeholder
);

function toggleDropdown() {
    if (props.disabled) return;
    isOpen.value = !isOpen.value;
}

function closeDropdown() {
    isOpen.value = false;
}

function selectOption(value: T) {
    model.value = value;
    closeDropdown();
}

function handleClickOutside(event: MouseEvent) {
    if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
        closeDropdown();
    }
}

function handleKeydown(event: KeyboardEvent) {
    if (props.disabled) return;

    if (event.key === 'Escape') {
        closeDropdown();
        return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!isOpen.value) {
            isOpen.value = true;
            return;
        }

        const currentIndex = props.options.findIndex((opt) => opt.value === model.value);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex =
            (currentIndex + delta + props.options.length) % props.options.length;
        const nextOption = props.options[nextIndex];
        if (nextOption) {
            model.value = nextOption.value;
        }
    }
}

onMounted(() => {
    document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickOutside);
});
</script>

<template>
    <div
        ref="rootRef"
        class="drop-box"
        :class="{
            'drop-box--open': isOpen,
            'drop-box--disabled': disabled,
        }"
        @keydown="handleKeydown"
    >
        <label v-if="label" :for="id" class="drop-box__label">
            {{ label }}
        </label>

        <button
            :id="id"
            type="button"
            class="drop-box__trigger"
            role="combobox"
            :aria-expanded="isOpen"
            aria-haspopup="listbox"
            :aria-controls="`${id}-listbox`"
            :disabled="disabled"
            @click="toggleDropdown"
        >
            <span class="drop-box__value-group">
                <img
                    v-if="leadingIcon"
                    :src="leadingIcon"
                    alt=""
                    class="drop-box__leading-icon"
                />
                <span
                    class="drop-box__value"
                    :class="{ 'drop-box__value--placeholder': !selectedOption }"
                >
                    {{ displayLabel }}
                </span>
            </span>

            <span class="drop-box__arrow" aria-hidden="true" />
        </button>

        <ul
            v-if="isOpen"
            :id="`${id}-listbox`"
            class="drop-box__menu"
            role="listbox"
            :aria-labelledby="label ? id : undefined"
            @click.stop
        >
            <li
                v-for="option in options"
                :key="String(option.value)"
                role="option"
                class="drop-box__option"
                :class="{
                    'drop-box__option--selected': option.value === model,
                }"
                :aria-selected="option.value === model"
                @mousedown.stop.prevent="selectOption(option.value)"
            >
                {{ option.label }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.drop-box {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;

    &__label {
        @include text-label-strong; // Golos Text 16px, 600
        color: $color-text-main; // #29252A
        line-height: 19px;
    }

    &__trigger {
        display: flex;
        width: 100%;
        min-height: 42px;
        padding: 8px 12px;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        color: $color-text-main; // #29252A
        background-color: $color-surface-1; // #FFFDF8
        border: 1px solid $color-charcoal-900; // #29252A
        border-radius: 8px;
        transition: border-color 0.2s ease, background-color 0.15s ease;

        &:hover:not(:disabled) {
            background-color: rgba($color-surface-highlight, 0.35);
        }

        &:focus-visible {
            border-color: $color-primary; // #C94B3C
            outline: 2px solid $color-primary;
            outline-offset: 1px;
        }

        &:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }
    }

    &--open .drop-box__trigger {
        border-color: $color-primary; // #C94B3C
    }

    &__value-group {
        display: flex;
        min-width: 0;
        align-items: center;
        gap: 4px;
    }

    &__leading-icon {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
    }

    &__value {
        @include text-body-regular; // Golos Text 16px, 400
        color: $color-text-main;
        line-height: 19px;
        white-space: nowrap;

        &--placeholder {
            color: $color-text-muted;
        }
    }

    &__arrow {
        display: inline-block;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        background-color: currentColor;
        mask-image: url('/icons/ui/down-triangle.svg');
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-image: url('/icons/ui/down-triangle.svg');
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;
    }

    &--open .drop-box__arrow {
        mask-image: url('/icons/ui/up-triangle.svg');
        -webkit-mask-image: url('/icons/ui/up-triangle.svg');
    }

    &__menu {
        position: absolute;
        top: calc(100% + 4px);
        right: 0;
        left: 0;
        z-index: 50;
        display: flex;
        min-width: 100%;
        padding: 4px;
        flex-direction: column;
        gap: 2px;
        background-color: $color-surface-1; // #FFFDF8
        border: 1px solid $color-charcoal-900; // #29252A
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba($color-charcoal-900, 0.1);
    }

    &__option {
        @include text-body-regular;
        padding: 6px 8px;
        color: $color-text-main;
        line-height: 19px;
        white-space: nowrap;
        border-radius: 4px;
        transition: background-color 0.15s ease;
        cursor: pointer;

        &:hover {
            background-color: rgba($color-surface-highlight, 0.65);
        }

        &--selected {
            font-weight: $font-weight-semibold;
            background-color: $color-surface-highlight; // #F2E6D5
        }
    }
}
</style>
