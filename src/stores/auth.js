import { reactive } from 'vue'
import { api } from '@/api/client'
import { chatsStore } from './chats'

// Никакие пароли или токены здесь не хранятся. Cookie HttpOnly проверяется
// сервером через /api/me после каждого обновления страницы.
const GUEST_KEY = 'sr_guest_mode_v2'
const state = reactive({ session: null, ready: false })
let restorePromise = null

function setSession(session) {
  state.session = session
  state.ready = true
  chatsStore.setOwner(session?.role === 'guest' ? 'guest' : session ? 'server' : null)
}

async function restore() {
  if (state.ready) return
  if (!restorePromise) {
    restorePromise = (async () => {
      try {
        // В отличие от прежнего frontend нельзя доверять старой sr_session.
        const result = await api('me', undefined, 'GET')
        setSession({ name: result.nickname, role: result.role })
        await chatsStore.loadList()
      } catch (error) {
        // Гость хранит историю в своём браузере, у него нет серверной cookie.
        if (error.status === 401 && localStorage.getItem(GUEST_KEY) === '1') {
          setSession({ name: 'Гость', role: 'guest' })
        } else {
          setSession(null)
        }
      }
    })()
  }
  await restorePromise
}

export const auth = {
  state,
  get isAuthenticated() { return !!state.session },
  get isGuest() { return state.session?.role === 'guest' },
  get isAdmin() { return state.session?.role === 'admin' },
  restore,

  async login(login, password) {
    const result = await api('login', { login, password })
    localStorage.removeItem(GUEST_KEY)
    setSession({ name: result.nickname, role: result.role })
    await chatsStore.loadList()
  },

  async register({ name, login, password }) {
    const result = await api('register', { nickname: name, login, password })
    localStorage.removeItem(GUEST_KEY)
    setSession({ name: result.nickname, role: result.role })
    await chatsStore.loadList()
  },

  loginAsGuest() {
    localStorage.setItem(GUEST_KEY, '1')
    setSession({ name: 'Гость', role: 'guest' })
  },

  async logout() {
    if (state.session?.role !== 'guest') {
      await api('logout')
    } else {
      chatsStore.removeOwnerData('guest')
    }
    localStorage.removeItem(GUEST_KEY)
    setSession(null)
  },
}
