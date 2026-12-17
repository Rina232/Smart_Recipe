<script setup lang="ts">
import { ref, watch } from 'vue'
import type { LLMRecipe, Ingredient } from '@/types/chat'
import { pluralizeUnit } from '@/utils/pluralize'

type RecipeCardData = Pick<
    LLMRecipe,
    'name' | 'cookingTime' | 'nutritionalValue' | 'imageUrl' | 'ingredientList'
>

interface Props {
    recipe: RecipeCardData;
}

const props = defineProps<Props>()

const PLACEHOLDER_IMAGE = '/assets/dish-placeholder.png'
const imgSrc = ref(props.recipe.imageUrl || PLACEHOLDER_IMAGE)

watch(
    () => props.recipe.imageUrl,
    (newUrl) => {
        imgSrc.value = newUrl || PLACEHOLDER_IMAGE
    }
)

function handleImageError() {
    if (imgSrc.value !== PLACEHOLDER_IMAGE) {
        imgSrc.value = PLACEHOLDER_IMAGE
    }
}

function formatIngredient(item: Ingredient): string {
    if (item.quantity == null) {
        return `${item.name} — ${item.unit}`
    }

    if (item.pluralize) {
        const unitLabel = item.quantity === null ? item.unit : pluralizeUnit(item.quantity, item.unit)
        return `${item.name} — ${item.quantity} ${unitLabel}`
    }

    const compactUnits = new Set(['г', 'кг', 'мл', 'л'])
    const separator = compactUnits.has(item.unit.trim().toLowerCase()) ? '' : ' '
    return `${item.name} — ${item.quantity}${separator}${item.unit}`
}
</script>

<template>
    <article class="recipe-card">
        <div class="recipe-card__media">
            <img
                :src="imgSrc"
                :alt="recipe.name"
                class="recipe-card__image"
                loading="lazy"
                @error="handleImageError"
            />
        </div>

        <div class="recipe-card__body">
            <h2 class="recipe-card__title">{{ recipe.name }}</h2>

            <!-- КБЖУ -->
            <div class="recipe-card__macros" aria-label="Пищевая ценность">
                <span class="recipe-card__macro-item">
                    {{ (recipe.nutritionalValue?.calorie ?? '—') }} ккал
                </span>
                <span class="recipe-card__dot" aria-hidden="true" />
                <span class="recipe-card__macro-item">
                    {{ (recipe.nutritionalValue?.protein ?? '—') }}г белка
                </span>
                <span class="recipe-card__dot" aria-hidden="true" />
                <span class="recipe-card__macro-item">
                    {{ (recipe.nutritionalValue?.fat ?? '—') }}г жиров
                </span>
                <span class="recipe-card__dot" aria-hidden="true" />
                <span class="recipe-card__macro-item">
                    {{ (recipe.nutritionalValue?.carbohydrate ?? '—') }}г углеводов
                </span>
            </div>

            <!-- Время приготовления -->
            <p class="recipe-card__time">
                <strong class="recipe-card__label">Время приготовления:</strong>
                <span>{{ recipe.cookingTime }} мин.</span>
            </p>

            <!-- Ингредиенты -->
            <div v-if="recipe.ingredientList.length" class="recipe-card__ingredients">
                <h3 class="recipe-card__label">Ингредиенты:</h3>
                <ul class="recipe-card__list">
                    <li
                        v-for="(ingredient, index) in recipe.ingredientList"
                        :key="`${ingredient.name}-${index}`"
                        class="recipe-card__list-item"
                    >
                        <span class="recipe-card__dot" aria-hidden="true" />
                        <span>{{ formatIngredient(ingredient) }}</span>
                    </li>
                </ul>
            </div>
        </div>
    </article>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.recipe-card {
    display: flex;
    width: 100%;
    max-width: 449px;
    flex-direction: column;
    background-color: $color-surface-1; // #FFFDF8
    border: 1px solid $color-border-main; // #E4D9CC
    border-radius: 12px;
    overflow: hidden;

    &__media {
        width: 100%;
        height: 132px;
        flex-shrink: 0;
        background-color: $color-surface-highlight;
        border-bottom: 1px solid $color-border-main; // #E4D9CC
    }

    &__image {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    &__body {
        display: flex;
        padding: 24px;
        flex-direction: column;
        align-items: flex-start;
        gap: 16px;
    }

    &__title {
        @include text-heading-h3; // Alegreya Sans 24px
        margin: 0;
        color: $color-text-main; // #29252A
        font-weight: 700;
        line-height: 29px;
    }

    &__macros {
        @include text-body-regular;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        color: $color-text-main;
        line-height: 19px;
    }

    &__macro-item {
        white-space: nowrap;
    }

    &__dot {
        width: 4px;
        height: 4px;
        flex-shrink: 0;
        background-color: $color-text-main; // #29252A
        border-radius: 50%;
    }

    &__time {
        @include text-body-regular;
        display: flex;
        margin: 0;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        color: $color-text-main;
        line-height: 19px;
    }

    &__label {
        @include text-body-strong;
        margin: 0;
        color: $color-text-main;
        line-height: 19px;
    }

    &__ingredients {
        display: flex;
        width: 100%;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
    }

    &__list {
        display: flex;
        width: 100%;
        margin: 0;
        padding: 0 0 0 16px;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        list-style: none;
    }

    &__list-item {
        @include text-body-regular;
        display: flex;
        align-items: center;
        gap: 8px;
        color: $color-text-main;
        line-height: 19px;
    }
}
</style>
