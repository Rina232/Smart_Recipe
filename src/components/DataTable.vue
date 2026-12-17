<script setup lang="ts">
import { computed, watch } from 'vue';
import type { FilterOrder } from '@/types/stats';
import Caption from '@/components/Caption.vue';
import { formatRelativeDateWithCaption } from '@/utils/dateFormat';

export type TableColumnType = 'string' | 'number' | 'date' | 'enum';
export type TableChipVariant = 'default' | 'success' | 'danger';

export interface TableEnumConfig {
    label: string;
    variant?: TableChipVariant;
}

export interface TableColumn<K extends string = string> {
    key: K;
    label: string;
    type: TableColumnType;
    sortable?: boolean;
    width?: string;
    enumMap?: Record<string, TableEnumConfig>;
}

export interface TableSortState<K extends string = string> {
    key: K | null;
    order: FilterOrder;
}

interface Props {
    columns: TableColumn[];
    rows: Record<string, unknown>[];
    rowKey?: string;
    totalItems: number;
    pageSize?: number;
}

const props = withDefaults(defineProps<Props>(), {
    rowKey: 'id',
    pageSize: 5,
});

const emit = defineEmits<{
    'row-click': [row: Record<string, unknown>];
}>();

const currentPage = defineModel<number>('page', { default: 1 });
const sortState = defineModel<TableSortState>('sort', {
    default: () => ({ key: null, order: 'off' }),
});

function formatNumber(value: unknown): string {
    if (typeof value === 'number') {
        return new Intl.NumberFormat('ru-RU').format(value);
    }
    return String(value ?? '—');
}

function resolveEnumChip(col: TableColumn, rawValue: unknown): TableEnumConfig {
    const key = String(rawValue ?? '');
    if (col.enumMap && col.enumMap[key]) {
        return col.enumMap[key];
    }
    return { label: key || '—', variant: 'default' };
}

// --- Sorting ---

function handleSort(column: TableColumn) {
    if (column.sortable === false) return;

    const nextOrderMap: Record<FilterOrder, FilterOrder> = {
        off: 'asc',
        asc: 'desc',
        desc: 'off',
    };

    const currentOrder: FilterOrder =
        sortState.value.key === column.key ? sortState.value.order : 'off';
    const nextOrder = nextOrderMap[currentOrder];

    sortState.value = {
        key: nextOrder === 'off' ? null : column.key,
        order: nextOrder,
    };
}

function getColumnSortOrder(columnKey: string): FilterOrder {
    return sortState.value.key === columnKey ? sortState.value.order : 'off';
}

// --- Pagination ---

const totalPages = computed(() =>
    Math.max(1, Math.ceil(props.totalItems / Math.max(1, props.pageSize)))
);

watch(totalPages, (maxPage) => {
    if (currentPage.value > maxPage) {
        currentPage.value = maxPage;
    }
});

const rangeStart = computed(() => {
    if (props.totalItems === 0 || props.rows.length === 0) return 0;
    return (currentPage.value - 1) * props.pageSize + 1;
});

const rangeEnd = computed(() => {
    if (props.totalItems === 0 || props.rows.length === 0) return 0;
    return Math.min(rangeStart.value + props.rows.length - 1, props.totalItems);
});

const isFirstPage = computed(() => currentPage.value <= 1);
const isLastPage = computed(
    () => currentPage.value >= totalPages.value || rangeEnd.value >= props.totalItems
);


function goToFirstPage() {
    if (!isFirstPage.value) currentPage.value = 1;
}

function goToPrevPage() {
    if (!isFirstPage.value) currentPage.value -= 1;
}

function goToNextPage() {
    if (!isLastPage.value) currentPage.value += 1;
}

function goToLastPage() {
    if (!isLastPage.value) currentPage.value = totalPages.value;
}
</script>

