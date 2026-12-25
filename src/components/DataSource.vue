<template>
  <footer class="container mx-auto px-4 md:px-0 mt-28 pb-10">
    <div
      class="mx-auto"
      :class="route.name === 'advanced' ? 'max-w-screen-md' : 'max-w-screen-sm'"
    >
      <p class="text-sm font-semibold dark:text-gray-200">{{ tCommon('source.heading') }} </p>
      <ul class="text-sm list-disc list-inside space-y-1 mt-1 text-gray-700 dark:text-gray-300">
        <template v-if="route.name === 'detailed' || route.name === 'advanced'">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_3d" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpi3dLink') }}</a>
            {{ tCommon('source.cpi3dDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_4d" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpi4dLink') }}</a>
            {{ tCommon('source.cpi4dDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_5d" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpi5dLink') }}</a>
            {{ tCommon('source.cpi5dDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_headline" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiHeadlineLink') }}</a>
            {{ tCommon('source.cpiHeadlineDetailedDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://storage.dosm.gov.my/dictionaries/mcoicop.csv" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.mcoicopLink') }}</a>
            {{ tCommon('source.mcoicopDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pubLink') }}</a>
            {{ tCommon('source.pubDetailedDesc') }}
          </li>
          <template v-if="route.name === 'advanced'">
            <li>
              <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/pricecatcher" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pcTransLink') }}</a>
              {{ tCommon('source.pcTransDesc') }}
            </li>
            <li>
              <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/lookup_premise" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pcLookupLink') }}</a>
              {{ tCommon('source.pcLookupDesc') }}
            </li>
          </template>
        </template>
        <template v-else-if="inflationType === InflationType.General">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=MY" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.worldBankLink') }}</a>
            {{ tCommon('source.worldBankDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_annual" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiAnnualLink') }}</a>
            {{ tCommon('source.cpiAnnualGenDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pubLink') }}</a>
            {{ tCommon('source.pubGenDesc') }}
          </li>
        </template>
        <template v-else-if="inflationType === InflationType.CoreCPI">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_core" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiCoreLink') }}</a>
            {{ tCommon('source.cpiCoreDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pubLink') }}</a>
            {{ tCommon('source.pubCoreDesc') }}
          </li>
        </template>
        <template v-else-if="inflationType === InflationType.BigMac">
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://github.com/TheEconomist/big-mac-data" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.bigMacLink') }}</a>
            {{ tCommon('source.bigMacDesc') }}
          </li>
        </template>
        <template v-else>
          <li v-if="part === MalaysiaPart.Urban || part === MalaysiaPart.Rural">
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_strata" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiStrataLink') }}</a>
            {{ tCommon('source.cpiStrataDesc') }}
          </li>
          <li v-else-if="part === MalaysiaPart.LowIncome">
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_lowincome" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiLowIncomeLink') }}</a>
            {{ tCommon('source.cpiLowIncomeDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://data.gov.my/data-catalogue/cpi_headline" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiHeadlineLink') }}</a>
            {{ tCommon('source.cpiHeadlineSimpleDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_annual" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiAnnualLink') }}</a>
            {{ tCommon('source.cpiAnnualSimpleDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/data-catalogue/cpi_state" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.cpiStateLink') }}</a>
            {{ tCommon('source.cpiStateDesc') }}
          </li>
          <li>
            <a target="_blank" rel="noopener noreferrer" href="https://open.dosm.gov.my/publications?page=1&pub_type=cpi" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.pubLink') }}</a>
            {{ tCommon('source.pubSimpleDesc') }}
          </li>
        </template>
        <li>
          <a target="_blank" rel="noopener noreferrer"
            href="https://view.officeapps.live.com/op/view.aspx?src=https%3A%2F%2Finflation-calc.xkre.me%2Fdata%2FCpiDataset.xlsx" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.xlsxLink') }}</a>
          {{ tCommon('source.xlsxDesc') }}
        </li>
        <li>
          <a href="/agent.md" type="text/markdown" class="underline text-blue-600 dark:text-blue-400">{{ tCommon('source.agentLink') }}</a>
          {{ tCommon('source.agentDesc') }}
        </li>
      </ul>
      <p class="text-sm mt-3 text-gray-500 dark:text-gray-400">{{ tCommon('source.note') }}</p>
      <p class="text-sm mt-1 text-gray-500 dark:text-gray-400">{{ tCommon('source.disclaimer') }}</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { calculatorState } from '@/state/calculatorState'
import { tCommon } from '@/i18n/common'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'

const route = useRoute()
const { inflationType, part } = calculatorState
</script>
