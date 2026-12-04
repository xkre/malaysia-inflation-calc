<template>
  <section aria-label="About and Frequently Asked Questions" class="mt-10">
    <details
      class="group rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800/40 transition-colors"
    >
      <summary
        class="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/70 rounded-md select-none"
      >
        <span>About &amp; Frequently Asked Questions</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-4 w-4 text-gray-500 dark:text-gray-400 transition-transform duration-200 group-open:rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div class="border-t border-gray-200 dark:border-gray-700 px-4 py-5 sm:px-5 space-y-6 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
        <div>
          <h2 class="text-base font-semibold text-gray-900 dark:text-white mb-2">
            Quick Reference: Equivalent Value of RM100 in {{ latestYear }}
          </h2>
          <p class="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Shows how much RM100 from a past year is equivalent to in {{ latestYear }}, based on official DOSM National Overall CPI (base 2010 = 100). Click any row to load it in the calculator.
          </p>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                  <th class="py-2 pr-3 font-medium">From Year</th>
                  <th class="py-2 pr-3 font-medium">Equivalent in {{ latestYear }}</th>
                  <th class="py-2 pr-3 font-medium">Cumulative</th>
                  <th class="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                <tr v-for="row in benchmarks" :key="row.year">
                  <td class="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100">{{ row.year }}</td>
                  <td class="py-2 pr-3 tabular-nums">RM {{ row.equivalent }}</td>
                  <td class="py-2 pr-3 tabular-nums text-gray-600 dark:text-gray-400">+{{ row.changePct }}%</td>
                  <td class="py-2 text-right">
                    <a
                      :href="`/?v1=100&y1=${row.year}&y2=${latestYear}&i=${InflationType.TotalCPI}&p=${MalaysiaPart.Malaysia}`"
                      @click.prevent="applyBenchmark(row.year)"
                      class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Calculate
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="space-y-4">
          <div>
            <h3 class="font-semibold text-gray-900 dark:text-white">
              How is Malaysian inflation calculated?
            </h3>
            <p class="mt-1">
              For Consumer Price Index (CPI / Indeks Harga Pengguna, base 2010 = 100) and Big Mac Index modes, equivalent purchasing power is calculated using the relative index ratio: Equivalent Value = Original Value × (CPI in Target Period / CPI in Starting Period). For General Headline Inflation (1960–2025), annual percentage inflation rates are compounded year by year.
            </p>
          </div>

          <div>
            <h3 class="font-semibold text-gray-900 dark:text-white">
              What is the difference between Simple, Detailed (329 categories), and the Big Mac Index?
            </h3>
            <p class="mt-1">
              The Simple calculator covers General Headline Inflation (1960–2025), Overall CPI and 13 COICOP 2018 divisions across Malaysia, 3 macro regions, and all 16 states &amp; federal territories, plus The Economist Big Mac Index (2000–2026). The
              <router-link :to="{ name: 'detailed' }" class="text-blue-600 dark:text-blue-400 underline">
                Detailed CPI calculator
              </router-link>
              drills down into all 329 granular MCOICOP 2018 categories (47 groups, 101 classes, and 181 subclasses) with both yearly and monthly granularity from 2010 to 2026.
            </p>
          </div>

          <div>
            <h3 class="font-semibold text-gray-900 dark:text-white">
              Why do some states or categories have different available years?
            </h3>
            <p class="mt-1">
              Historical coverage follows official Department of Statistics Malaysia (DOSM) releases: National Overall CPI begins in 1960, major expenditure divisions begin in 1980 or 2003, macro regional series start in 2000, and 16-state as well as 3-digit, 4-digit, and 5-digit MCOICOP datasets begin in 2010. In 2024, DOSM also adopted the COICOP 2018 standard, separating Insurance &amp; Financial Services into its own division.
            </p>
          </div>

          <div>
            <h3 class="font-semibold text-gray-900 dark:text-white">
              Where does the data come from and how often is it updated?
            </h3>
            <p class="mt-1">
              Official CPI datasets are sourced directly from OpenDOSM and the Department of Statistics Malaysia (Jabatan Perangkaan Malaysia) monthly and annual publications. Long-term headline inflation incorporates World Bank records, and Big Mac Index prices come from The Economist's official Malaysia releases. Datasets are updated as new DOSM monthly and annual releases are published.
            </p>
          </div>

          <div>
            <h3 class="font-semibold text-gray-900 dark:text-white">
              Apa itu Kalkulator Inflasi Malaysia dan Indeks Harga Pengguna (IHP)?
            </h3>
            <p class="mt-1">
              Kalkulator Inflasi Malaysia ini membantu anda mengira perubahan kuasa beli Ringgit Malaysia (RM / MYR) antara dua tempoh masa berdasarkan data rasmi Indeks Harga Pengguna (IHP / CPI) daripada Jabatan Perangkaan Malaysia (DOSM). Anda boleh membandingkan nilai duit dulu dan sekarang mengikut kategori perbelanjaan, 16 negeri serta wilayah persekutuan, atau 329 subkelas MCOICOP secara tahunan dan bulanan.
            </p>
          </div>
        </div>
      </div>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { cpiMalaysia } from '@/assets/data'
import { calculatorState } from '@/state/calculatorState'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'

const router = useRouter()
const { year1, year2, value1, inflationType, part } = calculatorState

const availableYears = Object.keys(cpiMalaysia)
  .map(Number)
  .filter((yr) => cpiMalaysia[yr]?.total !== undefined)
  .sort((a, b) => a - b)

const latestYear = availableYears[availableYears.length - 1]
const benchmarkYears = [1970, 1980, 1990, 2000, 2010, 2020]

const benchmarks = computed(() => {
  const latestCpi = cpiMalaysia[latestYear]?.total
  if (!latestCpi) return []

  return benchmarkYears
    .filter((yr) => cpiMalaysia[yr]?.total !== undefined && yr < latestYear)
    .map((yr) => {
      const startCpi = cpiMalaysia[yr].total!
      const ratio = latestCpi / startCpi
      return {
        year: yr,
        equivalent: (100 * ratio).toFixed(2),
        changePct: ((ratio - 1) * 100).toFixed(1),
      }
    })
})

const applyBenchmark = async (startYear: number) => {
  value1.value = 100
  year1.value = startYear
  year2.value = latestYear
  inflationType.value = InflationType.TotalCPI
  part.value = MalaysiaPart.Malaysia

  if (router.currentRoute.value.name !== 'simple') {
    await router.push({ name: 'simple' })
  }

  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>