<template>
    <div class="data-table">
        <div class="data-table__wrapper">
            <table class="data-table__table">
                <thead>
                    <tr class="data-table__head-row">
                        <th
                            v-for="col in columns"
                            :key="col.key"
                            scope="col"
                            class="data-table__th"
                            :class="`data-table__th--${col.type}`"
                            :style="col.width ? { width: col.width } : undefined"
                            :aria-sort="
                                getColumnSortOrder(col.key) === 'asc'
                                    ? 'ascending'
                                    : getColumnSortOrder(col.key) === 'desc'
                                      ? 'descending'
                                      : 'none'
                            "
                        >
                            <button
                                v-if="col.sortable !== false"
                                type="button"
                                class="data-table__sort-btn"
                                :class="`data-table__sort-btn--${col.type}`"
                                @click="handleSort(col)"
                            >
                                <span>{{ col.label }}</span>
                                <div
                                    class="data-table__sort-icon"
                                    :class="`data-table__sort-icon--${getColumnSortOrder(col.key)}`"
                                    aria-hidden="true"
                                />
                            </button>

                            <span v-else>{{ col.label }}</span>
                        </th>
                    </tr>
                </thead>

                <tbody>
                    <tr
                        v-for="(row, rowIndex) in rows"
                        :key="String(row[rowKey] ?? rowIndex)"
                        class="data-table__row"
                        @click="emit('row-click', row)"
                    >
                        <td
                            v-for="col in columns"
                            :key="col.key"
                            class="data-table__td"
                            :class="`data-table__td--${col.type}`"
                        >
                            <!-- String Cell -->
                            <template v-if="col.type === 'string'">
                                {{ row[col.key] ?? '—' }}
                            </template>

                            <!-- Number Cell -->
                            <template v-else-if="col.type === 'number'">
                                {{ formatNumber(row[col.key]) }}
                            </template>

                            <!-- Enum Chip Cell -->
                            <template v-else-if="col.type === 'enum'">
                                <span
                                    class="data-table__chip"
                                    :class="`data-table__chip--${resolveEnumChip(col, row[col.key]).variant ?? 'default'}`"
                                >
                                    {{ resolveEnumChip(col, row[col.key]).label }}
                                </span>
                            </template>

                            <!-- Date Cell with Hover Caption -->
                            <div
                                v-else-if="col.type === 'date'"
                                class="data-table__date-cell"
                            >
                                <div
                                    v-if="formatRelativeDateWithCaption(row[col.key]).caption"
                                    class="data-table__date-caption"
                                >
                                    <Caption>
                                        {{ formatRelativeDateWithCaption(row[col.key]).caption }}
                                    </Caption>
                                </div>
                                <span class="data-table__date-text">
                                    {{ formatRelativeDateWithCaption(row[col.key]).display }}
                                </span>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Pagination Footer -->
        <footer class="data-table__footer">
            <span class="data-table__summary">
                Записи {{ rangeStart }}-{{ rangeEnd }} из {{ totalItems }}
            </span>

            <span class="data-table__page-info">
                Страница {{ currentPage }} из {{ totalPages }}
            </span>

            <nav class="data-table__pagination" aria-label="Навигация по страницам">
                <div class="data-table__nav-group">
                    <button
                        type="button"
                        class="data-table__page-btn"
                        :disabled="isFirstPage"
                        aria-label="Первая страница"
                        @click="goToFirstPage"
                    >
                        <div
                            class="data-table__nav-icon data-table__nav-icon--first"
                            aria-hidden="true"
                        />
                    </button>

                    <button
                        type="button"
                        class="data-table__page-btn"
                        :disabled="isFirstPage"
                        aria-label="Предыдущая страница"
                        @click="goToPrevPage"
                    >
                        <div
                            class="data-table__nav-icon data-table__nav-icon--prev"
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <div class="data-table__nav-group">
                    <button
                        type="button"
                        class="data-table__page-btn"
                        :disabled="isLastPage"
                        aria-label="Следующая страница"
                        @click="goToNextPage"
                    >
                        <div
                            class="data-table__nav-icon data-table__nav-icon--next"
                            aria-hidden="true"
                        />
                    </button>

                    <button
                        type="button"
                        class="data-table__page-btn"
                        :disabled="isLastPage"
                        aria-label="Последняя страница"
                        @click="goToLastPage"
                    >
                        <div
                            class="data-table__nav-icon data-table__nav-icon--last"
                            aria-hidden="true"
                        />
                    </button>
                </div>
            </nav>
        </footer>
    </div>
</template>

