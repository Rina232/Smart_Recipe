<script setup lang="ts">
import type { GlobalStatResponse } from '@/types/stats';
import TimedStat from '@/components/TimedStat.vue';

export type StatPeriod = '1d' | '3d' | '7d' | '1m';

interface Props {
    activeUsers: GlobalStatResponse;
    newChats: GlobalStatResponse;
    messages: GlobalStatResponse;
}

defineProps<Props>();

const selectedPeriod = defineModel<StatPeriod>({ default: '7d' });

const PERIOD_OPTIONS: { value: StatPeriod; label: string }[] = [
    { value: '1d', label: '1д' },
    { value: '3d', label: '3д' },
    { value: '7d', label: '7д' },
    { value: '1m', label: '1м' },
];

function selectPeriod(period: StatPeriod) {
    selectedPeriod.value = period;
}
</script>

<template>
    <article class="timed-stat-group">
        <!-- Metrics Row (Frame 58) -->
        <div class="timed-stat-group__metrics">
            <TimedStat
                title="Активные пользователи"
                :stat="activeUsers"
            />

            <div class="timed-stat-group__divider" aria-hidden="true" />

            <TimedStat
                title="Новых чатов"
                :stat="newChats"
            />

            <div class="timed-stat-group__divider" aria-hidden="true" />

            <TimedStat
                title="Сообщений"
                :stat="messages"
            />
        </div>

        <!-- Period Control (Frame 60) -->
        <div class="timed-stat-group__controls">
            <span id="timed-stat-period-label" class="timed-stat-group__label">
                Период:
            </span>

            <div
                class="timed-stat-group__periods"
                role="group"
                aria-labelledby="timed-stat-period-label"
            >
                <button
                    v-for="option in PERIOD_OPTIONS"
                    :key="option.value"
                    type="button"
                    class="timed-stat-group__period-btn"
                    :class="{
                        'timed-stat-group__period-btn--active':
                            selectedPeriod === option.value,
                    }"
                    :aria-pressed="selectedPeriod === option.value"
                    @click="selectPeriod(option.value)"
                >
                    {{ option.label }}
                </button>
            </div>
        </div>
    </article>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.timed-stat-group {
    display: flex;
    width: 100%;
    min-height: 200px;
    padding: 12px 16px;
    flex-direction: column;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    background-color: $color-surface-1; // #FFFDF8
    border: 1px solid $color-border-main; // #E4D9CC
    border-radius: 8px;

    &__metrics {
        display: flex;
        width: 100%;
        flex-wrap: wrap;
        align-items: stretch;
        justify-content: space-between;
        gap: 24px 32px;
    }

    &__divider {
        width: 0;
        align-self: stretch;
        border-left: 2px dashed $color-text-muted; // rgba(41, 37, 42, 0.7)
    }

    &__controls {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    &__label {
        @include text-label-regular; // Golos Text 16px, 400
        color: $color-text-main;
        line-height: 19px;
    }

    &__periods {
        display: flex;
        align-items: center;
        gap: 4px;
        background-color: $color-surface-0; // #FAF7F0
        border: 1px solid $color-border-main; // #E4D9CC
        border-radius: 4px;
    }

    &__period-btn {
        @include text-body-regular; // Golos Text 16px, 400
        display: inline-flex;
        height: 23px;
        padding: 2px 4px;
        align-items: center;
        justify-content: center;
        color: $color-text-main; // #29252A
        line-height: 19px;
        background: transparent;
        border: none;
        border-radius: 4px;
        transition: background-color 0.15s ease;

        &:hover:not(&--active) {
            background-color: rgba($color-surface-highlight, 0.5);
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 1px;
        }

        &--active {
            background-color: $color-surface-highlight; // #F2E6D5
        }
    }
}
</style>
