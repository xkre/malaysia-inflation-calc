<template>
  <div class="space-y-4 text-sm text-gray-700 dark:text-gray-300">
    <!-- Category Summary -->
    <div v-if="activeNode && activeNodeText" class="space-y-0.5">
      <div>
        <span class="font-semibold text-gray-900 dark:text-gray-100">
          {{ getLevelShortLabel(activeNode.digits) }} · {{ activeNode.code }}:
        </span>
        {{ activeNodeText.primary }}
      </div>
      <div v-if="activeNodeText.hasDistinctSecondary" class="text-xs text-gray-500 dark:text-gray-400">
        {{ activeNodeText.secondary }}
      </div>
      <div v-if="breadcrumbText" class="text-xs text-gray-500 dark:text-gray-400">
        {{ breadcrumbText }}
      </div>
    </div>

    <!-- Loading Monthly State -->
    <div
      v-if="granularity === 'm' && monthlyLoading && !monthlyLoaded"
      class="py-4 text-center text-sm text-gray-500 dark:text-gray-400"
    >
      {{ tCommon('common.loadingMonthly') }}
    </div>

    <!-- Valid Data View -->
    <template v-else-if="lookup.cpi1 !== undefined && lookup.cpi2 !== undefined">
      <!-- KPI Summary Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 p-3">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">
            {{ tDetailed('detailedInfo.periodCpi', { period: period1ShortLabel }) }}
          </p>
          <p class="mt-1 text-base font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
            {{ formatIndex(lookup.cpi1) }}
          </p>
          <p v-if="period1Subtext" class="text-[11px] text-gray-400 dark:text-gray-500">
            {{ period1Subtext }}
          </p>
        </div>

        <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 p-3">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">
            {{ tDetailed('detailedInfo.periodCpi', { period: period2ShortLabel }) }}
          </p>
          <p class="mt-1 text-base font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
            {{ formatIndex(lookup.cpi2) }}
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
          <p class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            <template v-if="cagr !== null">
              {{ formatSignedPct(cagr) }} {{ tCommon('common.perYear') }} · {{ shortSpanLabel }}
            </template>
            <template v-else>
              {{ shortSpanLabel }}
            </template>
          </p>
        </div>
      </div>

      <!-- Progression Line Chart -->
      <inflation-line-chart
        :points="chartPoints"
        :target-key="targetChartKey"
        :metric-label="tDetailed('detailedInfo.chartMetric')"
        metric-format="index"
        :metric-decimals="granularity === 'm' ? 1 : 2"
      ></inflation-line-chart>

      <!-- Contextual Parent / Overall Benchmark -->
      <div
        v-if="benchmarkChangePct !== null"
        class="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-700"
      >
        {{ benchmarkPrefix }}
        <span class="font-medium text-gray-700 dark:text-gray-200">{{ formatSignedPct(benchmarkChangePct) }}</span>
        {{ benchmarkSuffix }}
      </div>
    </template>

    <!-- No Data State -->
    <div v-else class="py-4 text-center text-sm text-gray-500 dark:text-gray-400">
      {{ tCommon('common.noDataPeriod') }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import InflationLineChart from './InflationLineChart.vue'
import { detailedCalculatorState } from '@/state/detailedCalculatorState'
import { locale } from '@/state/localeState'
import { formatShortSpan, getMonthNames, pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tDetailed } from '@/i18n/detailed'
import {
  calculateCAGR,
  formatMonthLabel,
  formatYearMonth,
  getAnnualCPI,
  getAnnualMeta,
  getBreadcrumb,
  getDetailedAnnualSeries,
  getDetailedMonthlySeries,
  getMonthlyCPI,
  getNodeByCode,
  getParentBenchmarkCode,
  monthlyLoaded,
  monthlyLoading,
} from '@/services/detailedInflationService'
import type { McoicopLevel } from '@/types/detailedCpi'

const { granularity, selectedCode, year1, month1, year2, month2, value1 } =
  detailedCalculatorState

const meta = getAnnualMeta()
const activeNode = computed(() => getNodeByCode(selectedCode.value))
const activeNodeText = computed(() =>
  activeNode.value ? pickCategoryText(activeNode.value, locale.value) : null
)
const breadcrumb = computed(() => getBreadcrumb(selectedCode.value))

const getLevelShortLabel = (digits: McoicopLevel): string => {
  if (digits === 3) return tDetailed('detailed.levelShort3')
  if (digits === 4) return tDetailed('detailed.levelShort4')
  return tDetailed('detailed.levelShort5')
}

const breadcrumbText = computed(() => {
  const b = breadcrumb.value
  if (!b) return ''
  const parts = [
    `${b.division.code} ${pickCategoryText(b.division, locale.value).primary}`,
    `${b.group.code} ${pickCategoryText(b.group, locale.value).primary}`,
  ]
  if (b.classNode) parts.push(`${b.classNode.code} ${pickCategoryText(b.classNode, locale.value).primary}`)
  if (b.subclassNode) parts.push(`${b.subclassNode.code} ${pickCategoryText(b.subclassNode, locale.value).primary}`)
  return parts.join(' › ')
})

const ytdText = computed(() =>
  meta.ytdMonths < 12
    ? tCommon('common.ytdAvgDetailed', {
        month: getMonthNames(locale.value)[meta.ytdMonths - 1] ?? '',
      })
    : ''
)

const period1ShortLabel = computed(() =>
  granularity.value === 'm'
    ? formatMonthLabel(year1.value, month1.value, locale.value)
    : String(year1.value)
)

const period2ShortLabel = computed(() =>
  granularity.value === 'm'
    ? formatMonthLabel(year2.value, month2.value, locale.value)
    : String(year2.value)
)

const period1Subtext = computed(() =>
  granularity.value === 'y' && year1.value === meta.ytdYear ? ytdText.value : ''
)

const period2Subtext = computed(() =>
  granularity.value === 'y' && year2.value === meta.ytdYear ? ytdText.value : ''
)

const lookup = computed(() => {
  if (granularity.value === 'm') {
    return getMonthlyCPI(
      formatYearMonth(year1.value, month1.value),
      formatYearMonth(year2.value, month2.value),
      selectedCode.value
    )
  }
  return getAnnualCPI(year1.value, year2.value, selectedCode.value)
})

const chartPoints = computed(() => {
  if (granularity.value === 'm') {
    return getDetailedMonthlySeries(
      formatYearMonth(year1.value, month1.value),
      formatYearMonth(year2.value, month2.value),
      value1.value,
      selectedCode.value,
      locale.value
    )
  }
  return getDetailedAnnualSeries(
    year1.value,
    year2.value,
    value1.value,
    selectedCode.value
  )
})

const targetChartKey = computed<string | number>(() =>
  granularity.value === 'm'
    ? formatYearMonth(year2.value, month2.value)
    : year2.value
)

const spanYears = computed(() => {
  if (granularity.value === 'm') {
    const months = Math.abs(
      year2.value * 12 + month2.value - (year1.value * 12 + month1.value)
    )
    return months / 12
  }
  return Math.abs(year2.value - year1.value)
})

const shortSpanLabel = computed(() => {
  if (granularity.value === 'm') {
    const totalMonths = Math.abs(
      year2.value * 12 + month2.value - (year1.value * 12 + month1.value)
    )
    return formatShortSpan(totalMonths, {}, locale.value)
  }
  const yrs = Math.abs(year2.value - year1.value)
  return formatShortSpan(yrs * 12, { zeroText: locale.value === 'ms' ? '0 thn' : '0 yrs' }, locale.value)
})

const changePct = computed(() => {
  const { cpi1, cpi2 } = lookup.value
  if (cpi1 === undefined || cpi2 === undefined || cpi1 === 0) return 0
  return (cpi2 / cpi1 - 1) * 100
})

const cagr = computed(() => {
  const { cpi1, cpi2 } = lookup.value
  if (cpi1 === undefined || cpi2 === undefined) return null
  return calculateCAGR(cpi1, cpi2, spanYears.value)
})

const benchmark = computed(() => getParentBenchmarkCode(selectedCode.value, locale.value))

const benchmarkPrefix = computed(() =>
  locale.value === 'ms'
    ? `Penanda aras — ${benchmark.value.label}:`
    : `Benchmark — ${benchmark.value.label}:`
)
const benchmarkSuffix = computed(() =>
  locale.value === 'ms' ? 'bagi tempoh yang sama.' : 'over the same period.'
)

const benchmarkChangePct = computed(() => {
  const bCode = benchmark.value.code
  const res =
    granularity.value === 'm'
      ? getMonthlyCPI(
          formatYearMonth(year1.value, month1.value),
          formatYearMonth(year2.value, month2.value),
          bCode
        )
      : getAnnualCPI(year1.value, year2.value, bCode)

  if (res.cpi1 === undefined || res.cpi2 === undefined || res.cpi1 === 0) {
    return null
  }
  return (res.cpi2 / res.cpi1 - 1) * 100
})

const formatIndex = (val: number): string =>
  granularity.value === 'm' ? val.toFixed(1) : val.toFixed(2)

const formatSignedPct = (pct: number): string => {
  const sign = pct > 0 ? '+' : ''
  return `${sign}${pct.toFixed(2)}%`
}
</script>
