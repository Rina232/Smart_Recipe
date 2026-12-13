<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { RecipeOption } from '@/types/chat';

interface Props {
    options: RecipeOption[];
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    disabled: false,
});

const emit = defineEmits<{
    select: [option: RecipeOption];
}>();

const PLACEHOLDER_IMAGE = '/assets/dish-placeholder.png';
const brokenImages = reactive<Record<number, boolean>>({});

const visibleOptions = computed(() => props.options.slice(0, 4));

function getImageSrc(option: RecipeOption): string {
    if (brokenImages[option.optionId] || !option.imageUrl) {
        return PLACEHOLDER_IMAGE;
    }
    return option.imageUrl;
}

function handleImageError(optionId: number) {
    brokenImages[optionId] = true;
}

function handleSelect(option: RecipeOption) {
    if (props.disabled) return;
    emit('select', option);
}
</script>

<template>
    <div class="recipe-options" role="group" aria-label="Варианты рецептов">
        <button
            v-for="option in visibleOptions"
            :key="option.optionId"
            type="button"
            class="recipe-options__card"
            :disabled="disabled"
            @click="handleSelect(option)"
        >
            <div class="recipe-options__media">
                <img
                    :src="getImageSrc(option)"
                    :alt="option.name"
                    class="recipe-options__image"
                    loading="lazy"
                    @error="handleImageError(option.optionId)"
                />
            </div>

            <div class="recipe-options__body">
                <h3 class="recipe-options__title">{{ option.name }}</h3>

                <!-- КБЖУ -->
                <div class="recipe-options__macros" aria-label="Пищевая ценность">
                    <span class="recipe-options__macro-item">
                        {{ (option.nutritionalValue?.calorie ?? '—') }} ккал
                    </span>
                    <span class="recipe-options__dot" aria-hidden="true" />
                    <span class="recipe-options__macro-item">
                        {{ (option.nutritionalValue?.protein ?? '—') }}г белка
                    </span>
                    <span class="recipe-options__dot" aria-hidden="true" />
                    <span class="recipe-options__macro-item">
                        {{ (option.nutritionalValue?.fat ?? '—') }}г жиров
                    </span>
                    <span class="recipe-options__dot" aria-hidden="true" />
                    <span class="recipe-options__macro-item">
                        {{ (option.nutritionalValue?.carbohydrate ?? '—') }}г углеводов
                    </span>
                </div>

                <!-- Время приготовления -->
                <p class="recipe-options__time">
                    <strong class="recipe-options__label">Время приготовления:</strong>
                    <span>{{ option.cookingTime }} мин.</span>
                </p>
            </div>
        </button>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.recipe-options {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    @media (max-width: 640px) {
        grid-template-columns: 1fr;
    }

    &__card {
        display: flex;
        padding: 0;
        flex-direction: column;
        align-items: stretch;
        text-align: left;
        background-color: $color-surface-1; // #FFFDF8
        border: 1px solid $color-border-main; // #E4D9CC
        border-radius: 12px;
        transition:
            border-color 0.15s ease,
            background-color 0.15s ease,
            transform 0.15s ease;
        cursor: pointer;
        overflow: hidden;

        &:hover:not(:disabled) {
            background-color: $color-surface-highlight; // #F2E6D5
            border-color: $color-primary; // #C94B3C
            transform: translateY(-1px);
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }

        &:disabled {
            opacity: 0.65;
            cursor: not-allowed;
        }
    }

    &__media {
        width: 100%;
        height: 120px;
        flex-shrink: 0;
        background-color: $color-surface-highlight;
        border-bottom: 1px solid $color-border-main;
    }

    &__image {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    &__body {
        display: flex;
        padding: 16px 20px;
        flex: 1;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
    }

    &__title {
        @include text-heading-h4; // Alegreya Sans 18px, 600
        margin: 0;
        color: $color-text-main; // #29252A
        line-height: 22px;
    }

    &__macros {
        @include text-caption-regular; // Golos Text 12px, 400
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        color: $color-text-muted;
        line-height: 16px;
    }

    &__macro-item {
        white-space: nowrap;
    }

    &__dot {
        width: 3px;
        height: 3px;
        flex-shrink: 0;
        background-color: currentColor;
        border-radius: 50%;
    }

    &__time {
        @include text-body-regular; // Golos Text 16px, 400
        display: flex;
        margin: auto 0 0;
        padding-top: 2px;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        color: $color-text-main;
        line-height: 19px;
    }

    &__label {
        @include text-body-strong;
        color: $color-text-main;
    }
}
</style>
