<template>
  <div>
    <div class="mb-7">
      <label for="type" class="block font-medium text-gray-700 dark:text-gray-300">{{ tSimple('simple.typeLabel') }}</label>
      <select id="type" v-model="inflationType" @change="typeChanged" class="mt-2 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 shadow-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400">
        <option :value="InflationType.General">{{ tSimple('simple.type.general') }}</option>
        <option :value="InflationType.TotalCPI">{{ tSimple('simple.type.total') }}</option>
        <option :value="InflationType.CoreCPI">{{ tSimple('simple.type.core') }}</option>
        <option :value="InflationType.Food">{{ tSimple('simple.type.food') }}</option>
        <option :value="InflationType.AlcoholTobacco">{{ tSimple('simple.type.alcoholTobacco') }}</option>
        <option :value="InflationType.Clothing">{{ tSimple('simple.type.clothing') }}</option>
        <option :value="InflationType.Housing">{{ tSimple('simple.type.housing') }}</option>
        <option :value="InflationType.Furnishing">{{ tSimple('simple.type.furnishing') }}</option>
        <option :value="InflationType.Health">{{ tSimple('simple.type.health') }}</option>
        <option :value="InflationType.Transport">{{ tSimple('simple.type.transport') }}</option>
        <option :value="InflationType.Communication">{{ tSimple('simple.type.communication') }}</option>
        <option :value="InflationType.Recreative">{{ tSimple('simple.type.recreative') }}</option>
        <option :value="InflationType.Education">{{ tSimple('simple.type.education') }}</option>
        <option :value="InflationType.RestaurantHotels">{{ tSimple('simple.type.restaurantHotels') }}</option>
        <option :value="InflationType.Insurance">{{ tSimple('simple.type.insurance') }}</option>
        <option :value="InflationType.Misc">{{ tSimple('simple.type.misc') }}</option>
        <option :value="InflationType.BigMac">{{ tSimple('simple.type.bigMac') }}</option>
      </select>
    </div>

    <div class="mb-7" v-if="!isNationalOnly">
      <label for="part" class="block font-medium text-gray-700 dark:text-gray-300">{{ tSimple('simple.partLabel') }}</label>
      <select id="part" v-model.number="part" class="mt-2 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 shadow-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400">
        <optgroup :label="tSimple('simple.group.macro')">
          <option v-for="opt in macroRegionOptions" :key="opt.value" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
        <optgroup :label="tSimple('simple.group.demographic')">
          <option v-for="opt in demographicOptions" :key="opt.value" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
        <optgroup :label="tSimple('simple.group.states')">
          <option v-for="opt in stateOptions" :key="opt.value" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
      </select>
      <p v-if="!isMonthlyActive && isDifferentFromMain && selectedPartYearRange" class="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {{ tSimple('simple.rangeYearly', { min: selectedPartYearRange.min, max: selectedPartYearRange.max }) }}
      </p>
      <p v-else-if="isMonthlyActive && availableMonthRange" class="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {{
          tSimple('simple.rangeMonthly', {
            min: formatSimplePeriodShort(availableMonthRange.minYear, availableMonthRange.minMonth, locale),
            max: formatSimplePeriodShort(availableMonthRange.maxYear, availableMonthRange.maxMonth, locale),
          })
        }}
      </p>
    </div>

    <!-- Period Granularity Toggle (National 2D, Core, Urban, Rural, Low-Income) -->
    <div v-if="canUseMonthly" class="flex items-center justify-between mb-6">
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
        <label for="value1" class="block font-medium text-gray-700 dark:text-gray-300">{{ tCommon('common.value') }}</label>
        <div class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">RM</span>
          <input type="number" name="value1" v-model.number="value1" id="value1" class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12" placeholder="1500">
        </div>
      </div>
      <div class="md:w-1/2">
        <label for="year1" class="block font-medium text-gray-700 dark:text-gray-300">{{ tCommon('common.in') }}</label>
        <div v-if="!isMonthlyActive" class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">{{ tCommon('common.year') }}</span>
          <input type="number" name="year1" v-model.lazy.number="year1" id="year1" class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12" placeholder="2020">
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
            id="year1"
            v-model.lazy.number="year1"
            type="number"
            name="year1"
            :aria-label="tCommon('common.startYearAria')"
            :min="availableMonthRange?.minYear"
            :max="availableMonthRange?.maxYear"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="2020"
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
          {{ value2 }}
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
          v-if="isMonthlyActive"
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
          type="number"
          v-model.lazy.number="year2"
          :aria-label="tCommon('common.targetYearAria')"
          class="border-none p-0 w-20 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 focus:ring-0"
        >
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { calculatorState } from "../state/calculatorState"
</script>

