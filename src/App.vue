<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '@/stores/auth'
import AuthShell from '@/components/AuthShell.vue'
import TextField from '@/components/TextField.vue'
import BaseButton from '@/components/BaseButton.vue'

const router = useRouter()

const login = ref('')
const password = ref('')
const loginError = ref('')
const passwordError = ref('')

function submit() {
    loginError.value = login.value.trim() ? '' : 'Введите логин'
    passwordError.value = password.value ? '' : 'Введите пароль'
    if (loginError.value || passwordError.value) return

    const res = auth.login(login.value.trim(), password.value)
    if (!res.ok) {
        passwordError.value = res.error
        return
    }
    router.replace({ name: 'new-chat' })
}

function enterAsGuest() {
    auth.loginAsGuest()
    router.replace({ name: 'new-chat' })
}
</script>
