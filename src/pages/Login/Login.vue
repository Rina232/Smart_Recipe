<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { z } from 'zod'
import Field from '@/components/Field/Field.vue'
import Button from '@/components/Button/Button.vue'
import { useUserStore } from '@/stores/user'
import { login as loginAPI } from '@/api/User/requests'
import { LoginRequestSchema } from '@/api/User/types'

const router = useRouter()
const userStore = useUserStore()

const form = reactive({
    login: '',
    password: '',
})

const errors = reactive({
    login: [] as string[],
    password: [] as string[],
})

const showPassword = ref(false)
const isSubmitting = ref(false)

/** id поля, которое сейчас в фокусе (или null, если фокус вне формы) */
const focusedField = ref<string | null>(null)

function clearErrors() {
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
function shouldShowErrorIcon(field: 'login' | 'password'): boolean {
    return errors[field].length > 0 && focusedField.value === null
}

async function onSubmit() {
    const parsed = LoginRequestSchema.safeParse(form)

    if (!parsed.success) {
        const flat = z.flattenError(parsed.error)
        errors.login = flat.fieldErrors.login ?? []
        errors.password = flat.fieldErrors.password ?? []
        return
    }

    errors.login = []
    errors.password = []

    isSubmitting.value = true
    try {
        const result = await loginAPI(parsed.data)

        if (!result.ok) {
            // TODO: показать toast
            console.error('Login failed:', result.message)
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
    <div class="login">
        <h1 class="login__title">Smart Recipe</h1>

        <form class="login__card" novalidate @submit.prevent="onSubmit">
            <h2 class="login__heading">Добро пожаловать!</h2>

            <div class="login__fields">
                <Field id="login" v-model="form.login" label="Логин" autocomplete="username" :errors="errors.login"
                    :show-error-icon="shouldShowErrorIcon('login')" @focus="onFieldFocus('login')"
                    @blur="onFieldBlur" />
                <Field id="password" v-model="form.password" label="Пароль" :type="showPassword ? 'text' : 'password'"
                    autocomplete="current-password"
                    :trailing-icon="showPassword ? '/icons/ui/eye-off.svg' : '/icons/ui/eye-on.svg'"
                    :errors="errors.password" :show-error-icon="shouldShowErrorIcon('password')"
                    @trailing-click="showPassword = !showPassword" @focus="onFieldFocus('password')"
                    @blur="onFieldBlur" />
            </div>

            <div class="login__actions">
                <Button variant="primary" type="submit" :disabled="isSubmitting">
                    {{ isSubmitting ? 'Вход…' : 'Войти' }}
                </Button>

                <Button variant="secondary" @click="loginAsGuest">
                    Войти как гость
                </Button>
            </div>

            <span class="login__hint">
                Ещё нет аккаунта?
                <RouterLink :to="{ name: 'register' }" class="login__link">
                    Зарегистрироваться
                </RouterLink>
            </span>
        </form>
    </div>
</template>

<style scoped lang="scss">
@use '@/scss/variables' as *;
@use '@/scss/mixins' as *;

.login {
    display: flex;
    min-height: 100vh;
    padding: 24px 16px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: $color-surface-0; // #FAF7F0 (фон страницы из base.scss)

    &__title {
        @include text-heading-h1;
        position: fixed;
        top: 5%;
        left: 7%;
        color: $color-text-muted;
    }

    &__card {
        display: flex;
        width: 100%;
        max-width: 500px;
        padding: 24px 32px;
        flex-direction: column;
        gap: 40px; // Единый отступ между всеми блоками Frame 7 из Figma
        background-color: $color-surface-1; // #FFFDF8
        border: 2px solid $color-border-main; // #E4D9CC
        border-radius: 12px;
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

    &__actions {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px; // Frame 8 из Figma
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
