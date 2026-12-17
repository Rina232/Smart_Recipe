<script setup lang="ts">
import DecoIcon from '@/components/DecoIcon.vue'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { z } from 'zod'
import Field from '@/components/Field.vue'
import Button from '@/components/Button.vue'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'
import { register as registerAPI } from '@/api'
import { RegisterRequestSchema } from '@/api/User/types'
import StrengthIndicator from '@/components/StrengthIndicator.vue'

const router = useRouter()
const userStore = useUserStore()
const { addToast } = useToast()

const form = reactive({
    name: '',
    login: '',
    password: '',
})

const errors = reactive({
    name: [] as string[],
    login: [] as string[],
    password: [] as string[],
})

const showPassword = ref(false)
const isSubmitting = ref(false)

/** id поля, которое сейчас в фокусе (или null, если фокус вне формы) */
const focusedField = ref<string | null>(null)

function clearErrors() {
    errors.name = []
    errors.login = []
    errors.password = []
}

function onFieldFocus(fieldId: string) {
    focusedField.value = fieldId
    clearErrors()
}

function onFieldBlur() {
    focusedField.value = null
}

/** Показывать ли иконку ошибки для конкретного поля */
function shouldShowErrorIcon(field: 'name' | 'login' | 'password'): boolean {
    return errors[field].length > 0 && focusedField.value === null
}

async function onSubmit() {
    const parsed = RegisterRequestSchema.safeParse(form)

    if (!parsed.success) {
        const flat = z.flattenError(parsed.error)
        errors.name = flat.fieldErrors.name ?? []
        errors.login = flat.fieldErrors.login ?? []
        errors.password = flat.fieldErrors.password ?? []
        return
    }

    errors.name = []
    errors.login = []
    errors.password = []

    isSubmitting.value = true
    try {
        const result = await registerAPI(parsed.data)

        if (!result.ok) {
            const description =
                result.message.join('. ') || 'Не удалось создать аккаунт. Попробуйте ещё раз.'
            addToast('Ошибка регистрации', description, 'error')
            return
        }

        userStore.login(result.data)
        router.push({ name: 'chat-new' })
    } finally {
        isSubmitting.value = false
    }
}

function loginAsGuest() {
    userStore.loginAsGuest()
    router.push({ name: 'chat-new' })
}
</script>

