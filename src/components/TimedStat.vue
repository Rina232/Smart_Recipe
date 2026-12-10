<script setup lang="ts">
import { computed } from 'vue';
import type { GlobalStatResponse } from '@/types/stats';
import GrowthIndicator from '@/components/GrowthIndicator.vue';

interface Props {
    title: string;
    stat: GlobalStatResponse;
}

const props = defineProps<Props>();

const formattedCount = computed(() => {
    return new Intl.NumberFormat('en-US').format(props.stat.count);
});
</script>

<template>
    <div class="timed-stat">
        <h3 class="timed-stat__title">{{ title }}</h3>

        <div class="timed-stat__metrics">
            <span class="timed-stat__count">{{ formattedCount }}</span>
            <GrowthIndicator :growth="stat.growth" />
        </div>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.timed-stat {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;

    &__title {
        @include text-heading-h3; // Alegreya Sans 24px
        margin: 0;
        color: $color-text-main; // #29252A
        font-weight: 700;
        line-height: 29px;
    }

    &__metrics {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 4px;
    }

    &__count {
        @include text-body-indicator; // Golos Text 48px, 600
        color: $color-text-main; // #29252A
        line-height: 48px;
    }
}
</style>
