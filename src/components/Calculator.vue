<template>
  <div>
    <div class="mb-7">
      <label for="type" class="block font-medium text-gray-700 dark:text-gray-300">Type</label>
      <select id="type" v-model="inflationType" @change="typeChanged" class="mt-2 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 shadow-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400">
        <option :value="InflationType.General">GI · General Inflation (1960 - 2025)</option>
        <option :value="InflationType.TotalCPI">00 · Overall CPI (1960 - 2026)</option>
        <option :value="InflationType.CoreCPI">CO · Core CPI — Overall (2018 - 2026)</option>
        <option :value="InflationType.Food">01 · Food (1980 - 2026)</option>
        <option :value="InflationType.AlcoholTobacco">02 · Alcoholic Beverages and Tobacco (1980 - 2026)</option>
        <option :value="InflationType.Clothing">03 · Clothing and Footwear (1980 - 2026)</option>
        <option :value="InflationType.Housing">04 · Housing, Water, Electricity, Gas and Other Fuels (1980 - 2026)</option>
        <option :value="InflationType.Furnishing">05 · Furnishings, Households Equipment and Routine Household Maintenance (1980 - 2026)</option>
        <option :value="InflationType.Health">06 · Health (1980 - 2026)</option>
        <option :value="InflationType.Transport">07 · Transport (1980 - 2026)</option>
        <option :value="InflationType.Communication">08 · Communication (2003 - 2026)</option>
        <option :value="InflationType.Recreative">09 · Recreation Services and Culture (1980 - 2026)</option>
        <option :value="InflationType.Education">10 · Education (2003 - 2026)</option>
        <option :value="InflationType.RestaurantHotels">11 · Restaurants and Hotels (2003 - 2026)</option>
        <option :value="InflationType.Insurance">12 · Insurance &amp; Financial Services (2010 - 2026)</option>
        <option :value="InflationType.Misc">13 · Miscellaneous Goods and Services (2003 - 2026)</option>
        <option :value="InflationType.BigMac">BM · Big Mac Index (2000 - 2026)</option>
      </select>
    </div>

    <div class="mb-7" v-if="!isNationalOnly">
      <label for="part" class="block font-medium text-gray-700 dark:text-gray-300">Region / State / Group</label>
      <select id="part" v-model.number="part" class="mt-2 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 shadow-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400">
        <optgroup label="National & Macro Regions">
          <option v-for="opt in macroRegionOptions" :key="opt.label" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
        <optgroup label="By Strata & Income Group">
          <option v-for="opt in demographicOptions" :key="opt.label" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
        <optgroup label="States & Federal Territories">
          <option v-for="opt in stateOptions" :key="opt.label" :value="opt.value">
            {{ formatPartOptionLabel(opt.label, opt.value) }}
          </option>
        </optgroup>
      </select>
      <p v-if="!isMonthlyActive && isDifferentFromMain && selectedPartYearRange" class="mt-2 text-sm text-gray-500 dark:text-gray-400">
        Data available for selected region/group: {{ selectedPartYearRange.min }} - {{ selectedPartYearRange.max }}
      </p>
      <p v-else-if="isMonthlyActive && availableMonthRange" class="mt-2 text-sm text-gray-500 dark:text-gray-400">
        Monthly data available: {{ formatSimplePeriodShort(availableMonthRange.minYear, availableMonthRange.minMonth) }} - {{ formatSimplePeriodShort(availableMonthRange.maxYear, availableMonthRange.maxMonth) }}
      </p>
    </div>

    <!-- Period Granularity Toggle (National 2D, Core, Urban, Rural, Low-Income) -->
    <div v-if="canUseMonthly" class="flex items-center justify-between mb-6">
      <span class="font-medium text-gray-700 dark:text-gray-300">Period Mode</span>
      <div class="inline-flex rounded-md shadow-sm" role="group" aria-label="Period granularity">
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
          Yearly (Avg)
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
          Monthly
        </button>
      </div>
    </div>

    <!-- Value & Start Period Inputs -->
    <div class="flex flex-col md:flex-row md:space-x-7 space-y-7 md:space-y-0 mb-7">
      <div class="md:w-1/2">
        <label for="value1" class="block font-medium text-gray-700 dark:text-gray-300">Value</label>
        <div class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">RM</span>
          <input type="number" name="value1" v-model.number="value1" id="value1" class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12" placeholder="1500">
        </div>
      </div>
      <div class="md:w-1/2">
        <label for="year1" class="block font-medium text-gray-700 dark:text-gray-300">In</label>
        <div v-if="!isMonthlyActive" class="mt-2 flex rounded-md">
          <span class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium">Year</span>
          <input type="number" name="year1" v-model.lazy.number="year1" id="year1" class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12" placeholder="2020">
        </div>
        <div v-else class="mt-2 flex rounded-md">
          <select
            v-model.number="month1"
            aria-label="Start month"
            class="rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 pl-3 pr-8 text-gray-700 dark:text-gray-200 font-medium focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
          >
            <option
              v-for="(mLabel, idx) in SIMPLE_MONTH_NAMES"
              :key="mLabel"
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
            aria-label="Start year"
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
      <p class="text-blue-500 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">is equivalent to</p>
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
          Retry loading monthly data
        </button>
      </div>
      <div class="flex flex-wrap gap-2 justify-center items-center">
        <p class="text-blue-500 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">in</p>
        <select
          v-if="isMonthlyActive"
          v-model.number="month2"
          aria-label="Target month"
          class="border border-gray-300 dark:border-gray-700 rounded-md py-1 pl-2.5 pr-7 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
        >
          <option
            v-for="(mLabel, idx) in SIMPLE_MONTH_NAMES"
            :key="mLabel"
            :value="idx + 1"
            :disabled="idx + 1 > maxMonthForYear2"
          >
            {{ mLabel }}
          </option>
        </select>
        <input
          type="number"
          v-model.lazy.number="year2"
          aria-label="Target year"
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
  SIMPLE_MONTH_NAMES,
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
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from "@/types/malaysiaPartEnum"
import { trackEvent } from "@/helpers/matomo"

