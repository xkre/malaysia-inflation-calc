<template>
  <div>
    <mcoicop-picker></mcoicop-picker>

    <!-- Period Granularity Toggle -->
    <div class="flex items-center justify-between mb-6">
      <span class="font-medium text-gray-700 dark:text-gray-300">{{ tCommon('common.periodMode') }}</span>
      <div class="inline-flex rounded-md shadow-sm" role="group" :aria-label="tCommon('common.periodGranularityAria')">
        <button
          type="button"
          @click="setGranularity('y')"
          class="border py-1.5 px-3.5 text-sm font-medium rounded-l-md transition-colors"
          :class="
            granularity === 'y'
              ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:bg-blue-900/30'
          "
        >
          {{ tCommon('common.yearlyAvg') }}
        </button>
        <button
          type="button"
          @click="setGranularity('m')"
          class="-ml-px border py-1.5 px-3.5 text-sm font-medium rounded-r-md transition-colors"
          :class="
            granularity === 'm'
              ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:bg-blue-900/30'
          "
        >
          {{ tCommon('common.monthly') }}
        </button>
      </div>
    </div>

    <!-- Value & Start Period Inputs -->
    <div class="flex flex-col md:flex-row md:space-x-7 space-y-7 md:space-y-0 mb-7">
      <div class="md:w-1/2">
        <label for="detailed-value1" class="block font-medium text-gray-700 dark:text-gray-300">{{ tCommon('common.value') }}</label>
        <div class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">
            RM
          </span>
          <input
            id="detailed-value1"
            v-model.number="value1"
            type="number"
            name="value1"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="1500"
          />
        </div>
      </div>

      <div class="md:w-1/2">
        <label for="detailed-year1" class="block font-medium text-gray-700 dark:text-gray-300">{{ tCommon('common.in') }}</label>
        <div v-if="granularity === 'y'" class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">
            {{ tCommon('common.year') }}
          </span>
          <input
            id="detailed-year1"
            v-model.lazy.number="year1"
            type="number"
            name="year1"
            :min="activeMinYear"
            :max="meta.maxYear"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="2015"
          />
        </div>
        <div v-else class="mt-2 flex rounded-md">
          <select
            v-model.number="month1"
            :aria-label="tCommon('common.startMonthAria')"
            class="rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 pl-3 pr-8 text-gray-700 dark:text-gray-200 font-medium focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
          >
            <option
              v-for="(mLabel, idx) in monthNames"
              :key="idx"
              :value="idx + 1"
              :disabled="idx + 1 > maxMonthForYear1"
            >
              {{ mLabel }}
            </option>
          </select>
          <input
            id="detailed-year1"
            v-model.lazy.number="year1"
            type="number"
            name="year1"
            :aria-label="tCommon('common.startYearAria')"
            :min="activeMinYear"
            :max="meta.maxYear"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="2015"
          />
        </div>
      </div>
    </div>

    <!-- Out-of-Range Recovery Notice -->
    <div
      v-if="outOfRangeInfo"
      class="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 rounded-md p-3 mb-5 text-sm text-amber-800 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
    >
      <span>{{ outOfRangeInfo.message }}</span>
      <button
        type="button"
        @click="outOfRangeInfo.action()"
        class="shrink-0 self-start sm:self-auto px-3 py-1 rounded bg-amber-100 dark:bg-amber-900/60 hover:bg-amber-200 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-100 font-medium text-xs border border-amber-300 dark:border-amber-700 transition-colors"
      >
        {{ outOfRangeInfo.buttonLabel }}
      </button>
    </div>

    <!-- Result Card -->
    <div class="border border-gray-300 dark:border-gray-700 dark:bg-gray-800/50 p-4 text-center rounded-t-md space-y-4">
      <p class="text-blue-500 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">{{ tCommon('common.isEquivalentTo') }}</p>
      <div class="flex justify-center items-baseline space-x-1 dark:text-white">
        <p v-if="!isLoadingMonthly && !hasMonthlyError">RM</p>
        <h2
          class="font-medium"
          :class="isLoadingMonthly || hasMonthlyError ? 'text-2xl text-gray-500 dark:text-gray-400' : 'text-5xl'"
        >
          {{ displayValue2 }}
        </h2>
      </div>
      <div v-if="hasMonthlyError">
        <button
          type="button"
          @click="retryMonthlyLoad"
          class="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          {{ tCommon('common.retryMonthly') }}
        </button>
      </div>

      <div class="flex flex-wrap gap-2 justify-center items-center">
        <p class="text-blue-500 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">{{ tCommon('common.inTarget') }}</p>
        <select
          v-if="granularity === 'm'"
          v-model.number="month2"
          :aria-label="tCommon('common.targetMonthAria')"
          class="border border-gray-300 dark:border-gray-700 rounded-md py-1 pl-2.5 pr-7 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
        >
          <option
            v-for="(mLabel, idx) in monthNames"
            :key="idx"
            :value="idx + 1"
            :disabled="idx + 1 > maxMonthForYear2"
          >
            {{ mLabel }}
          </option>
        </select>
        <input
          v-model.lazy.number="year2"
          type="number"
          :aria-label="tCommon('common.targetYearAria')"
          :min="activeMinYear"
          :max="meta.maxYear"
          class="border-none p-0 w-20 text-center bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 focus:ring-0"
        />
        <span
          v-if="granularity === 'y' && year2 === meta.ytdYear && meta.ytdMonths < 12"
          class="text-xs text-gray-500 dark:text-gray-400"
        >
          {{ tCommon('common.ytdSuffix', { month: monthNames[meta.ytdMonths - 1] ?? '' }) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import McoicopPicker from './McoicopPicker.vue'
import { detailedCalculatorState } from '@/state/detailedCalculatorState'
import { locale } from '@/state/localeState'
import { getMonthNames, pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tDetailed } from '@/i18n/detailed'
import {
  formatYearMonth,
  formatYearMonthLabel,
  getAnnualCPI,
  getAnnualMeta,
  getMaxMonthForYear,
  getMonthlyCPI,
  getNodeByCode,
  loadMonthlyDataset,
  monthlyLoadError,
  monthlyLoaded,
  monthlyLoading,
  parseYearMonth,
} from '@/services/detailedInflationService'
import { trackEvent } from '@/helpers/matomo'
import type { DetailedGranularity } from '@/types/detailedCpi'

const { granularity, selectedCode, year1, month1, year2, month2, value1 } =
  detailedCalculatorState

const meta = getAnnualMeta()
const monthNames = computed(() => getMonthNames(locale.value))

const activeNode = computed(() => getNodeByCode(selectedCode.value))
const activeMinYear = computed(() => activeNode.value?.minYear ?? meta.minYear)

const maxMonthForYear1 = computed(() => getMaxMonthForYear(year1.value))
const maxMonthForYear2 = computed(() => getMaxMonthForYear(year2.value))

watch(year1, (newYear) => {
  if (!Number.isInteger(newYear)) return
  const maxM = getMaxMonthForYear(newYear)
  if (month1.value > maxM) {
    month1.value = maxM
  }
})

watch(year2, (newYear) => {
  if (!Number.isInteger(newYear)) return
  const maxM = getMaxMonthForYear(newYear)
  if (month2.value > maxM) {
    month2.value = maxM
  }
})

const setGranularity = (mode: DetailedGranularity) => {
  if (granularity.value === mode) return
  granularity.value = mode
  if (mode === 'm') {
    month1.value = Math.max(1, Math.min(month1.value, getMaxMonthForYear(year1.value)))
    month2.value = Math.max(1, Math.min(month2.value, getMaxMonthForYear(year2.value)))
    loadMonthlyDataset().catch(() => {
      // Handled via monthlyLoadError
    })
  }
  trackEvent('DetailedCalculator', 'Switch Granularity', mode === 'm' ? 'Monthly' : 'Yearly')
}

const retryMonthlyLoad = () => {
  loadMonthlyDataset().catch(() => {
    // Handled via monthlyLoadError
  })
}

const isLoadingMonthly = computed(
  () => granularity.value === 'm' && monthlyLoading.value && !monthlyLoaded.value
)
const hasMonthlyError = computed(
  () => granularity.value === 'm' && monthlyLoadError.value && !monthlyLoaded.value
)

const cpiLookup = computed(() => {
  if (granularity.value === 'm') {
    if (!Number.isInteger(year1.value) || !Number.isInteger(year2.value)) return {}
    const ym1 = formatYearMonth(year1.value, month1.value)
    const ym2 = formatYearMonth(year2.value, month2.value)
    return getMonthlyCPI(ym1, ym2, selectedCode.value)
  }
  if (!Number.isInteger(year1.value) || !Number.isInteger(year2.value)) return {}
  return getAnnualCPI(year1.value, year2.value, selectedCode.value)
})

const displayValue2 = computed(() => {
  if (isLoadingMonthly.value) return tCommon('common.loadingEllipsis')
  if (hasMonthlyError.value) return tCommon('common.failedLoadMonthly')
  if (cpiLookup.value.rate === undefined) return tCommon('common.noData')

  const base = Number.isFinite(value1.value) ? value1.value : 0
  return (base * cpiLookup.value.rate).toFixed(2)
})

const outOfRangeInfo = computed(() => {
  const node = activeNode.value
  if (!node) return null
  if (isLoadingMonthly.value || hasMonthlyError.value) return null
  if (cpiLookup.value.rate !== undefined) return null

  const nodeName = pickCategoryText(node, locale.value).primary

  if (granularity.value === 'y') {
    const p1Invalid = !Number.isInteger(year1.value) || year1.value < node.minYear || year1.value > node.maxYear
    const p2Invalid = !Number.isInteger(year2.value) || year2.value < node.minYear || year2.value > node.maxYear
    const rangeStr = `${node.minYear} – ${node.maxYear}`

    if (p1Invalid && !p2Invalid) {
      const targetYear = !Number.isInteger(year1.value) || year1.value < node.minYear ? node.minYear : node.maxYear
      return {
        message: tDetailed('detailed.outOfRangeYearly', {
          name: nodeName,
          code: node.code,
          range: rangeStr,
        }),
        buttonLabel: tDetailed('detailed.setStartTo', { target: targetYear }),
        action: () => {
          year1.value = targetYear
        },
      }
    }

    return {
      message: tDetailed('detailed.outOfRangeYearly', {
        name: nodeName,
        code: node.code,
        range: rangeStr,
      }),
      buttonLabel: tDetailed('detailed.clampRange'),
      action: () => {
        if (!Number.isInteger(year1.value) || year1.value < node.minYear) year1.value = node.minYear
        else if (year1.value > node.maxYear) year1.value = node.maxYear
        if (!Number.isInteger(year2.value) || year2.value < node.minYear) year2.value = node.minYear
        else if (year2.value > node.maxYear) year2.value = node.maxYear
      },
    }
  }

  // Monthly out-of-range
  const minParsed = parseYearMonth(node.minMonth)
  const maxParsed = parseYearMonth(node.maxMonth)
  const ym1 = Number.isInteger(year1.value) ? formatYearMonth(year1.value, month1.value) : ''
  const ym2 = Number.isInteger(year2.value) ? formatYearMonth(year2.value, month2.value) : ''
  const p1Invalid = !ym1 || ym1 < node.minMonth || ym1 > node.maxMonth
  const p2Invalid = !ym2 || ym2 < node.minMonth || ym2 > node.maxMonth
  const rangeStr = `${formatYearMonthLabel(node.minMonth, locale.value)} – ${formatYearMonthLabel(node.maxMonth, locale.value)}`

  if (p1Invalid && !p2Invalid) {
    const useMin = !ym1 || ym1 < node.minMonth
    const target = useMin ? minParsed : maxParsed
    const targetLabel = formatYearMonthLabel(useMin ? node.minMonth : node.maxMonth, locale.value)
    return {
      message: tDetailed('detailed.outOfRangeMonthly', {
        name: nodeName,
        code: node.code,
        range: rangeStr,
      }),
      buttonLabel: tDetailed('detailed.setStartTo', { target: targetLabel }),
      action: () => {
        year1.value = target.year
        month1.value = target.month
      },
    }
  }

  return {
    message: tDetailed('detailed.outOfRangeMonthly', {
      name: nodeName,
      code: node.code,
      range: rangeStr,
    }),
    buttonLabel: tDetailed('detailed.clampRange'),
    action: () => {
      if (!ym1 || ym1 < node.minMonth) {
        year1.value = minParsed.year
        month1.value = minParsed.month
      } else if (ym1 > node.maxMonth) {
        year1.value = maxParsed.year
        month1.value = maxParsed.month
      }
      if (!ym2 || ym2 < node.minMonth) {
        year2.value = minParsed.year
        month2.value = minParsed.month
      } else if (ym2 > node.maxMonth) {
        year2.value = maxParsed.year
        month2.value = maxParsed.month
      }
    },
  }
})
</script>