<script setup lang="ts">
import { computed, watch } from "vue"
import {
  SimpleGranularity,
  formatSimplePeriodShort,
  formatSimpleYearMonth,
  getAvailableMonthRange,
  getAvailableYearRange,
  getCPIRate,
  getCumulativeInflation,
  getMonthlyCPI,
  getSimpleMonthlyLoadState,
  getSimpleMonthlyMeta,
  isNationalOnlyType,
  loadSimpleMonthlyData,
  supportsMonthlyMode,
} from '@/services/inflationService'
import { getMonthNames } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tSimple } from '@/i18n/simple'
import { locale } from '@/state/localeState'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from "@/types/malaysiaPartEnum"
import { trackEvent } from "@/helpers/matomo"

const { year1, year2, month1, month2, granularity, value1, inflationType, part } = calculatorState
const monthlyLoadState = getSimpleMonthlyLoadState()
const monthNames = computed(() => getMonthNames(locale.value))

const macroRegionOptions = computed(() => [
  { value: MalaysiaPart.Malaysia, label: tSimple('simple.part.malaysia') },
  { value: MalaysiaPart.Semenanjung, label: tSimple('simple.part.semenanjung') },
  { value: MalaysiaPart.SabahLabuan, label: tSimple('simple.part.sabahLabuan') },
  { value: MalaysiaPart.Sarawak, label: tSimple('simple.part.sarawak') },
])

const demographicOptions = computed(() => [
  { value: MalaysiaPart.Urban, label: tSimple('simple.part.urban') },
  { value: MalaysiaPart.Rural, label: tSimple('simple.part.rural') },
  { value: MalaysiaPart.LowIncome, label: tSimple('simple.part.lowIncome') },
])

const stateOptions = computed(() => [
  { value: MalaysiaPart.Johor, label: 'Johor' },
  { value: MalaysiaPart.Kedah, label: 'Kedah' },
  { value: MalaysiaPart.Kelantan, label: 'Kelantan' },
  { value: MalaysiaPart.Melaka, label: 'Melaka' },
  { value: MalaysiaPart.NegeriSembilan, label: 'Negeri Sembilan' },
  { value: MalaysiaPart.Pahang, label: 'Pahang' },
  { value: MalaysiaPart.Perak, label: 'Perak' },
  { value: MalaysiaPart.Perlis, label: 'Perlis' },
  { value: MalaysiaPart.PulauPinang, label: 'Pulau Pinang' },
  { value: MalaysiaPart.Sabah, label: tSimple('simple.part.sabah') },
  { value: MalaysiaPart.Sarawak, label: tSimple('simple.part.sarawakState') },
  { value: MalaysiaPart.Selangor, label: 'Selangor' },
  { value: MalaysiaPart.Terengganu, label: 'Terengganu' },
  { value: MalaysiaPart.KualaLumpur, label: 'W.P. Kuala Lumpur' },
  { value: MalaysiaPart.Labuan, label: 'W.P. Labuan' },
  { value: MalaysiaPart.Putrajaya, label: 'W.P. Putrajaya' },
])

const isNationalOnly = computed(() => isNationalOnlyType(inflationType.value))
const canUseMonthly = computed(() => supportsMonthlyMode(inflationType.value, part.value))
const isMonthlyActive = computed(() => canUseMonthly.value && granularity.value === 'm')