const { year1, year2, month1, month2, granularity, value1, inflationType, part } = calculatorState
const monthlyLoadState = getSimpleMonthlyLoadState()

const macroRegionOptions = [
  { value: MalaysiaPart.Malaysia, label: 'Malaysia (National)' },
  { value: MalaysiaPart.Semenanjung, label: 'Semenanjung (Peninsular Malaysia)' },
  { value: MalaysiaPart.SabahLabuan, label: 'Sabah & Labuan' },
  { value: MalaysiaPart.Sarawak, label: 'Sarawak' },
]

const demographicOptions = [
  { value: MalaysiaPart.Urban, label: 'Urban (Bandar)' },
  { value: MalaysiaPart.Rural, label: 'Rural (Luar Bandar)' },
  { value: MalaysiaPart.LowIncome, label: 'Low-Income (< RM 3,000/mo)' },
]

const stateOptions = [
  { value: MalaysiaPart.Johor, label: 'Johor' },
  { value: MalaysiaPart.Kedah, label: 'Kedah' },
  { value: MalaysiaPart.Kelantan, label: 'Kelantan' },
  { value: MalaysiaPart.Melaka, label: 'Melaka' },
  { value: MalaysiaPart.NegeriSembilan, label: 'Negeri Sembilan' },
  { value: MalaysiaPart.Pahang, label: 'Pahang' },
  { value: MalaysiaPart.Perak, label: 'Perak' },
  { value: MalaysiaPart.Perlis, label: 'Perlis' },
  { value: MalaysiaPart.PulauPinang, label: 'Pulau Pinang' },
  { value: MalaysiaPart.Sabah, label: 'Sabah (State)' },
  { value: MalaysiaPart.Sarawak, label: 'Sarawak (State)' },
  { value: MalaysiaPart.Selangor, label: 'Selangor' },
  { value: MalaysiaPart.Terengganu, label: 'Terengganu' },
  { value: MalaysiaPart.KualaLumpur, label: 'W.P. Kuala Lumpur' },
  { value: MalaysiaPart.Labuan, label: 'W.P. Labuan' },
  { value: MalaysiaPart.Putrajaya, label: 'W.P. Putrajaya' },
]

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

    const minLabel = formatSimplePeriodShort(range.minYear, range.minMonth)
    const maxLabel = formatSimplePeriodShort(range.maxYear, range.maxMonth)
    const startTargetLabel = !Number.isInteger(year1.value) || ym1 < range.minYm ? minLabel : maxLabel
    const endTargetLabel = !Number.isInteger(year2.value) || ym2 > range.maxYm ? maxLabel : minLabel

    return {
      message: `Monthly data for this selection is available from ${minLabel} to ${maxLabel}.`,
      buttonLabel:
        startInvalid && !endInvalid
          ? `Set start to ${startTargetLabel}`
          : !startInvalid && endInvalid
            ? `Set target to ${endTargetLabel}`
            : `Adjust to ${minLabel} – ${maxLabel}`,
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
    message: `Data for this selection is available from ${range.min} to ${range.max}.`,
    buttonLabel:
      startInvalid && !endInvalid
        ? `Set start to ${startTargetYear}`
        : !startInvalid && endInvalid
          ? `Set target to ${endTargetYear}`
          : `Adjust to ${range.min} – ${range.max}`,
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
    if (monthlyLoadState.loading && !monthlyLoadState.loaded) return 'Loading...'
    if (monthlyLoadState.error && !monthlyLoadState.loaded) return 'Load Error'
    if (!monthlyLoadState.loaded) return 'Loading...'

    const lookup = getMonthlyCPI(
      year1.value,
      month1.value,
      year2.value,
      month2.value,
      inflationType.value,
      part.value
    )
    if (lookup.rate === undefined) return 'No Data'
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
    if (typeof er === 'string') {
      return er
    }

    console.error(er)
    return 'Error'
  }
})

const typeChanged = () => {
  const val = inflationType.value
  trackEvent('Calculator', 'Change Type', val)
}
</script>
