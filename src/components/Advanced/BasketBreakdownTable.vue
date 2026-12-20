<template>
  <div
    v-if="rows.length > 0"
    class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 overflow-hidden"
  >
    <div
      class="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 flex flex-wrap items-center justify-between gap-2"
    >
      <div>
        <h3 class="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
          {{ tAdvanced('table.heading') }}
        </h3>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {{ tAdvanced('table.subtitle', { p1: period1Label, p2: period2Label }) }}
        </p>
      </div>
      <div class="flex items-center gap-1 text-xs">
        <span class="text-gray-500 dark:text-gray-400">{{ tAdvanced('table.sortLabel') }}</span>
        <select
          v-model="sortBy"
          :aria-label="tAdvanced('table.sortAria')"
          class="rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-1 pl-2 pr-7 text-xs focus:border-blue-500 focus:outline-none focus:ring-blue-500"
        >
          <option value="contribution">{{ tAdvanced('table.sortContribution') }}</option>
          <option value="changePct">{{ tAdvanced('table.sortChangePct') }}</option>
          <option value="share">{{ tAdvanced('table.sortShare') }}</option>
          <option value="value2">{{ tAdvanced('table.sortValue2') }}</option>
          <option value="order">{{ tAdvanced('table.sortOrder') }}</option>
        </select>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr class="border-b border-gray-200 dark:border-gray-700 text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-gray-50/40 dark:bg-gray-900/30">
            <th class="py-2.5 pl-4 pr-3 font-semibold">{{ tAdvanced('table.colCategory') }}</th>
            <th class="py-2.5 px-2 text-right font-semibold">{{ tAdvanced('table.colShare') }}</th>
            <th class="py-2.5 px-2 text-right font-semibold whitespace-nowrap">{{ period1Label }}</th>
            <th class="py-2.5 px-2 text-right font-semibold whitespace-nowrap">{{ period2Label }}</th>
            <th class="py-2.5 px-2 text-right font-semibold">{{ tAdvanced('table.colChange') }}</th>
            <th class="py-2.5 pl-2 pr-4 text-right font-semibold whitespace-nowrap">{{ tAdvanced('table.colDriver') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 dark:divide-gray-700/70">
          <tr
            v-for="row in sortedRows"
            :key="row.category.code"
            class="hover:bg-gray-50/70 dark:hover:bg-gray-800/60 transition-colors"
          >
            <td class="py-2.5 pl-4 pr-3 max-w-[240px]">
              <div class="flex items-start gap-2">
                <span
                  class="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                  :style="{ backgroundColor: colorByCode[row.category.code] ?? '#3B82F6' }"
                ></span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="font-mono text-[11px] font-semibold text-gray-500 dark:text-gray-400 shrink-0">
                      {{ row.category.code }}
                    </span>
                    <span class="font-medium text-gray-900 dark:text-gray-100 truncate">
                      {{ pickCategoryText(row.category, locale).primary }}
                    </span>
                  </div>
                  <div class="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums">
                    {{ tAdvanced('table.rowCpi', { cpi1: row.cpi1.toFixed(1), cpi2: row.cpi2.toFixed(1) }) }}
                  </div>
                </div>
              </div>
            </td>
            <td class="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300 whitespace-nowrap">
              {{ row.sharePct.toFixed(1) }}%
            </td>
            <td class="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300 whitespace-nowrap">
              RM {{ formatRm(row.value1) }}
            </td>
            <td class="py-2.5 px-2 text-right tabular-nums font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
              RM {{ formatRm(row.value2) }}
            </td>
            <td class="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
              <div
                class="font-medium"
                :class="
                  row.changePct >= 0
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                "
              >
                {{ formatSignedPct(row.changePct) }}
              </div>
              <div class="text-[11px] text-gray-500 dark:text-gray-400">
                {{ formatSignedRm(row.deltaRm) }}
              </div>
            </td>
            <td class="py-2.5 pl-2 pr-4 text-right tabular-nums whitespace-nowrap">
              <div
                class="font-semibold text-xs"
                :class="
                  row.contributionPp >= 0
                    ? 'text-gray-800 dark:text-gray-200'
                    : 'text-emerald-700 dark:text-emerald-400'
                "
              >
                {{ formatSignedPp(row.contributionPp, 1, locale) }}
              </div>
              <div class="mt-1 ml-auto w-14 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div
                  class="h-full rounded-full"
                  :class="row.contributionPp >= 0 ? 'bg-blue-500 dark:bg-blue-400' : 'bg-emerald-500 dark:bg-emerald-400'"
                  :style="{ width: `${contributionBarPct(row.contributionPp)}%` }"
                ></div>
              </div>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/60 font-semibold text-gray-900 dark:text-white">
            <td class="py-2.5 pl-4 pr-3">{{ tAdvanced('table.totalRow') }}</td>
            <td class="py-2.5 px-2 text-right tabular-nums">100.0%</td>
            <td class="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
              RM {{ formatRm(totalValue1) }}
            </td>
            <td class="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
              RM {{ formatRm(totalValue2) }}
            </td>
            <td
              class="py-2.5 px-2 text-right tabular-nums whitespace-nowrap"
              :class="
                totalChangePct >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              "
            >
              <div>{{ formatSignedPct(totalChangePct) }}</div>
              <div class="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                {{ formatSignedRm(totalValue2 - totalValue1) }}
              </div>
            </td>
            <td class="py-2.5 pl-2 pr-4 text-right tabular-nums whitespace-nowrap">
              {{ formatSignedPp(totalChangePct, 1, locale) }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatSignedPp, pickCategoryText } from '@/i18n'
import { tAdvanced } from '@/i18n/advanced'
import { locale } from '@/state/localeState'
import type { BasketBreakdownRow } from '@/types/advancedCpi'

const props = defineProps<{
  rows: BasketBreakdownRow[]
  colorByCode: Record<string, string>
  period1Label: string
  period2Label: string
  totalValue1: number
  totalValue2: number
  totalChangePct: number
}>()

const sortBy = ref<'contribution' | 'changePct' | 'share' | 'value2' | 'order'>('contribution')

const sortedRows = computed(() => {
  const list = [...props.rows]
  if (sortBy.value === 'order') return list
  if (sortBy.value === 'contribution') {
    return list.sort((a, b) => Math.abs(b.contributionPp) - Math.abs(a.contributionPp))
  }
  if (sortBy.value === 'changePct') {
    return list.sort((a, b) => b.changePct - a.changePct)
  }
  if (sortBy.value === 'share') {
    return list.sort((a, b) => b.share - a.share)
  }
  return list.sort((a, b) => b.value2 - a.value2)
})

const maxAbsContribution = computed(() => {
  const max = Math.max(...props.rows.map((r) => Math.abs(r.contributionPp)), 0.1)
  return max
})

const contributionBarPct = (pp: number): number =>
  Math.min(100, Math.max(4, (Math.abs(pp) / maxAbsContribution.value) * 100))

const formatRm = (val: number): string =>
  val.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const formatSignedRm = (val: number): string => {
  const sign = val >= 0 ? '+' : '-'
  return `${sign}RM ${formatRm(Math.abs(val))}`
}

const formatSignedPct = (val: number): string => {
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}%`
}
</script>
