<template>
  <div class="space-y-6">
    <!-- Advanced Sub-Mode Switcher -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200 dark:border-gray-700"
    >
      <div class="inline-flex rounded-md bg-gray-100 dark:bg-gray-800 p-0.5" role="tablist" :aria-label="tAdvanced('adv.modesAria')">
        <button
          type="button"
          role="tab"
          :aria-selected="subMode === 'cpi-basket'"
          @click="subMode = 'cpi-basket'"
          class="px-3 py-1.5 rounded text-xs sm:text-sm font-medium transition-colors"
          :class="
            subMode === 'cpi-basket'
              ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-blue-300'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          "
        >
          {{ tAdvanced('adv.tabCpiBasket') }}
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="subMode === 'pricecatcher'"
          @click="selectSubMode('pricecatcher')"
          class="px-3 py-1.5 rounded text-xs sm:text-sm font-medium transition-colors"
          :class="
            subMode === 'pricecatcher'
              ? 'bg-white text-blue-600 shadow-sm dark:bg-gray-700 dark:text-blue-300'
              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          "
        >
          {{ tAdvanced('adv.tabPriceCatcher') }}
        </button>
      </div>

      <span class="text-xs text-gray-500 dark:text-gray-400">
        {{
          subMode === 'pricecatcher'
            ? tAdvanced('adv.subPriceCatcher')
            : tAdvanced('adv.subCpiBasket')
        }}
      </span>
    </div>

    <!-- Shared Basket Banner (if opened via named share link) -->
    <div
      v-if="sharedBasketTitle"
      class="rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 px-3.5 py-2 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-between gap-2"
    >
      <span>
        {{ tAdvanced('adv.viewingSharedPrefix') }} <strong class="font-semibold">{{ sharedBasketTitle }}</strong>
      </span>
      <button
        type="button"
        @click="sharedBasketTitle = ''"
        class="text-blue-600 dark:text-blue-300 hover:underline"
      >
        {{ tAdvanced('adv.dismiss') }}
      </button>
    </div>

    <!-- Save, Load & Share Toolbar -->
    <basket-save-share-bar></basket-save-share-bar>

    <custom-basket-calculator v-if="subMode === 'cpi-basket'"></custom-basket-calculator>
    <price-catcher-calculator v-else></price-catcher-calculator>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import CustomBasketCalculator from '@/components/Advanced/CustomBasketCalculator.vue'
import BasketSaveShareBar from '@/components/Advanced/BasketSaveShareBar.vue'
import { tAdvanced } from '@/i18n/advanced'
import {
  advancedBasketState,
  hydrateAdvancedStateFromQuery,
  setupAdvancedRouteWatch,
} from '@/state/advancedBasketState'
import { queuePriceCatcherQueryHydration } from '@/state/priceCatcherState'
import { trackEvent } from '@/helpers/matomo'
import type { AdvancedSubMode } from '@/types/advancedCpi'

const PriceCatcherCalculator = defineAsyncComponent(
  () => import('@/components/Advanced/PriceCatcherCalculator.vue')
)

const { subMode } = advancedBasketState
const route = useRoute()
const sharedBasketTitle = ref('')

const selectSubMode = (mode: AdvancedSubMode) => {
  if (subMode.value === mode) return
  subMode.value = mode
  trackEvent('AdvancedCalculator', 'Switch SubMode', mode)
}

if (typeof route.query.name === 'string' && route.query.name.trim()) {
  sharedBasketTitle.value = route.query.name.trim().slice(0, 80)
}

if (route.query.mode === 'pricecatcher') {
  subMode.value = 'pricecatcher'
  queuePriceCatcherQueryHydration(route.query)
} else if (Object.keys(route.query).length > 0) {
  hydrateAdvancedStateFromQuery(route.query)
}

const stopWatch = setupAdvancedRouteWatch()
onUnmounted(() => {
  stopWatch()
})
</script>
