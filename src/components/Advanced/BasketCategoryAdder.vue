<template>
  <div ref="containerRef" class="relative">
    <div class="relative">
      <span
        class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 dark:text-gray-500"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      </span>
      <input
        id="advanced-category-search"
        v-model="searchQuery"
        type="text"
        autocomplete="off"
        :placeholder="tAdvanced('adder.placeholder')"
        @focus="isDropdownOpen = true"
        @input="isDropdownOpen = true"
        @keydown.escape="closeDropdown"
        class="block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 py-2 pl-9 pr-9 shadow-sm text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
      />
      <button
        v-if="searchQuery || isDropdownOpen"
        type="button"
        :aria-label="tAdvanced('adder.clearAria')"
        @click="clearSearch"
        class="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <!-- Level Filter Pills -->
    <div class="mt-2 flex flex-wrap gap-1.5">
      <button
        v-for="pill in levelFilterPills"
        :key="String(pill.value)"
        type="button"
        @click="selectLevel(pill.value)"
        class="px-2.5 py-1 rounded-full text-xs font-medium border transition-colors"
        :class="
          searchLevel === pill.value
            ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
        "
      >
        {{ pill.label }}
      </button>
    </div>

    <!-- Dropdown Results -->
    <div
      v-if="isDropdownOpen"
      class="absolute z-30 mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden"
    >
      <div
        v-if="results.length === 0"
        class="px-4 py-3 text-sm text-gray-500 dark:text-gray-400"
      >
        {{ tAdvanced('adder.noResults') }}
      </div>
      <ul v-else class="max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
        <li v-for="cat in results" :key="cat.code">
          <button
            type="button"
            @click="handleSelect(cat)"
            class="w-full text-left px-3.5 py-2.5 hover:bg-blue-50 focus:bg-blue-50 dark:hover:bg-blue-900/30 dark:focus:bg-blue-900/30 focus:outline-none transition-colors"
            :class="existingSet.has(cat.code) ? 'bg-gray-50/70 dark:bg-gray-900/40' : ''"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class="shrink-0 inline-block px-1.5 py-0.5 text-[11px] font-semibold rounded"
                  :class="levelBadgeClass(cat.digits)"
                >
                  {{ ADVANCED_LEVEL_SHORT[cat.digits] }}
                </span>
                <span class="font-mono text-xs font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                  <template v-for="(part, idx) in getHighlightParts(cat.code)" :key="idx">
                    <mark
                      v-if="part.match"
                      class="bg-yellow-200 text-gray-900 dark:bg-yellow-500/30 dark:text-yellow-200 rounded-[2px]"
                    >{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
                <span class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  <template v-for="(part, idx) in getHighlightParts(catText(cat).primary)" :key="idx">
                    <mark
                      v-if="part.match"
                      class="bg-yellow-200 text-gray-900 dark:bg-yellow-500/30 dark:text-yellow-200 rounded-[2px]"
                    >{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <span
                  v-if="cat.minYear > 2010"
                  class="text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70"
                >
                  {{ tAdvanced('basket.fromYear', { year: cat.minYear }) }}
                </span>
                <span
                  v-if="existingSet.has(cat.code)"
                  class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                >
                  {{ tAdvanced('adder.inBasket') }}
                </span>
                <span
                  v-else
                  class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
                >
                  {{ tAdvanced('adder.addBtn') }}
                </span>
              </div>
            </div>

            <p
              v-if="catText(cat).hasDistinctSecondary"
              class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate"
            >
              <template v-for="(part, idx) in getHighlightParts(catText(cat).secondary)" :key="idx">
                <mark
                  v-if="part.match"
                  class="bg-yellow-200 text-gray-900 dark:bg-yellow-500/30 dark:text-yellow-200 rounded-[2px]"
                >{{ part.text }}</mark>
                <template v-else>{{ part.text }}</template>
              </template>
            </p>
            <p class="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 truncate">
              {{ getCategoryParentPath(cat, locale) }}
            </p>
          </button>
        </li>
      </ul>
      <div
        class="bg-gray-50 dark:bg-gray-900/60 px-3.5 py-1.5 text-[11px] text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center"
      >
        <span>
          {{
            searchQuery.trim()
              ? tAdvanced('adder.showingMatches', { n: results.length })
              : searchLevel === 'all'
                ? tAdvanced('adder.showingDivisions')
                : tAdvanced('adder.showingCategories', { n: results.length })
          }}
        </span>
        <button
          type="button"
          @click="closeDropdown"
          class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          {{ tCommon('common.done') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tAdvanced } from '@/i18n/advanced'
import { locale } from '@/state/localeState'
import {
  ADVANCED_CATEGORY_COUNTS,
  ADVANCED_LEVEL_SHORT,
  getCategoryParentPath,
  searchAdvancedCategories,
} from '@/services/advancedBasketService'
import type { AdvancedCategory, AdvancedCategoryLevel } from '@/types/advancedCpi'

const props = defineProps<{
  existingCodes: string[]
}>()

const emit = defineEmits<{
  (e: 'add', code: string): void
  (e: 'focus-existing', code: string): void
}>()

const searchQuery = ref('')
const searchLevel = ref<AdvancedCategoryLevel | 'all'>('all')
const isDropdownOpen = ref(false)
const containerRef = ref<HTMLElement | null>(null)

const existingSet = computed(() => new Set(props.existingCodes))

const levelFilterPills = computed<Array<{ value: AdvancedCategoryLevel | 'all'; label: string }>>(() => [
  { value: 'all', label: tAdvanced('adder.pillAll', { n: ADVANCED_CATEGORY_COUNTS.all }) },
  { value: 2, label: tAdvanced('adder.pill2', { n: ADVANCED_CATEGORY_COUNTS[2] }) },
  { value: 3, label: tAdvanced('adder.pill3', { n: ADVANCED_CATEGORY_COUNTS[3] }) },
  { value: 4, label: tAdvanced('adder.pill4', { n: ADVANCED_CATEGORY_COUNTS[4] }) },
  { value: 5, label: tAdvanced('adder.pill5', { n: ADVANCED_CATEGORY_COUNTS[5] }) },
])

const catText = (cat: AdvancedCategory) => pickCategoryText(cat, locale.value)

const results = computed(() => {
  const limit = searchQuery.value.trim() ? 50 : 120
  return searchAdvancedCategories(searchQuery.value, searchLevel.value, limit, locale.value)
})

const highlightRegex = computed<RegExp | null>(() => {
  const raw = searchQuery.value.trim()
  if (!raw) return null
  const tokens = Array.from(new Set(raw.split(/\s+/).filter(Boolean)))
    .sort((a, b) => b.length - a.length)
    .map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (tokens.length === 0) return null
  return new RegExp(`(${tokens.join('|')})`, 'gi')
})

const getHighlightParts = (text: string): Array<{ text: string; match: boolean }> => {
  const regex = highlightRegex.value
  if (!regex || !text) return [{ text, match: false }]

  const parts: Array<{ text: string; match: boolean }> = []
  regex.lastIndex = 0
  let lastIndex = 0
  let m: RegExpExecArray | null

  while ((m = regex.exec(text)) !== null) {
    if (m[0].length === 0) {
      regex.lastIndex += 1
      continue
    }
    if (m.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, m.index), match: false })
    }
    parts.push({ text: m[0], match: true })
    lastIndex = m.index + m[0].length
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), match: false })
  }

  return parts.length > 0 ? parts : [{ text, match: false }]
}

const levelBadgeClass = (digits: AdvancedCategoryLevel): string => {
  if (digits === 2) {
    return 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-700/70'
  }
  if (digits === 3) {
    return 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/70'
  }
  if (digits === 4) {
    return 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700/70'
  }
  return 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700/70'
}

const selectLevel = (level: AdvancedCategoryLevel | 'all') => {
  searchLevel.value = level
  isDropdownOpen.value = true
}

const closeDropdown = () => {
  isDropdownOpen.value = false
}

const clearSearch = () => {
  searchQuery.value = ''
  searchLevel.value = 'all'
  isDropdownOpen.value = false
}

const handleSelect = (cat: AdvancedCategory) => {
  if (existingSet.value.has(cat.code)) {
    emit('focus-existing', cat.code)
    closeDropdown()
  } else {
    emit('add', cat.code)
  }
}

const handleClickOutside = (event: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    isDropdownOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
