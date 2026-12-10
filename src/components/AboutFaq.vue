<template>
  <section
    :aria-label="seo.guideHeading"
    class="mt-10 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800/40 px-4 py-5 sm:px-6 space-y-6 text-sm leading-relaxed text-gray-700 dark:text-gray-300 transition-colors"
  >
    <div>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
        {{ seo.guideHeading }}
      </h2>
      <p class="mt-1 text-gray-600 dark:text-gray-400">
        {{ seo.guideIntro }}
      </p>
    </div>

    <!-- Simple route: RM100 Quick Reference Benchmark Table -->
    <div v-if="seo.key === 'simple'">
      <h3 class="text-base font-semibold text-gray-900 dark:text-white mb-2">
        Quick Reference: Equivalent Value of RM100 in {{ latestYear }}
      </h3>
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

    <!-- Detailed & Advanced routes: Route-specific feature highlights -->
    <div v-else-if="seo.highlights && seo.highlights.length > 0" class="grid gap-3 sm:grid-cols-3">
      <div
        v-for="item in seo.highlights"
        :key="item.title"
        class="rounded-md border border-gray-200 dark:border-gray-700/80 bg-gray-50/70 dark:bg-gray-900/30 p-3.5"
      >
        <h3 class="text-sm font-semibold text-gray-900 dark:text-white">
          {{ item.title }}
        </h3>
        <p class="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
          {{ item.description }}
        </p>
      </div>
    </div>

    <!-- Visible Route-Specific FAQs (1:1 parity with FAQPage JSON-LD) -->
    <div class="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-5">
      <h3 class="text-base font-semibold text-gray-900 dark:text-white">
        Frequently Asked Questions
      </h3>
      <div v-for="faq in seo.faqs" :key="faq.question">
        <h4 class="font-semibold text-gray-900 dark:text-white">
          {{ faq.question }}
        </h4>
        <p class="mt-1">
          {{ faq.answer }}
        </p>
      </div>
    </div>

    <!-- Internal cross-links across calculator modes -->
    <nav
      aria-label="Explore other calculator modes"
      class="border-t border-gray-200 dark:border-gray-700 pt-4 text-xs text-gray-600 dark:text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-1.5"
    >
      <span class="font-medium text-gray-700 dark:text-gray-300">Explore other tools:</span>
      <router-link
        v-if="seo.key !== 'simple'"
        :to="{ name: 'simple' }"
        class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
      >
        Simple CPI &amp; State Calculator (1960–2026)
      </router-link>
      <router-link
        v-if="seo.key !== 'detailed'"
        :to="{ name: 'detailed' }"
        class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
      >
        Detailed 329-Category MCOICOP Calculator
      </router-link>
      <router-link
        v-if="seo.key !== 'advanced'"
        :to="{ name: 'advanced' }"
        class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
      >
        Advanced Custom CPI Basket &amp; PriceCatcher Cart
      </router-link>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { cpiMalaysia } from '@/assets/data'
import { calculatorState } from '@/state/calculatorState'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'
import { getRouteSeoConfig } from '@/seo/routeSeoContent'

const route = useRoute()
const router = useRouter()
const { year1, year2, value1, inflationType, part } = calculatorState

const seo = computed(() => getRouteSeoConfig(route.name))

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
