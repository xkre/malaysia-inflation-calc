<template>
  <div
    v-if="isMonthlyActive && monthlyLoadState.loading && !monthlyLoadState.loaded"
    class="py-4 text-center text-sm text-gray-500 dark:text-gray-400"
  >
    {{ tCommon('common.loadingMonthly') }}
  </div>

  <div v-else-if="hasValidData" class="space-y-4 text-sm text-gray-700 dark:text-gray-300">
    <!-- KPI Summary Grid -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 p-3">
        <p class="text-xs font-medium text-gray-500 dark:text-gray-400">
          {{ period1CardTitle }}
        </p>
        <p class="mt-1 text-base font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
          {{ formatMetric(index1!) }}
        </p>
        <p v-if="period1Subtext" class="text-[11px] text-gray-400 dark:text-gray-500">
          {{ period1Subtext }}
        </p>
      </div>

      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 p-3">
        <p class="text-xs font-medium text-gray-500 dark:text-gray-400">
          {{ period2CardTitle }}
        </p>
        <p class="mt-1 text-base font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
          {{ formatMetric(index2!) }}
        </p>
        <p v-if="period2Subtext" class="text-[11px] text-gray-400 dark:text-gray-500">
          {{ period2Subtext }}
        </p>
      </div>

      <div class="col-span-2 sm:col-span-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 p-3">
        <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ tCommon('common.totalChange') }}</p>
        <p
          class="mt-1 text-base font-semibold tabular-nums"
          :class="changePct >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-700 dark:text-emerald-400'"
        >
          {{ formatSignedPct(changePct) }}
        </p>
        <p v-if="cagr !== null || spanNote" class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          <template v-if="cagr !== null && spanNote">
            {{ formatSignedPct(cagr) }} {{ tCommon('common.perYear') }} · {{ spanNote }}
          </template>
          <template v-else-if="cagr !== null">
            {{ formatSignedPct(cagr) }} {{ tCommon('common.perYear') }}
          </template>
          <template v-else>
            {{ spanNote }}
          </template>
        </p>
      </div>
    </div>

    <!-- Progression Chart -->
    <inflation-line-chart
      :points="series"
      :year1="!isMonthlyActive ? year1 : undefined"
      :year2="!isMonthlyActive ? year2 : undefined"
      :target-key="isMonthlyActive ? targetChartKey : undefined"
      :metric-label="chartMetricLabel"
      :metric-format="chartMetricFormat"
      :metric-decimals="isMonthlyActive ? 1 : 2"
    ></inflation-line-chart>

    <!-- Contextual Methodology Note -->
    <p
      v-if="contextNote"
      class="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-700"
    >
      {{ contextNote }}
    </p>
  </div>

  <div v-else class="py-4 text-center text-sm text-gray-500 dark:text-gray-400">
    {{ tCommon('common.noDataPeriod') }}
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import InflationLineChart from './InflationLineChart.vue'
import {
  SIMPLE_YTD_MONTHS,
  SIMPLE_YTD_YEAR,
  formatSimplePeriodShort,
  formatSimpleYearMonth,
  getCPI,
  getCPISeries,
  getMonthlyCPI,
  getMonthlyCPISeries,
  getSimpleMonthlyLoadState,
  supportsMonthlyMode,
} from '@/services/inflationService'
import { formatShortSpan, getMonthNames } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tSimple } from '@/i18n/simple'
import { calculatorState } from '@/state/calculatorState'
import { locale } from '@/state/localeState'
import { ChartPoint } from '@/types/chart'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'

const { year1, year2, month1, month2, granularity, value1, inflationType, part } = calculatorState
const monthlyLoadState = getSimpleMonthlyLoadState()

const isMonthlyActive = computed(
  () => granularity.value === 'm' && supportsMonthlyMode(inflationType.value, part.value)
)

const yearlyCpiData = computed(() =>
  getCPI(year1.value, year2.value, inflationType.value, part.value)
)

const monthlyCpiData = computed(() => {
  void monthlyLoadState.loaded
  if (!isMonthlyActive.value || !monthlyLoadState.loaded) return {}
  return getMonthlyCPI(
    year1.value,
    month1.value,
    year2.value,
    month2.value,
    inflationType.value,
    part.value
  )
})

const index1 = computed(() =>
  isMonthlyActive.value ? monthlyCpiData.value.cpi1 : yearlyCpiData.value.year1
)
const index2 = computed(() =>
  isMonthlyActive.value ? monthlyCpiData.value.cpi2 : yearlyCpiData.value.year2
)

