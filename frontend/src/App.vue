<template>
  <div class="min-h-screen p-4 flex flex-col gap-4 max-w-6xl mx-auto">
    <h1 class="text-3xl font-bold text-amber-400">莫尔斯码实时训练与通讯器</h1>

    <!-- Tabs -->
    <div class="flex gap-2">
      <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id"
        class="px-4 py-2 rounded text-sm font-medium"
        :class="activeTab === tab.id ? 'bg-amber-500 text-black' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
        {{ tab.label }}
      </button>
    </div>

    <!-- Encode/Decode Mode -->
    <div v-if="activeTab === 'translate'" class="flex flex-col gap-4">
      <div class="grid grid-cols-2 gap-4">
        <div class="bg-gray-900 rounded-xl p-4">
          <h3 class="text-amber-300 font-bold mb-2">文本输入</h3>
          <textarea v-model="store.inputText" class="w-full h-32 bg-gray-800 rounded p-3 text-white resize-none"
            placeholder="输入英文文本..." @input="store.encode()" />
          <button @click="store.playMorse(store.morseOutput)" :disabled="store.isPlaying"
            class="mt-2 bg-amber-500 text-black px-4 py-2 rounded hover:bg-amber-400 disabled:opacity-50">
            {{ store.isPlaying ? '播放中...' : '▶ 播放音频' }}
          </button>
        </div>
        <div class="bg-gray-900 rounded-xl p-4">
          <h3 class="text-amber-300 font-bold mb-2">莫尔斯码输出</h3>
          <div class="w-full h-32 bg-gray-800 rounded p-3 overflow-y-auto text-green-400 font-mono text-lg">
            {{ store.morseOutput || '编码结果...' }}
          </div>
          <button @click="store.decode()" class="mt-2 bg-green-600 px-4 py-2 rounded hover:bg-green-500">
            反向解码
          </button>
          <p class="mt-1 text-gray-400 text-sm">解码: {{ store.decodedText }}</p>
        </div>
      </div>
      <WaveformDisplay />
    </div>

    <!-- Training Mode -->
    <div v-if="activeTab === 'train'" class="flex flex-col gap-4">
      <TrainingMode />
    </div>

    <!-- Reference Table -->
    <div v-if="activeTab === 'ref'" class="bg-gray-900 rounded-xl p-4 flex flex-col gap-3">
      <h3 class="text-amber-300 font-bold text-lg">莫尔斯码速查表</h3>

      <div class="flex flex-col sm:flex-row gap-3">
        <div class="relative flex-1">
          <input v-model="searchQuery" type="text" placeholder="搜索字符或码形（如：A 或 .-）..."
            class="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-500" />
          <button v-if="searchQuery" @click="searchQuery = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 px-1">
            ✕
          </button>
        </div>
      </div>

      <div class="flex gap-2 flex-wrap">
        <button v-for="(cat, key) in MORSE_CATEGORIES" :key="key" @click="activeCategory = key as MorseCategory"
          class="px-3 py-1.5 rounded text-sm font-medium transition-colors"
          :class="activeCategory === key ? 'bg-amber-500 text-black' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
          {{ cat.label }}
          <span class="ml-1 text-xs opacity-70">({{ Object.keys(cat.data).length }})</span>
        </button>
      </div>

      <div v-if="filteredTable.length === 0" class="text-center py-8 text-gray-500">
        没有找到匹配的结果
      </div>
      <div v-else class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
        <div v-for="[char, code] in filteredTable" :key="char"
          class="bg-gray-800 hover:bg-gray-750 rounded-lg p-2 text-center cursor-pointer transition-colors border border-transparent hover:border-amber-500/30"
          @click="handleRefClick(char, code)">
          <div class="text-xl font-bold text-amber-400">{{ char }}</div>
          <div class="font-mono text-green-400 text-sm mt-0.5">{{ code }}</div>
        </div>
      </div>

      <div class="text-xs text-gray-500 text-center mt-1">
        共 {{ filteredTable.length }} 项
      </div>
    </div>

    <!-- Settings -->
    <div class="bg-gray-900 rounded-xl p-4 grid grid-cols-3 gap-4">
      <div>
        <label class="text-gray-400 text-sm">速度 (WPM): {{ store.wpm }}</label>
        <input type="range" v-model.number="store.wpm" min="5" max="40" class="w-full" />
      </div>
      <div>
        <label class="text-gray-400 text-sm">频率 (Hz): {{ store.frequency }}</label>
        <input type="range" v-model.number="store.frequency" min="300" max="1200" class="w-full" />
      </div>
      <div>
        <label class="text-gray-400 text-sm">音量: {{ store.volume.toFixed(1) }}</label>
        <input type="range" v-model.number="store.volume" min="0" max="1" step="0.1" class="w-full" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useMorseStore } from './store/morse'
import { MORSE_TABLE, MORSE_CATEGORIES, type MorseCategory } from './utils/morse-code'
import WaveformDisplay from './components/WaveformDisplay.vue'
import TrainingMode from './components/TrainingMode.vue'

const store = useMorseStore()

const tabs = [
  { id: 'translate', label: '编码/解码' },
  { id: 'train', label: '训练模式' },
  { id: 'ref', label: '速查表' },
]
const activeTab = ref('translate')

const searchQuery = ref('')
const activeCategory = ref<MorseCategory>('all')

const filteredTable = computed(() => {
  const categoryData = MORSE_CATEGORIES[activeCategory.value].data
  const entries = Object.entries(categoryData)

  if (!searchQuery.value.trim()) {
    return entries
  }

  const query = searchQuery.value.trim().toUpperCase()
  const isMorseQuery = /^[.\- /]+$/.test(query)

  return entries.filter(([char, code]) => {
    if (isMorseQuery) {
      return code.includes(query) || code === query
    }
    return char.includes(query) || char.toUpperCase().includes(query)
  })
})

function handleRefClick(char: string, code: string) {
  store.inputText = char
  store.encode()
}
</script>
