<script setup lang="ts">
import { computed } from 'vue';
import type { GlobalStatResponse } from '@/types/stats';
import GrowthIndicator from '@/components/GrowthIndicator.vue';

interface Props {
    title: string;
    stat: GlobalStatResponse;
    periodLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
    periodLabel: 'Рост за 7 дней',
});

const formattedCount = computed(() => {
    return new Intl.NumberFormat('ru-RU').format(props.stat.count);
});
</script>

<template>
    <article class="global-stat-card">
        <div class="global-stat-card__top">
            <h3 class="global-stat-card__title">{{ title }}</h3>
            <p class="global-stat-card__count">{{ formattedCount }}</p>
        </div>

        <div class="global-stat-card__bottom">
            <GrowthIndicator :growth="stat.growth" />
            <p class="global-stat-card__period">{{ periodLabel }}</p>
        </div>
    </article>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.global-stat-card {
    display: flex;
    width: 100%;
    min-height: 200px;
    padding: 13px 17px;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    background-color: $color-surface-1; // #FFFDF8
    border: 1px solid $color-border-main; // #E4D9CC
    border-radius: 8px;

    &__top {
        display: flex;
        width: 100%;
        flex-direction: column;
        align-items: flex-start;
        gap: 20px;
    }

    &__title {
        @include text-heading-h3; // Alegreya Sans 24px
        margin: 0;
        color: $color-text-main; // #29252A
        font-weight: 700;
        line-height: 29px;
    }

    &__count {
        @include text-body-indicator; // Golos Text 48px, 600
        margin: 0;
        color: $color-text-main; // #29252A
        line-height: 48px;
    }

    &__bottom {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
    }

    &__period {
        @include text-label-regular; // Golos Text 16px, 400
        margin: 0;
        color: $color-text-main; // #29252A
        line-height: 19px;
    }
}
</style>
