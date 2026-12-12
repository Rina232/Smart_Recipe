<script setup lang="ts">
import { computed } from 'vue';

interface Props {
    growth: number;
}

const props = defineProps<Props>();

const trendState = computed<'positive' | 'negative' | 'neutral'>(() => {
    if (props.growth > 0) return 'positive';
    if (props.growth < 0) return 'negative';
    return 'neutral';
});

const formattedGrowth = computed(() => {
    const absValue = Math.abs(props.growth);
    const formatted = new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    }).format(absValue);

    return `${formatted}%`;
});
</script>

<template>
    <div
        class="growth-indicator"
        :class="`growth-indicator--${trendState}`"
    >
        <div
            class="growth-indicator__icon"
            :class="`growth-indicator__icon--${trendState}`"
            aria-hidden="true"
        />
        <span class="growth-indicator__value">{{ formattedGrowth }}</span>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.growth-indicator {
    display: inline-flex;
    align-items: center;
    gap: 2px;

    &--positive {
        color: $color-status-success; // #3F7D4A
    }

    &--negative {
        color: $color-status-danger; // #B93632
    }

    &--neutral {
        color: $color-text-muted; // rgba(41, 37, 42, 0.7)
    }

    &__icon {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        background-color: currentColor;
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;

        &--positive {
            mask-image: url('/icons/ui/up-triangle.svg');
            -webkit-mask-image: url('/icons/ui/up-triangle.svg');
        }

        &--negative {
            mask-image: url('/icons/ui/down-triangle.svg');
            -webkit-mask-image: url('/icons/ui/down-triangle.svg');
        }

        &--neutral {
            mask-image: url('/icons/ui/equals.svg');
            -webkit-mask-image: url('/icons/ui/equals.svg');
        }
    }

    &__value {
        @include text-label-strong; // Golos Text 16px, 600
        line-height: 19px;
    }
}
</style>
