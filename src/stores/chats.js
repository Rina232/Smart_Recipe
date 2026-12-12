import { reactive } from 'vue'
import { api } from '@/api/client'

const GUEST_CHAT_KEY = 'sr_guest_chat_v2'
const GUEST_ID = 'guest'
const state = reactive({ owner: null, chats: [], pending: {}, errors: {} })
let tempCounter = 0
const tempId = () => `temp-${Date.now()}-${++tempCounter}`

function get(id) {
  return state.chats.find((c) => c.id === String(id))
}

function setOwner(owner) {
  if (state.owner === owner) return
  state.owner = owner
  state.chats = []
  state.pending = {}
  state.errors = {}
  if (owner === 'guest') {
    try {
      const value = JSON.parse(localStorage.getItem(GUEST_CHAT_KEY) || 'null')
      if (value && value.id === GUEST_ID && Array.isArray(value.messages)) {
        state.chats = [value]
      }
    } catch { /* отсутствующая гостевая история допустима */ }
  }
}

function persistGuest() {
  if (state.owner !== 'guest') return
  try {
    localStorage.setItem(GUEST_CHAT_KEY, JSON.stringify(state.chats[0] ?? null))
  } catch { /* переполнение хранилища не прерывает чат */ }
}

function removeOwnerData(owner) {
  if (owner !== 'guest') return
  localStorage.removeItem(GUEST_CHAT_KEY)
  if (state.owner === 'guest') state.chats = []
}

function makeTitle(text) {
  const value = text.trim().replace(/\s+/g, ' ')
  return value.length > 60 ? `${value.slice(0, 60)}…` : value
}

function formatRecipe(message) {
  const n = message.nutritional_value || null
  return {
    title: message.name,
    time: message.cooking_time == null ? 'Не указано' : `${message.cooking_time} мин`,
    image: message.image_url,
    calories: n?.calorie ?? null,
    protein: n?.protein ?? null,
    fat: n?.fat ?? null,
    carbs: n?.carbohydrate ?? null,
    ingredients: (message.ingredient_list || []).map((item) => ({
      name: item.name,
      amount: [item.quantity, item.unit].filter((v) => v !== null && v !== undefined && v !== '').join(' ') || 'по вкусу',
    })),
  }
}

function convertMessage(message) {
  if (message.sender === 'user') {
    return { id: message.message_id || tempId(), role: 'user', text: message.message, raw: message }
  }
  const type = message.response_type || 'fail'
  return {
    id: message.message_id || tempId(),
    role: 'assistant',
    text: (message.message || []).join('\n'),
    options: type === 'suggestion' ? (message.options || []) : [],
    recipe: type === 'recipe' ? formatRecipe(message) : null,
    raw: message,
  }
}

async function loadList() {
  if (state.owner !== 'server') return
  const result = await api('get-chat-list')
  if (state.owner !== 'server') return
  state.chats = result.chats.map((item) => {
    const old = get(item.chat_id)
    return old
      ? { ...old, title: item.name }
      : { id: String(item.chat_id), title: item.name, messages: [], loaded: false }
  })
}

async function loadChat(id) {
  const chat = get(id)
  if (!chat) throw new Error('Чат не найден')
  if (state.owner === 'guest' || chat.loaded || state.pending[chat.id]) return
  const result = await api('get-chat-details', { chat_id: Number(id) })
  const current = get(id)
  if (current && !state.pending[current.id]) {
    current.messages = result.messages.map(convertMessage)
    current.title = result.name
    current.loaded = true
  }
}

function guestHistory(chat) {
  return chat.messages.filter((m) => !m.failed).slice(-20).map((m) => m.raw).filter(Boolean)
}

async function send(id, input) {
  const text = input.trim()
  const chat = get(id)
  if (!text || !chat || state.pending[chat.id]) return
  delete state.errors[chat.id]
  const history = state.owner === 'guest' ? guestHistory(chat) : []
  const message = { id: tempId(), role: 'user', text, raw: { sender: 'user', message_id: 0, message: text } }
  chat.messages.push(message)
  state.pending[chat.id] = true
  persistGuest()
  try {
    const data = state.owner === 'guest'
      ? await api('send-guest-message', { content: text, history })
      : await api('send-message', { chat_id: Number(chat.id), content: text })
    if (state.owner && get(chat.id) === chat) {
      chat.messages.push(convertMessage(data.message))
      if (state.owner === 'server') {
        const index = state.chats.indexOf(chat)
        if (index > 0) {
          state.chats.splice(index, 1)
          state.chats.unshift(chat)
        }
      }
      persistGuest()
    }
  } catch (error) {
    message.failed = true
    state.errors[chat.id] = `Не удалось получить ответ: ${error.message}. Попробуйте отправить запрос ещё раз.`
    persistGuest()
  } finally {
    delete state.pending[chat.id]
  }
}

async function startChat(text) {
  const value = text.trim()
  if (!value) return null
  let id
  if (state.owner === 'guest') {
    if (state.chats.length) return state.chats[0].id
    id = GUEST_ID
    state.chats = [{ id, title: makeTitle(value), messages: [], loaded: true }]
    persistGuest()
  } else {
    const result = await api('create-chat', { message: value })
    id = String(result.chat_id)
    state.chats.unshift({ id, title: result.name, messages: [], loaded: true })
  }
  void send(id, value)
  return id
}

async function selectRecipe(id, optionId) {
  const chat = get(id)
  if (!chat || state.pending[chat.id]) return
  delete state.errors[chat.id]
  state.pending[chat.id] = true
  try {
    const data = state.owner === 'guest'
      ? await api('send-guest-follow-up', { option_id: optionId })
      : await api('send-follow-up', { chat_id: Number(id), option_id: optionId })
    if (get(id) === chat) {
      chat.messages.push(convertMessage(data.message))
      persistGuest()
    }
  } catch (error) {
    state.errors[chat.id] = `Не удалось открыть рецепт: ${error.message}`
  } finally {
    delete state.pending[chat.id]
  }
}

async function remove(id) {
  if (state.owner === 'guest') {
    state.chats = []
    persistGuest()
    return
  }
  await api('delete-chat', { chat_id: Number(id) })
  state.chats = state.chats.filter((c) => c.id !== String(id))
  delete state.pending[String(id)]
  delete state.errors[String(id)]
}

export const chatsStore = { state, get, setOwner, removeOwnerData, loadList, loadChat, startChat, send, selectRecipe, remove }