const hasValidData = computed(
  () => index1.value !== undefined && index2.value !== undefined && index1.value !== 0
)

const series = computed<ChartPoint[]>(() => {
  if (isMonthlyActive.value) {
    void monthlyLoadState.loaded
    if (!monthlyLoadState.loaded) return []
    return getMonthlyCPISeries(
      year1.value,
      month1.value,
      year2.value,
      month2.value,
      value1.value,
      inflationType.value,
      part.value,
      locale.value
    )
  }
  return getCPISeries(
    year1.value,
    year2.value,
    value1.value,
    inflationType.value,
    part.value
  )
})

const targetChartKey = computed(() => formatSimpleYearMonth(year2.value, month2.value))

const period1Label = computed(() =>
  isMonthlyActive.value
    ? formatSimplePeriodShort(year1.value, month1.value, locale.value)
    : String(year1.value)
)
const period2Label = computed(() =>
  isMonthlyActive.value
    ? formatSimplePeriodShort(year2.value, month2.value, locale.value)
    : String(year2.value)
)

const ytdAvgLabel = computed(() =>
  tCommon('common.ytdAvgSimple', {
    month: getMonthNames(locale.value)[SIMPLE_YTD_MONTHS - 1] ?? '',
  })
)
const isCpiType = computed(() => inflationType.value !== InflationType.BigMac)

const period1Subtext = computed(() =>
  !isMonthlyActive.value && isCpiType.value && year1.value === SIMPLE_YTD_YEAR
    ? ytdAvgLabel.value
    : ''
)
const period2Subtext = computed(() =>
  !isMonthlyActive.value && isCpiType.value && year2.value === SIMPLE_YTD_YEAR
    ? ytdAvgLabel.value
    : ''
)

const formatPeriodCardTitle = (period: string): string => {
  if (inflationType.value === InflationType.BigMac) {
    return tSimple('cpiInfo.periodBigMac', { period })
  }
  if (inflationType.value === InflationType.CoreCPI) {
    return tSimple('cpiInfo.periodCore', { period })
  }
  return tSimple('cpiInfo.periodCpi', { period })
}

const period1CardTitle = computed(() => formatPeriodCardTitle(period1Label.value))
const period2CardTitle = computed(() => formatPeriodCardTitle(period2Label.value))

const chartMetricLabel = computed(() => {
  if (inflationType.value === InflationType.BigMac) return tSimple('cpiInfo.metricBigMac')
  if (inflationType.value === InflationType.CoreCPI) return tSimple('cpiInfo.metricCore')
  return tSimple('cpiInfo.metricCpi')
})

const chartMetricFormat = computed<'rm' | 'index'>(() =>
  inflationType.value === InflationType.BigMac ? 'rm' : 'index'
)

const changePct = computed(() => {
  if (!hasValidData.value) return 0
  return (index2.value! / index1.value! - 1) * 100
})

const spanMonths = computed(() => {
  if (isMonthlyActive.value) {
    return Math.abs((year2.value - year1.value) * 12 + (month2.value - month1.value))
  }
  return Math.abs(year2.value - year1.value) * 12
})

const spanYears = computed(() => spanMonths.value / 12)

const cagr = computed(() => {
  if (!hasValidData.value || spanYears.value < 1) return null
  const ratio = index2.value! / index1.value!
  if (ratio <= 0) return null
  return (Math.pow(ratio, 1 / spanYears.value) - 1) * 100
})

const spanNote = computed(() => {
  if (!isMonthlyActive.value) return ''
  return formatShortSpan(
    spanMonths.value,
    { zeroText: tCommon('common.sameMonth') },
    locale.value
  )
})

const contextNote = computed(() => {
  if (inflationType.value === InflationType.CoreCPI) {
    return tSimple('cpiInfo.noteCore')
  }
  if (part.value === MalaysiaPart.LowIncome && inflationType.value !== InflationType.BigMac) {
    return tSimple('cpiInfo.noteLowIncome')
  }
  if (
    (part.value === MalaysiaPart.Urban || part.value === MalaysiaPart.Rural) &&
    inflationType.value !== InflationType.BigMac
  ) {
    return tSimple('cpiInfo.noteStrata')
  }
  return ''
})

const formatMetric = (val: number): string => {
  if (inflationType.value === InflationType.BigMac) {
    return `RM ${val.toFixed(2)}`
  }
  return String(val)
}

const formatSignedPct = (pct: number): string => {
  const sign = pct > 0 ? '+' : ''
  return `${sign}${pct.toFixed(2)}%`
}
</script>