const monthlyMeta = computed(() => {
  void monthlyLoadState.loaded
  return getSimpleMonthlyMeta()
})

const mainYearRange = computed(() => getAvailableYearRange(inflationType.value, MalaysiaPart.Malaysia))
const selectedPartYearRange = computed(() =>
  getAvailableYearRange(
    inflationType.value,
    isNationalOnly.value ? MalaysiaPart.Malaysia : part.value
  )
)

const availableMonthRange = computed(() => {
  void monthlyLoadState.loaded
  return getAvailableMonthRange(inflationType.value, part.value)
})

const isDifferentFromMain = computed(() => {
  if (!mainYearRange.value || !selectedPartYearRange.value) return false
  return (
    selectedPartYearRange.value.min !== mainYearRange.value.min ||
    selectedPartYearRange.value.max !== mainYearRange.value.max
  )
})

const maxMonthForYear1 = computed(() =>
  year1.value === monthlyMeta.value.ytdYear ? monthlyMeta.value.ytdMonths : 12
)
const maxMonthForYear2 = computed(() =>
  year2.value === monthlyMeta.value.ytdYear ? monthlyMeta.value.ytdMonths : 12
)

// Auto-fallback to Yearly if user switches to a non-monthly type or State/Macro Region
watch([inflationType, part], () => {
  if (!supportsMonthlyMode(inflationType.value, part.value) && granularity.value === 'm') {
    granularity.value = 'y'
  }
})

// Lazy-load monthly dataset on demand when Monthly mode is active
watch(
  isMonthlyActive,
  (active) => {
    if (active && !monthlyLoadState.loaded && !monthlyLoadState.loading) {
      loadSimpleMonthlyData().catch(() => {
        // Error captured in monthlyLoadState
      })
    }
  },
  { immediate: true }
)

// Keep selected month within YTD cap when editing year to 2026
watch(year1, (yr) => {
  if (yr === monthlyMeta.value.ytdYear && month1.value > monthlyMeta.value.ytdMonths) {
    month1.value = monthlyMeta.value.ytdMonths
  }
})

watch(year2, (yr) => {
  if (yr === monthlyMeta.value.ytdYear && month2.value > monthlyMeta.value.ytdMonths) {
    month2.value = monthlyMeta.value.ytdMonths
  }
})

const setGranularity = (mode: SimpleGranularity) => {
  if (granularity.value === mode) return
  granularity.value = mode
  trackEvent('Calculator', 'Change Granularity', mode === 'm' ? 'Monthly' : 'Yearly')
}

const retryMonthlyLoad = () => {
  loadSimpleMonthlyData().catch(() => {
    // Error captured in monthlyLoadState
  })
}

const isLoadingMonthly = computed(
  () => isMonthlyActive.value && monthlyLoadState.loading && !monthlyLoadState.loaded
)
const hasMonthlyError = computed(
  () => isMonthlyActive.value && Boolean(monthlyLoadState.error) && !monthlyLoadState.loaded
)