<template>
    <div class="register">
        <div class="register__bg-deco" aria-hidden="true">
            <DecoIcon name="apple" class="register__deco register__deco--apple" />
            <DecoIcon name="chef-hat" class="register__deco register__deco--chef-hat" />
            <DecoIcon name="bowl-noodles" class="register__deco register__deco--noodles" />
            <DecoIcon name="bacon" class="register__deco register__deco--bacon" />
            <DecoIcon name="burger" class="register__deco register__deco--burger" />
        </div>
        <div class="register__title-wrap">
            <DecoIcon name="fish" class="register__deco register__deco--fish" />
            <h1 class="register__title">Smart Recipe</h1>
        </div>

        <div class="register__card-wrap">
            <DecoIcon name="toast" class="register__deco register__deco--toast" />
            <form class="register__card" novalidate @submit.prevent="onSubmit">
                <h2 class="register__heading">Создание аккаунта</h2>

                <div class="register__fields">
                    <Field id="name" v-model="form.name" label="Отображаемое имя" autocomplete="name"
                        :errors="errors.name" :show-error-icon="shouldShowErrorIcon('name')"
                        @focus="onFieldFocus('name')" @blur="onFieldBlur" />
                    <Field id="login" v-model="form.login" label="Логин" autocomplete="username" :errors="errors.login"
                        :show-error-icon="shouldShowErrorIcon('login')" @focus="onFieldFocus('login')"
                        @blur="onFieldBlur" />
                    <div class="register__password-group">
                        <Field id="password" v-model="form.password" label="Пароль"
                            :type="showPassword ? 'text' : 'password'" autocomplete="new-password"
                            :trailing-icon="showPassword ? '/icons/ui/eye-off.svg' : '/icons/ui/eye-on.svg'"
                            :errors="errors.password" :show-error-icon="shouldShowErrorIcon('password')"
                            @trailing-click="showPassword = !showPassword" @focus="onFieldFocus('password')"
                            @blur="onFieldBlur" />
                        <StrengthIndicator :password="form.password" />
                    </div>
                </div>

                <div class="register__actions">
                    <Button variant="primary" type="submit" :disabled="isSubmitting">
                        {{ isSubmitting ? 'Регистрация…' : 'Зарегистрироваться' }}
                    </Button>

                    <Button variant="secondary" @click="loginAsGuest">
                        Продолжить как Гость
                    </Button>
                </div>

                <span class="register__hint">
                    Уже есть аккаунт?
                    <RouterLink :to="{ name: 'login' }" class="register__link">
                        Войти
                    </RouterLink>
                </span>
            </form>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.register {
    position: relative;
    display: flex;
    min-height: 100vh;
    padding: 24px 16px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(180deg, $color-surface-0 0%, $color-surface-highlight 100%);
    overflow: hidden;

    &__bg-deco {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
    }

    // --- Title + Fish ---
    &__title-wrap {
        position: absolute;
        top: 6.67%;
        left: 5.56%;
        z-index: 1;
    }

    &__title {
        @include text-heading-h1;
        position: relative;
        z-index: 1;
        margin: 0;
        color: $color-text-muted;
        line-height: 58px;
    }

    // --- Card + Toast ---
    &__card-wrap {
        position: relative;
        z-index: 1;
        width: 100%;
        max-width: 500px;
    }

    &__card {
        position: relative;
        z-index: 1;
        display: flex;
        width: 100%;
        padding: 24px 32px;
        flex-direction: column;
        gap: 40px;
        background-color: $color-surface-1;
        border: 2px solid $color-border-main;
        border-radius: 12px;
    }

    // --- Exact Figma Positions ---
    &__deco {
        &--fish {
            // Figma: left 16.4 vs title 80 (-63.6px), top 112.4 vs title 60 (+52.4px)
            top: 52px;
            left: -64px;
            z-index: 0;
            transform: rotate(7.4deg);
        }

        &--toast {
            // Figma: top 150 vs card 223 (-73px), right edge 948 vs card 970 (22px)
            top: -73px;
            right: 22px;
            z-index: 0;
        }

        &--apple {
            top: 74%;
            left: 0.7%;
            transform: rotate(14.53deg);
        }

        &--chef-hat {
            top: 43.7%;
            left: 17.5%;
            transform: rotate(-19.07deg);
        }

        &--noodles {
            top: 88.3%;
            left: 26.5%;
            transform: rotate(6.88deg);
        }

        &--bacon {
            top: 25.1%;
            left: 83.7%;
            transform: rotate(69.24deg);
        }

        &--burger {
            top: 74.7%;
            left: 76%;
            transform: rotate(-16.23deg);
        }
    }

    &__heading {
        @include text-heading-h2; // 32px Alegreya Sans
        color: $color-text-main;
        line-height: 38px;
    }

    &__fields {
        display: flex;
        flex-direction: column;
        gap: 16px; // Frame 6 из Figma
    }

    &__password-group {
        display: flex;
        flex-direction: column;
        gap: 12px; // Frame 131 из Figma (отступ между полем пароля и индикатором)
    }

    &__actions {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px; // Frame 8 из Figma

        :deep(.button) {
            width: 100%;
        }
    }

    &__hint {
        @include text-caption-regular; // 12px Golos Text
        color: $color-text-muted;
        line-height: 14px;
    }

    &__link {
        color: $color-primary;
        text-decoration: underline 1px transparent;
        transition: text-decoration 0.2s ease;

        &:hover {
            text-decoration-color: inherit;
        }
    }
}
</style>
