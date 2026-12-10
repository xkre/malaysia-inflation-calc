<template>
  <footer class="container mx-auto px-4 md:px-0 mt-28 pb-10">
    <div
      class="mx-auto"
      :class="route.name === 'advanced' ? 'max-w-screen-md' : 'max-w-screen-sm'"
    >
      <p class="text-sm font-semibold dark:text-gray-200">Data sources: </p>
      <ul class="text-sm list-disc list-inside space-y-1 mt-1 text-gray-700 dark:text-gray-300">
        <template v-if="route.name === 'detailed' || route.name === 'advanced'">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_3d" class="underline text-blue-600 dark:text-blue-400">CPI by 3-Digit Group (cpi_3d) | data.gov.my</a>
            — 47 groups (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_4d" class="underline text-blue-600 dark:text-blue-400">CPI by 4-Digit Class (cpi_4d) | data.gov.my</a>
            — 101 classes (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_5d" class="underline text-blue-600 dark:text-blue-400">CPI by 5-Digit Subclass (cpi_5d) | data.gov.my</a>
            — 181 subclasses (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_headline" class="underline text-blue-600 dark:text-blue-400">Monthly CPI by Division (cpi_headline) | data.gov.my</a>
            — National Overall benchmark (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://storage.dosm.gov.my/dictionaries/mcoicop.csv" class="underline text-blue-600 dark:text-blue-400">MCOICOP 2018 Classification Dictionary | OpenDOSM</a>
            — 343 categories (EN / BM)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">Consumer Price Index Publications | OpenDOSM</a>
            — Official monthly press releases &amp; bulletins
          </li>
          <template v-if="route.name === 'advanced'">
            <li>
              <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/pricecatcher" class="underline text-blue-600 dark:text-blue-400">PriceCatcher: Transactional Records | OpenDOSM &amp; KPDN</a>
              — Monthly pre-aggregated retail prices by premise &amp; item (2022 - 2026)
            </li>
            <li>
              <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/lookup_premise" class="underline text-blue-600 dark:text-blue-400">PriceCatcher Premise &amp; Item Lookups | OpenDOSM</a>
              — Surveyed Malaysian retail premises and item catalog
            </li>
          </template>
        </template>
        <template v-else-if="inflationType === InflationType.General">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=MY" class="underline text-blue-600 dark:text-blue-400">data.worldbank.org</a>
            (1960 - 2025)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_annual" class="underline text-blue-600 dark:text-blue-400">Annual CPI by Division (2-digit) | OpenDOSM</a>
            (1960 - 2025)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">Consumer Price Index Publications | OpenDOSM</a>
            (Official reports &amp; bulletins)
          </li>
        </template>
        <template v-else-if="inflationType === InflationType.CoreCPI">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_core" class="underline text-blue-600 dark:text-blue-400">Monthly Core CPI by Division (cpi_core) | data.gov.my</a>
            — National Core CPI excluding volatile fresh food &amp; administered prices (2018 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">Consumer Price Index Publications | OpenDOSM</a>
            — Official monthly press releases &amp; Core CPI tables
          </li>
        </template>
        <template v-else-if="inflationType === InflationType.BigMac">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://github.com/TheEconomist/big-mac-data" class="underline text-blue-600 dark:text-blue-400">The Economist — Big Mac Index (GitHub)</a>
            — Malaysia mid-year / July prices (2000 - 2026)
          </li>
        </template>
        <template v-else>
          <li v-if="part === MalaysiaPart.Urban || part === MalaysiaPart.Rural">
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_strata" class="underline text-blue-600 dark:text-blue-400">Monthly CPI by Strata &amp; Division (cpi_strata) | data.gov.my</a>
            — Urban (Bandar) &amp; Rural (Luar Bandar) across 13 divisions (2010 - 2026)
          </li>
          <li v-else-if="part === MalaysiaPart.LowIncome">
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_lowincome" class="underline text-blue-600 dark:text-blue-400">Monthly CPI for Low-Income Households (cpi_lowincome) | data.gov.my</a>
            — Households earning &lt; RM 3,000/month across 13 divisions (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_headline" class="underline text-blue-600 dark:text-blue-400">Monthly CPI by Division (cpi_headline) | data.gov.my</a>
            — National Monthly Headline CPI &amp; 13 COICOP divisions (1980 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_annual" class="underline text-blue-600 dark:text-blue-400">Annual CPI by Division (2-digit) | OpenDOSM</a>
            — National Headline &amp; 13 COICOP categories (1960 - 2025)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_state" class="underline text-blue-600 dark:text-blue-400">Monthly CPI by State &amp; Division (2-digit) | OpenDOSM</a>
            — 16 Malaysian States &amp; Federal Territories (2010 - 2026)
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">Consumer Price Index Publications | OpenDOSM</a>
            — Official monthly press releases, bulletins &amp; annual summaries
          </li>
        </template>
        <li>
          <a target="_blank" rel="noopener noreferrer"
            href="https://view.officeapps.live.com/op/view.aspx?src=https%3A%2F%2Finflation-calc.xkre.me%2Fdata%2FCpiDataset.xlsx" class="underline text-blue-600 dark:text-blue-400">Downloadable CpiDataset.xlsx</a>
          — Compiled 16-sheet Excel workbook containing all datasets used in this calculator (General Inflation, National Annual &amp; Monthly, Regional, 16-State, Strata, Low-Income, Core CPI, 329 Detailed MCOICOP series, and Big Mac Index)
        </li>
      </ul>
      <p class="text-sm mt-3 text-gray-500 dark:text-gray-400">Note: Official Consumer Price Index (CPI) datasets published by the Department of Statistics Malaysia (DOSM / Jabatan Perangkaan Malaysia).</p>
      <p class="text-sm mt-1 text-gray-500 dark:text-gray-400">Disclaimer: This is not financial advice. Data are provided for consumer purchasing power reference.</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { calculatorState } from '@/state/calculatorState'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'

const route = useRoute()
const { inflationType, part } = calculatorState
</script>