const outOfRangeInfo = computed(() => {
  if (isMonthlyActive.value) {
    const range = availableMonthRange.value
    if (!range) return null
    const ym1 = formatSimpleYearMonth(year1.value, month1.value)
    const ym2 = formatSimpleYearMonth(year2.value, month2.value)
    const startInvalid = !Number.isInteger(year1.value) || ym1 < range.minYm || ym1 > range.maxYm
    const endInvalid = !Number.isInteger(year2.value) || ym2 < range.minYm || ym2 > range.maxYm
    if (!startInvalid && !endInvalid) return null

    const minLabel = formatSimplePeriodShort(range.minYear, range.minMonth, locale.value)
    const maxLabel = formatSimplePeriodShort(range.maxYear, range.maxMonth, locale.value)
    const startTargetLabel = !Number.isInteger(year1.value) || ym1 < range.minYm ? minLabel : maxLabel
    const endTargetLabel = !Number.isInteger(year2.value) || ym2 > range.maxYm ? maxLabel : minLabel

    return {
      message: tSimple('simple.outOfRangeMonthly', { min: minLabel, max: maxLabel }),
      buttonLabel:
        startInvalid && !endInvalid
          ? tSimple('simple.setStartTo', { target: startTargetLabel })
          : !startInvalid && endInvalid
            ? tSimple('simple.setTargetTo', { target: endTargetLabel })
            : tSimple('simple.adjustRange', { min: minLabel, max: maxLabel }),
      action: () => {
        if (startInvalid) {
          if (!Number.isInteger(year1.value) || ym1 < range.minYm) {
            year1.value = range.minYear
            month1.value = range.minMonth
          } else {
            year1.value = range.maxYear
            month1.value = range.maxMonth
          }
        }
        if (endInvalid) {
          if (!Number.isInteger(year2.value) || ym2 > range.maxYm) {
            year2.value = range.maxYear
            month2.value = range.maxMonth
          } else {
            year2.value = range.minYear
            month2.value = range.minMonth
          }
        }
      },
    }
  }

  const range = selectedPartYearRange.value
  if (!range) return null
  const startInvalid = !Number.isInteger(year1.value) || year1.value < range.min || year1.value > range.max
  const endInvalid = !Number.isInteger(year2.value) || year2.value < range.min || year2.value > range.max
  if (!startInvalid && !endInvalid) return null

  const startTargetYear = !Number.isInteger(year1.value) || year1.value < range.min ? range.min : range.max
  const endTargetYear = !Number.isInteger(year2.value) || year2.value > range.max ? range.max : range.min

  return {
    message: tSimple('simple.outOfRangeYearly', { min: range.min, max: range.max }),
    buttonLabel:
      startInvalid && !endInvalid
        ? tSimple('simple.setStartTo', { target: startTargetYear })
        : !startInvalid && endInvalid
          ? tSimple('simple.setTargetTo', { target: endTargetYear })
          : tSimple('simple.adjustRange', { min: range.min, max: range.max }),
    action: () => {
      if (startInvalid) {
        year1.value = startTargetYear
      }
      if (endInvalid) {
        year2.value = endTargetYear
      }
    },
  }
})

const formatPartOptionLabel = (baseLabel: string, partValue: MalaysiaPart): string => {
  const range = getAvailableYearRange(inflationType.value, partValue)
  const main = mainYearRange.value
  if (range && (!main || range.min !== main.min || range.max !== main.max)) {
    return `${baseLabel} (${range.min} - ${range.max})`
  }
  return baseLabel
}

const value2 = computed((): string => {
  if (isMonthlyActive.value) {
    if (monthlyLoadState.loading && !monthlyLoadState.loaded) return tCommon('common.loadingEllipsis')
    if (monthlyLoadState.error && !monthlyLoadState.loaded) return tCommon('common.loadError')
    if (!monthlyLoadState.loaded) return tCommon('common.loadingEllipsis')

    const lookup = getMonthlyCPI(
      year1.value,
      month1.value,
      year2.value,
      month2.value,
      inflationType.value,
      part.value
    )
    if (lookup.rate === undefined) return tCommon('common.noData')
    const baseVal = Number.isFinite(value1.value) ? value1.value : 0
    return (baseVal * lookup.rate).toFixed(2)
  }

  try {
    let inflationRate: number

    if (inflationType.value === InflationType.General) {
      inflationRate = getCumulativeInflation(year1.value, year2.value)
    } else {
      inflationRate = getCPIRate(year1.value, year2.value, inflationType.value, part.value)
    }

    return (value1.value * inflationRate).toFixed(2)
  } catch (er) {
    if (er === 'no-data') {
      return tCommon('common.noData')
    }
    if (typeof er === 'string') {
      return tCommon('common.error')
    }

    console.error(er)
    return tCommon('common.error')
  }
})

const typeChanged = () => {
  const val = inflationType.value
  trackEvent('Calculator', 'Change Type', val)
}
</script>