<style lang="scss" scoped>
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.data-table {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: 24px;

    &__wrapper {
        width: 100%;
        overflow-x: auto;
    }

    &__table {
        width: 100%;
        border-collapse: collapse;
    }

    &__head-row,
    &__row {
        height: 74.67px;
        border-bottom: 1px solid $color-text-muted; // rgba(41, 37, 42, 0.7)
    }

    &__row {
        transition: background-color 0.15s ease;
        cursor: pointer;

        &:last-child {
            border-bottom: none;
        }

        &:hover {
            background-color: rgba($color-surface-highlight, 0.45);
        }
    }

    &__th {
        @include text-label-strong; // Golos Text 16px, 600
        padding: 0 8px;
        color: $color-text-main; // #29252A
        line-height: 19px;
        white-space: nowrap;

        &--string {
            text-align: center;
        }

        &--number,
        &--date {
            padding-left: 16px;
            text-align: right;
        }

        &--enum {
            text-align: center;
        }
    }

    &__sort-btn {
        display: inline-flex;
        padding: 4px 0;
        align-items: center;
        gap: 4px;
        color: inherit;
        font: inherit;
        background: transparent;
        border: none;

        &--string,
        &--enum {
            justify-content: center;
        }

        &--number,
        &--date {
            justify-content: flex-end;
        }

        &:focus-visible {
            border-radius: 4px;
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }

    &__sort-icon {
        width: 24px;
        height: 24px;
        flex-shrink: 0;
        background-color: $color-primary; // #C94B3C
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;

        &--off {
            mask-image: url('/icons/ui/up-down-triangle.svg');
            -webkit-mask-image: url('/icons/ui/up-down-triangle.svg');
        }

        &--asc {
            width: 16px;
            height: 16px;
            margin: 4px;
            mask-image: url('/icons/ui/up-triangle.svg');
            -webkit-mask-image: url('/icons/ui/up-triangle.svg');
        }

        &--desc {
            width: 16px;
            height: 16px;
            margin: 4px;
            mask-image: url('/icons/ui/down-triangle.svg');
            -webkit-mask-image: url('/icons/ui/down-triangle.svg');
        }
    }

    &__td {
        padding: 0 8px;
        color: $color-text-main; // #29252A
        line-height: 19px;
        vertical-align: middle;

        &--string {
            @include text-body-strong; // Golos Text 16px, 600
            text-align: center;
        }

        &--number,
        &--date {
            @include text-body-regular; // Golos Text 16px, 400
            text-align: right;
        }

        &--enum {
            text-align: center;
        }
    }

    // --- Enum Status Chips ---
    &__chip {
        @include text-caption-regular; // Golos Text 12px
        display: inline-flex;
        padding: 4px 10px;
        align-items: center;
        justify-content: center;
        font-weight: $font-weight-semibold;
        line-height: 14px;
        white-space: nowrap;
        border-radius: 999px;

        &--default {
            color: $color-text-main;
            background-color: $color-surface-highlight; // #F2E6D5
            border: 1px solid $color-border-main;
        }

        &--success {
            color: $color-text-inverse; // #FFFDF8
            background-color: $color-status-success; // #3F7D4A
        }

        &--danger {
            color: $color-text-inverse; // #FFFDF8
            background-color: $color-status-danger; // #B93632
        }
    }

    // --- Date Cell & Hover Caption ---
    &__date-cell {
        position: relative;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
    }

    &__date-caption {
        position: absolute;
        bottom: calc(100% + 4px);
        left: 50%;
        z-index: 20;
        opacity: 0;
        transform: translateX(-50%);
        transition: opacity 0.15s ease;
        pointer-events: none;
    }

    &__date-cell:hover &__date-caption {
        opacity: 1;
    }

    &__date-text {
        white-space: nowrap;
    }

    // --- Footer ---
    &__footer {
        display: flex;
        width: 100%;
        min-height: 24px;
        align-items: flex-end;
        justify-content: space-between;
        gap: 24px;
    }

    &__summary,
    &__page-info {
        @include text-body-regular; // Golos Text 16px, 400
        color: $color-text-main; // #29252A
        line-height: 19px;
    }

    &__pagination {
        display: flex;
        align-items: center;
        gap: 32px;
    }

    &__nav-group {
        display: flex;
        align-items: center;
        gap: 16px;
    }

    &__page-btn {
        display: inline-flex;
        width: 24px;
        height: 24px;
        padding: 0;
        align-items: center;
        justify-content: center;
        color: $color-text-main; // #29252A
        background: transparent;
        border: none;
        border-radius: 4px;
        transition: opacity 0.15s ease, color 0.15s ease;

        &:hover:not(:disabled) {
            color: $color-primary;
        }

        &:disabled {
            opacity: 0.35;
            cursor: not-allowed;
        }

        &:focus-visible {
            outline: 2px solid $color-primary;
            outline-offset: 2px;
        }
    }

    &__nav-icon {
        width: 24px;
        height: 24px;
        background-color: currentColor;
        mask-position: center;
        mask-repeat: no-repeat;
        mask-size: contain;
        -webkit-mask-position: center;
        -webkit-mask-repeat: no-repeat;
        -webkit-mask-size: contain;

        &--first {
            mask-image: url('/icons/ui/right-arrow-to-bar.svg');
            -webkit-mask-image: url('/icons/ui/right-arrow-to-bar.svg');
            transform: scaleX(-1);
        }

        &--prev {
            mask-image: url('/icons/ui/right-arrow.svg');
            -webkit-mask-image: url('/icons/ui/right-arrow.svg');
            transform: scaleX(-1);
        }

        &--next {
            mask-image: url('/icons/ui/right-arrow.svg');
            -webkit-mask-image: url('/icons/ui/right-arrow.svg');
        }

        &--last {
            mask-image: url('/icons/ui/right-arrow-to-bar.svg');
            -webkit-mask-image: url('/icons/ui/right-arrow-to-bar.svg');
        }
    }
}
</style>
