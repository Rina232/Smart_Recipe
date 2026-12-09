<script setup lang="ts">import { computed } from 'vue'
import { RegisterRequestSchema } from '@/api/User/types'

interface Props {
    password: string;
}

enum Strength {
    Empty = 'empty',
    VeryWeak = 'very-weak',
    Weak = 'weak',
    Medium = 'medium',
    Strong = 'strong',
}

type Hint = {
    isInvalid: (password: string) => boolean;
    hint: string;
}

const HINTS: Hint[] = [
    {
        isInvalid: (password) => password.length < 12,
        hint: 'Для надёжности используйте 12+ символов',
    },
    {
        isInvalid: (password) => !/[A-Z]/.test(password),
        hint: 'Добавьте заглавную букву',
    },
    {
        isInvalid: (password) => !/[a-z]/.test(password),
        hint: 'Добавьте строчную букву',
    },
    {
        isInvalid: (password) => !/[0-9]/.test(password),
        hint: 'Добавьте хотя бы одну цифру',
    },
    {
        isInvalid: (password) => !/[`~!@#$%^&*()_\-+={}[\];:'"<>,.?/]/.test(password),
        hint: 'Добавьте спецсимвол (например, ! или #)',
    },
]

const props = withDefaults(defineProps<Props>(), {
    password: '',
})

const evaluation = computed(() => {
    if (!props.password) {
        return { strength: Strength.Empty, caption: '' }
    }

    const baseCheck = RegisterRequestSchema.shape.password.safeParse(props.password)
    if (!baseCheck.success) {
        return {
            strength: Strength.VeryWeak,
            caption: baseCheck.error.issues[0]?.message ?? 'Очень слабый пароль',
        }
    }

    const failedHints = HINTS.filter((rule) => rule.isInvalid(props.password))
    const passedCount = HINTS.length - failedHints.length

    if (passedCount === HINTS.length) {
        return { strength: Strength.Strong, caption: 'Надёжный пароль' }
    }

    const strength = passedCount >= 3 ? Strength.Medium : Strength.Weak

    return {
        strength,
        caption: failedHints[0]?.hint || 'Очень слабый пароль', // Берём первую (самую важную) подсказку
    }
})
</script>

<template>
    <div class="strength-indicator" :class="`strength-indicator--${evaluation.strength}`">
        <div class="strength-indicator__display">
            <svg width="0" height="0" aria-hidden="true" style="position: absolute;">
                <defs>
                    <clipPath id="strength-bars-clip" clipPathUnits="objectBoundingBox">
                        <rect x="0" y="0" width="0.32" height="1" rx="0.005" ry="0.5" />
                        <rect x="0.34" y="0" width="0.32" height="1" rx="0.005" ry="0.5" />
                        <rect x="0.68" y="0" width="0.32" height="1" rx="0.005" ry="0.5" />
                    </clipPath>
                </defs>
            </svg>

            <div class="strength-indicator__overlay" />
        </div>

        <span v-if="evaluation.caption" class="strength-indicator__caption">
            {{ evaluation.caption }}
        </span>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.strength-indicator {
    display: flex;
    flex-direction: column;
    gap: 8px;

    &__display {
        position: relative;
        width: 100%;
        height: 4px;
        background-color: $color-surface-highlight; // #F2E6D5 (пустые полоски из Figma)
        clip-path: url(#strength-bars-clip);
    }

    &__overlay {
        position: absolute;
        inset: 0;
        width: 0%;
        transition: width 0.3s ease, background-color 0.3s ease;
    }

    &__caption {
        @include text-caption-regular;
        line-height: 14px;
    }

    // =========================================================================
    // Strength States (цвета из Figma)
    // =========================================================================

    &--very-weak {
        .strength-indicator__overlay {
            width: 100%; // Все 3 полоски
            background-color: $color-status-critical; // #7651A8
        }

        .strength-indicator__caption {
            color: $color-status-critical; // #7651A8
        }
    }

    &--weak {
        .strength-indicator__overlay {
            width: 32%; // 1-я полоска
            background-color: $color-status-danger; // #B93632
        }

        .strength-indicator__caption {
            color: $color-status-danger; // #B93632
        }
    }

    &--medium {
        .strength-indicator__overlay {
            width: 66%; // 1-я + 2-я полоски
            background-color: $color-status-warning; // #A86600
        }

        .strength-indicator__caption {
            color: $color-status-warning; // #A86600
        }
    }

    &--strong {
        .strength-indicator__overlay {
            width: 100%; // Все 3 полоски
            background-color: $color-status-success; // #3F7D4A
        }

        .strength-indicator__caption {
            color: $color-status-success; // #3F7D4A
        }
    }
}
</style>
