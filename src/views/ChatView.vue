<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { chatsStore } from '@/stores/chats'
import ChatComposer from '@/components/ChatComposer.vue'
import RecipeCard from '@/components/RecipeCard.vue'

const route = useRoute()
const router = useRouter()
const chat = computed(() => chatsStore.get(route.params.id))
const pending = computed(() => !!chatsStore.state.pending[String(route.params.id)])
const error = computed(() => chatsStore.state.errors[String(route.params.id)] || '')
const scroller = ref(null)
const loading = ref(false)

watch(() => route.params.id, async (id) => {
  if (!id) return
  loading.value = true
  try {
    if (!chatsStore.get(id)) await chatsStore.loadList()
    if (!chatsStore.get(id)) {
      await router.replace({ name: 'new-chat' })
      return
    }
    await chatsStore.loadChat(id)
  } catch (e) {
    chatsStore.state.errors[String(id)] = e.message
  } finally {
    loading.value = false
  }
}, { immediate: true })

async function scrollToEnd() {
  await nextTick()
  if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight
}
watch(() => [route.params.id, chat.value?.messages.length, pending.value], scrollToEnd, { immediate: true, flush: 'post' })
function send(text) { void chatsStore.send(route.params.id, text) }
function select(optionId) { void chatsStore.selectRecipe(route.params.id, optionId) }
</script>

<template>
  <section v-if="chat" class="chat">
    <div ref="scroller" class="chat__scroll">
      <div class="chat__thread" role="log" aria-live="polite" aria-label="Сообщения чата">
        <p v-if="loading" class="chat__typing">Загружаем историю чата…</p>
        <template v-for="m in chat.messages" :key="m.id">
          <div v-if="m.role === 'user'" class="chat__row chat__row--user">
            <p class="chat__bubble">{{ m.text }}</p>
          </div>
          <div v-else class="chat__row chat__row--assistant">
            <RecipeCard v-if="m.recipe" :recipe="m.recipe" />
            <p v-if="m.text" class="chat__text">{{ m.text }}</p>
            <div v-if="m.options?.length" class="chat__options" aria-label="Предложенные рецепты">
              <button
                v-for="option in m.options" :key="option.option_id"
                type="button" class="chat__option" :disabled="pending"
                @click="select(option.option_id)"
              >
                <strong>{{ option.name }}</strong>
                <span>Время: {{ option.cooking_time == null ? 'не указано' : `${option.cooking_time} мин` }}</span>
                <span>КБЖУ: {{ option.nutritional_value ? 'есть данные' : 'нет данных' }}</span>
                <span class="chat__choose">Посмотреть рецепт →</span>
              </button>
            </div>
          </div>
        </template>
        <p v-if="pending" class="chat__typing">Подбираю рецепт<span class="chat__dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
        <p v-if="error" class="chat__error" role="alert">{{ error }}</p>
      </div>
    </div>
    <div class="chat__composer">
      <ChatComposer :disabled="pending || loading" placeholder="Напишите сообщение" @submit="send" />
    </div>
  </section>
  <section v-else class="chat"><p class="chat__typing">Загружаем чат…</p></section>
</template>

<style scoped>
.chat { display:flex; flex-direction:column; height:100%; }
.chat__scroll { flex:1; min-height:0; overflow-y:auto; padding:clamp(1rem, 2vw, 1.5rem); }
.chat__thread { display:flex; flex-direction:column; gap:1.5rem; max-width:80rem; margin-inline:auto; }
.chat__row { display:flex; flex-direction:column; gap:1rem; }
.chat__row--user { align-items:flex-end; }
.chat__row--assistant { align-items:flex-start; }
.chat__bubble { max-width:min(85%,28rem); padding:.5rem .75rem; background:var(--primary); color:var(--text-inverse); border-radius:var(--radius-lg); font:var(--text-body-regular); overflow-wrap:anywhere; white-space:pre-wrap; }
.chat__text { max-width:50rem; font:var(--text-body-regular); white-space:pre-wrap; overflow-wrap:anywhere; color:var(--text-main); }
.chat__typing { font:var(--text-body-regular); color:var(--text-muted); }
.chat__error { color:#b42318; font:var(--text-body-regular); }
.chat__dots i { font-style:normal; animation:blink 1.2s infinite both; }
.chat__dots i:nth-child(2) { animation-delay:.2s; }
.chat__dots i:nth-child(3) { animation-delay:.4s; }
@keyframes blink { 0%,80%,100% { opacity:.2; } 40% { opacity:1; } }
.chat__options { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr)); gap:.75rem; width:min(100%,55rem); }
.chat__option { display:flex; flex-direction:column; align-items:flex-start; gap:.4rem; min-width:0; padding:1rem; border:1px solid var(--border-main); border-radius:var(--radius-md); background:var(--surface-1); text-align:left; font:var(--text-body-regular); color:var(--text-main); }
.chat__option:hover:not(:disabled) { border-color:var(--primary); background:var(--surface-highlight); }
.chat__option:disabled { opacity:.6; cursor:wait; }
.chat__option strong { font:var(--text-body-strong); }
.chat__choose { color:var(--primary); font:var(--text-label-strong); }
.chat__composer { flex:none; max-width:80rem; width:100%; margin-inline:auto; padding:0 clamp(1rem,2vw,1.5rem) clamp(1rem,2vw,1.5rem); }
</style>
