<template>
  <div class="space-y-6">
    <!-- Quick Presets Bar -->
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {{ tAdvanced('basket.presetsHeading') }}
        </span>
        <button
          v-if="items.length > 0"
          type="button"
          @click="handleClearBasket"
          class="text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
        >
          {{ tAdvanced('basket.clearAll') }}
        </button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="preset in basketPresets"
          :key="preset.id"
          type="button"
          :title="preset.description"
          @click="handleApplyPreset(preset.id)"
          class="px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors"
          :class="
            activePresetId === preset.id
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-200 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-500 dark:hover:bg-blue-900/20'
          "
        >
          {{ preset.shortLabel }}
        </button>
      </div>
    </div>

    <!-- Mode Toggles Row: Period Granularity + Weight Input Mode -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-center justify-between sm:justify-start gap-3">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ tAdvanced('basket.period') }}</span>
        <div class="inline-flex rounded-md shadow-sm" role="group" :aria-label="tCommon('common.periodGranularityAria')">
          <button
            type="button"
            @click="setGranularity('y')"
            class="border py-1.5 px-3 text-xs sm:text-sm font-medium rounded-l-md transition-colors"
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
            class="-ml-px border py-1.5 px-3 text-xs sm:text-sm font-medium rounded-r-md transition-colors"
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

      <div class="flex items-center justify-between sm:justify-end gap-3">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ tAdvanced('basket.weights') }}</span>
        <div class="inline-flex rounded-md shadow-sm" role="group" :aria-label="tAdvanced('basket.weightInputModeAria')">
          <button
            type="button"
            @click="handleSetInputMode('weight')"
            class="border py-1.5 px-3 text-xs sm:text-sm font-medium rounded-l-md transition-colors"
            :class="
              inputMode === 'weight'
                ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:bg-blue-900/30'
            "
          >
            {{ tAdvanced('basket.modeTotalPct') }}
          </button>
          <button
            type="button"
            @click="handleSetInputMode('rm')"
            class="-ml-px border py-1.5 px-3 text-xs sm:text-sm font-medium rounded-r-md transition-colors"
            :class="
              inputMode === 'rm'
                ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:bg-blue-900/30'
            "
          >
            {{ tAdvanced('basket.modeRmPerCat') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Total Value & Start Period Inputs -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div>
        <label for="advanced-total-v1" class="block font-medium text-gray-700 dark:text-gray-300">
          {{ inputMode === 'weight' ? tAdvanced('basket.totalValueLabel') : tAdvanced('basket.totalValueSumLabel') }}
        </label>
        <div class="mt-2 flex rounded-md">
          <span
            class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium"
          >
            RM
          </span>
          <input
            v-if="inputMode === 'weight'"
            id="advanced-total-v1"
            v-model.number="totalValue1"
            type="number"
            min="0"
            step="any"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="3000"
          />
          <div
            v-else
            class="flex flex-1 items-center rounded-r-md border border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/70 px-3 text-gray-900 dark:text-gray-100 font-semibold tabular-nums h-12"
          >
            {{ formatRm(rawWeightSum) }}
          </div>
        </div>
      </div>

      <div>
        <label for="advanced-year1" class="block font-medium text-gray-700 dark:text-gray-300">
          {{ tAdvanced('basket.from') }}
        </label>
        <div v-if="granularity === 'y'" class="mt-2 flex rounded-md">
          <span
            class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-4 text-gray-700 dark:text-gray-200 font-medium"
          >
            {{ tCommon('common.year') }}
          </span>
          <input
            id="advanced-year1"
            v-model.lazy.number="year1"
            type="number"
            :min="validRange?.minYear ?? meta.minYear"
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
            id="advanced-year1"
            v-model.lazy.number="year1"
            type="number"
            :aria-label="tCommon('common.startYearAria')"
            :min="validRange?.minYear ?? meta.minYear"
            :max="meta.maxYear"
            class="block w-full flex-1 rounded-none rounded-r-md border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 h-12"
            placeholder="2015"
          />
        </div>
      </div>
    </div>

    <!-- Basket Categories Editor Card -->
    <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold text-gray-900 dark:text-white">
            {{ tAdvanced('basket.categoriesHeading', { n: items.length }) }}
          </h2>
          <p v-if="validRange" class="text-xs text-gray-500 dark:text-gray-400">
            {{ tAdvanced('basket.validRangeLabel') }}
            <span class="font-medium text-gray-700 dark:text-gray-300">{{ validRangeLabel }}</span>
          </p>
        </div>
        <div v-if="items.length > 0" class="flex items-center gap-1.5">
          <button
            v-if="inputMode === 'weight' && !isExactly100"
            type="button"
            @click="handleNormalize"
            class="px-2.5 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/70 dark:hover:bg-blue-900/60 transition-colors"
          >
            {{ tAdvanced('basket.normalize100') }}
          </button>
          <button
            type="button"
            @click="handleEqualize"
            class="px-2.5 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 dark:bg-gray-700/70 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
          >
            {{ tAdvanced('basket.equalSplit') }}
          </button>
        </div>
      </div>

      <!-- Unified 2D-5D Category Adder -->
      <basket-category-adder
        :existing-codes="existingCodes"
        @add="handleAddCategory"
        @focus-existing="handleFocusExisting"
      ></basket-category-adder>

      <!-- Empty State -->
      <div
        v-if="items.length === 0"
        class="rounded-md border border-dashed border-gray-300 dark:border-gray-700 py-8 px-4 text-center space-y-2"
      >
        <p class="text-sm font-medium text-gray-700 dark:text-gray-300">
          {{ tAdvanced('basket.emptyTitle') }}
        </p>
        <p class="text-xs text-gray-500 dark:text-gray-400">
          {{ tAdvanced('basket.emptySub') }}
        </p>
      </div>

      <!-- Basket Item Rows -->
      <ul v-else class="divide-y divide-gray-100 dark:divide-gray-700/70">
        <li
          v-for="entry in enrichedItems"
          :key="entry.code"
          :id="`basket-row-${entry.code}`"
          class="py-3 first:pt-1 last:pb-1 transition-colors rounded px-1.5 -mx-1.5"
          :class="
            highlightedCode === entry.code
              ? 'bg-blue-50/90 dark:bg-blue-900/30'
              : ''
          "
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <!-- Category Identity -->
            <div class="flex items-start gap-2.5 min-w-0 flex-1">
              <span
                class="mt-1.5 h-2.5 w-2.5 rounded-full shrink-0"
                :style="{ backgroundColor: colorByCode[entry.code] ?? '#3B82F6' }"
              ></span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span
                    class="inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded"
                    :class="levelBadgeClass(entry.category.digits)"
                  >
                    {{ ADVANCED_LEVEL_SHORT[entry.category.digits] }}
                  </span>
                  <span class="font-mono text-xs font-semibold text-gray-600 dark:text-gray-400">
                    {{ entry.code }}
                  </span>
                  <span class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {{ catText(entry.category).primary }}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  <span v-if="catText(entry.category).hasDistinctSecondary" class="truncate">
                    {{ catText(entry.category).secondary }}
                  </span>
                  <span
                    v-if="entry.category.minYear > 2010"
                    class="text-[11px] font-medium px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70"
                  >
                    {{ tAdvanced('basket.fromYear', { year: entry.category.minYear }) }}
                  </span>
                  <span
                    v-if="entry.overlapParents.length > 0"
                    :title="tAdvanced('basket.overlapTitle', { codes: entry.overlapParents.join(', ') })"
                    class="text-[11px] font-medium px-1.5 py-0.2 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70"
                  >
                    {{ tAdvanced('basket.overlapBadge', { codes: entry.overlapParents.join(', ') }) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Weight / RM Controls -->
            <div class="flex items-center justify-between sm:justify-end gap-2.5 pl-5 sm:pl-0 shrink-0">
              <input
                v-if="inputMode === 'weight'"
                type="range"
                min="0"
                max="100"
                step="0.5"
                :value="Math.min(100, entry.weight)"
                :aria-label="tAdvanced('basket.weightSliderAria', { name: catText(entry.category).primary })"
                @input="onWeightChange(entry.code, ($event.target as HTMLInputElement).value)"
                class="hidden sm:block w-20 accent-blue-600 dark:accent-blue-400 cursor-pointer"
              />

              <div class="flex items-center rounded-md">
                <span
                  v-if="inputMode === 'rm'"
                  class="inline-flex items-center rounded-l-md border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-2 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300"
                >
                  RM
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  :value="entry.weight"
                  :aria-label="
                    inputMode === 'rm'
                      ? tAdvanced('basket.rmInputAria', { name: catText(entry.category).primary })
                      : tAdvanced('basket.weightInputAria', { name: catText(entry.category).primary })
                  "
                  @input="onWeightChange(entry.code, ($event.target as HTMLInputElement).value)"
                  class="w-20 sm:w-24 py-1.5 px-2 text-right text-sm tabular-nums border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400"
                  :class="inputMode === 'rm' ? 'rounded-r-md' : 'rounded-l-md'"
                />
                <span
                  v-if="inputMode === 'weight'"
                  class="inline-flex items-center rounded-r-md border border-l-0 border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60 px-2 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300"
                >
                  %
                </span>
              </div>

              <!-- Live Computed Equivalent Allocation -->
              <div class="w-20 text-right tabular-nums leading-tight">
                <div class="text-xs font-medium text-gray-700 dark:text-gray-200">
                  {{ entry.sharePct.toFixed(1) }}%
                </div>
                <div class="text-[11px] text-gray-400 dark:text-gray-500">
                  RM {{ formatRmCompact(entry.allocatedV1) }}
                </div>
              </div>

              <!-- Remove Button -->
              <button
                type="button"
                :aria-label="tAdvanced('basket.removeAria', { name: catText(entry.category).primary })"
                :title="tAdvanced('basket.removeTitle')"
                @click="handleRemoveCategory(entry.code)"
                class="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:text-gray-500 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        </li>
      </ul>

      <!-- Basket Sum Status Footer -->
      <div
        v-if="items.length > 0"
        class="pt-3 border-t border-gray-100 dark:border-gray-700/70 flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <div v-if="inputMode === 'weight'" class="flex items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 font-medium tabular-nums"
            :class="
              rawWeightSum <= 0
                ? 'text-red-600 dark:text-red-400'
                : isExactly100
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
            "
          >
            <span>{{ tAdvanced('basket.totalWeight', { sum: rawWeightSum.toFixed(1) }) }}</span>
            <span v-if="rawWeightSum > 0 && !isExactly100" class="font-normal">
              {{ tAdvanced('basket.autoNormalized') }}
            </span>
            <span v-else-if="rawWeightSum <= 0" class="font-normal">
              {{ tAdvanced('basket.enterPositive') }}
            </span>
          </span>
        </div>
        <div v-else class="font-medium text-gray-700 dark:text-gray-300 tabular-nums">
          {{ tAdvanced('basket.totalInitialSpend', { sum: formatRm(rawWeightSum) }) }}
        </div>

        <span class="text-gray-400 dark:text-gray-500">
          {{ tAdvanced('basket.laspeyresFooter') }}
        </span>
      </div>
    </div>

    <!-- Out-of-Range Recovery Notice -->
    <div
      v-if="outOfRangeInfo"
      class="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 rounded-md p-3.5 text-sm text-amber-800 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
    >
      <span>{{ outOfRangeInfo.message }}</span>
      <button
        type="button"
        @click="outOfRangeInfo.action()"
        class="shrink-0 self-start sm:self-auto px-3 py-1.5 rounded bg-amber-100 dark:bg-amber-900/60 hover:bg-amber-200 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-100 font-medium text-xs border border-amber-300 dark:border-amber-700 transition-colors"
      >
        {{ outOfRangeInfo.buttonLabel }}
      </button>
    </div>

    <!-- Hero Result Card -->
    <div class="border border-gray-300 dark:border-gray-700 dark:bg-gray-800/50 rounded-md overflow-hidden">
      <div class="p-5 text-center space-y-4">
        <p class="text-blue-500 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">
          {{ tAdvanced('basket.heroEquivalent') }}
        </p>

        <div class="flex justify-center items-baseline space-x-1.5 dark:text-white">
          <p v-if="calcResult.valid" class="text-lg">RM</p>
          <h2
            class="font-medium tabular-nums"
            :class="calcResult.valid ? 'text-4xl sm:text-5xl' : 'text-2xl text-gray-500 dark:text-gray-400'"
          >
            {{ headlineDisplay }}
          </h2>
        </div>

        <div v-if="calcResult.reason === 'monthly-error'">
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
            :min="validRange?.minYear ?? meta.minYear"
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

      <!-- KPI Summary Strip -->
      <div
        v-if="calcResult.valid"
        class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 dark:divide-gray-700 border-t border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 text-left"
      >
        <div class="p-3.5">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ tAdvanced('basket.kpiPersonalInflation') }}</p>
          <p
            class="mt-1 text-lg font-semibold tabular-nums"
            :class="
              calcResult.totalChangePct >= 0
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-emerald-700 dark:text-emerald-400'
            "
          >
            {{ formatSignedPct(calcResult.totalChangePct) }}
          </p>
          <p class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            <template v-if="calcResult.cagr !== null">
              {{ formatSignedPct(calcResult.cagr) }} {{ tCommon('common.perYear') }} · {{ spanLabel }}
            </template>
            <template v-else>{{ spanLabel }}</template>
          </p>
        </div>

        <div class="p-3.5">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ tAdvanced('basket.kpiCostDiff') }}</p>
          <p class="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
            {{ formatSignedRm(calcResult.totalDeltaRm) }}
          </p>
          <p class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
            {{ tAdvanced('basket.basketIndex', { val: calcResult.rebasedIndex2.toFixed(1) }) }}
          </p>
        </div>

        <div class="p-3.5">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ tAdvanced('basket.kpiVsOverall') }}</p>
          <template v-if="calcResult.overallChangePct !== null && calcResult.spreadVsOverallPp !== null">
            <p
              class="mt-1 text-lg font-semibold tabular-nums"
              :class="
                calcResult.spreadVsOverallPp > 0.05
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              "
            >
              {{ formatSignedPp(calcResult.spreadVsOverallPp, 2, locale) }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              {{
                tAdvanced('basket.officialSummary', {
                  pct: formatSignedPct(calcResult.overallChangePct),
                  val: formatRm(calcResult.overallValue2 ?? 0),
                })
              }}
            </p>
          </template>
          <p v-else class="mt-1 text-sm text-gray-400 dark:text-gray-500">—</p>
        </div>
      </div>
    </div>

    <!-- Interactive Value Progression Chart -->
    <basket-progression-chart
      v-if="calcResult.valid && calcResult.series.length > 0"
      :series="calcResult.series"
      :rows="calcResult.rows"
      :color-by-code="colorByCode"
      :target-key="targetChartKey"
      v-model:show-benchmark="showBenchmark"
      v-model:view-mode="chartView"
    ></basket-progression-chart>

    <!-- Per-Category Breakdown & Inflation Drivers Table -->
    <basket-breakdown-table
      v-if="calcResult.valid && calcResult.rows.length > 0"
      :rows="calcResult.rows"
      :color-by-code="colorByCode"
      :period1-label="period1ShortLabel"
      :period2-label="period2ShortLabel"
      :total-value1="calcResult.totalValue1"
      :total-value2="calcResult.totalValue2"
      :total-change-pct="calcResult.totalChangePct"
    ></basket-breakdown-table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BasketCategoryAdder from './BasketCategoryAdder.vue'
import BasketProgressionChart from './BasketProgressionChart.vue'
import BasketBreakdownTable from './BasketBreakdownTable.vue'
import { formatShortSpan, formatSignedPp, getMonthNames, pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tAdvanced } from '@/i18n/advanced'
import { locale } from '@/state/localeState'
import {
  addBasketCategory,
  advancedBasketState,
  applyBasketPreset,
  clearBasket,
  equalizeBasketWeights,
  normalizeBasketWeights,
  removeBasketCategory,
  setBasketInputMode,
  updateBasketItemWeight,
} from '@/state/advancedBasketState'
import {
  ADVANCED_LEVEL_SHORT,
  calculateBasketResult,
  detectBasketOverlaps,
  formatMonthLabel,
  formatYearMonth,
  formatYearMonthLabel,
  getAdvancedCategory,
  getAdvancedMeta,
  getBasketPresets,
  getBasketValidRange,
  getMaxMonthForYear,
  loadAdvancedMonthlyDatasets,
  parseYearMonth,
} from '@/services/advancedBasketService'
import { trackEvent } from '@/helpers/matomo'
import type {
  AdvancedCategory,
  AdvancedCategoryLevel,
  AdvancedGranularity,
  WeightInputMode,
} from '@/types/advancedCpi'

const CATEGORY_PALETTE = [
  '#2563EB', // blue-600
  '#7C3AED', // violet-600
  '#059669', // emerald-600
  '#D97706', // amber-600
  '#E11D48', // rose-600
  '#0891B2', // cyan-600
  '#4F46E5', // indigo-600
  '#EA580C', // orange-600
  '#0D9488', // teal-600
  '#DB2777', // pink-600
  '#65A30D', // lime-600
  '#9333EA', // purple-600
]

const {
  granularity,
  inputMode,
  totalValue1,
  year1,
  month1,
  year2,
  month2,
  items,
  activePresetId,
  showBenchmark,
  chartView,
} = advancedBasketState

const meta = getAdvancedMeta()
const monthNames = computed(() => getMonthNames(locale.value))
const basketPresets = computed(() => getBasketPresets(locale.value))
const highlightedCode = ref<string | null>(null)
let highlightTimer: number | null = null

const catText = (cat: AdvancedCategory) => pickCategoryText(cat, locale.value)

const existingCodes = computed(() => items.value.map((i) => i.code))
const validRange = computed(() => getBasketValidRange(items.value))
const overlapMap = computed(() => detectBasketOverlaps(existingCodes.value))

const maxMonthForYear1 = computed(() => getMaxMonthForYear(year1.value))
const maxMonthForYear2 = computed(() => getMaxMonthForYear(year2.value))

watch(year1, (newYear) => {
  if (!Number.isInteger(newYear)) return
  const maxM = getMaxMonthForYear(newYear)
  if (month1.value > maxM) month1.value = maxM
})

watch(year2, (newYear) => {
  if (!Number.isInteger(newYear)) return
  const maxM = getMaxMonthForYear(newYear)
  if (month2.value > maxM) month2.value = maxM
})

const rawWeightSum = computed(() =>
  items.value.reduce(
    (acc, it) => acc + (Number.isFinite(it.weight) && it.weight > 0 ? it.weight : 0),
    0
  )
)

const isExactly100 = computed(() => Math.abs(rawWeightSum.value - 100) < 0.05)

const colorByCode = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {}
  items.value.forEach((item, idx) => {
    map[item.code] = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length]
  })
  return map
})

const enrichedItems = computed(() => {
  const sum = rawWeightSum.value
  const effectiveTotal =
    inputMode.value === 'rm'
      ? sum
      : Number.isFinite(totalValue1.value) && totalValue1.value >= 0
        ? totalValue1.value
        : 0

  return items.value
    .map((item) => {
      const cat = getAdvancedCategory(item.code)
      if (!cat) return null
      const safeW = Number.isFinite(item.weight) && item.weight > 0 ? item.weight : 0
      const share = sum > 0 ? safeW / sum : 0
      return {
        code: item.code,
        weight: item.weight,
        category: cat,
        sharePct: share * 100,
        allocatedV1: inputMode.value === 'rm' ? safeW : effectiveTotal * share,
        overlapParents: overlapMap.value.get(item.code) ?? [],
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
})

const validRangeLabel = computed(() => {
  const r = validRange.value
  if (!r) return ''
  if (granularity.value === 'm') {
    return `${formatYearMonthLabel(r.minMonth, locale.value)} – ${formatYearMonthLabel(r.maxMonth, locale.value)}`
  }
  const ytd =
    r.maxYear === meta.ytdYear && meta.ytdMonths < 12
      ? ` ${tCommon('common.ytdSuffix', { month: monthNames.value[meta.ytdMonths - 1] ?? '' })}`
      : ''
  return `${r.minYear} – ${r.maxYear}${ytd}`
})

const calcResult = computed(() =>
  calculateBasketResult({
    items: items.value,
    inputMode: inputMode.value,
    totalValue1: totalValue1.value,
    granularity: granularity.value,
    year1: year1.value,
    month1: month1.value,
    year2: year2.value,
    month2: month2.value,
    locale: locale.value,
  })
)

const headlineDisplay = computed(() => {
  if (calcResult.value.valid) return formatRm(calcResult.value.totalValue2)
  if (calcResult.value.reason === 'loading-monthly') return tCommon('common.loadingMonthly')
  if (calcResult.value.reason === 'monthly-error') return tCommon('common.failedLoadMonthly')
  if (calcResult.value.reason === 'empty') return tAdvanced('basket.reasonEmpty')
  if (calcResult.value.reason === 'zero-weight') return tAdvanced('basket.reasonZeroWeight')
  return tCommon('common.noData')
})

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

const targetChartKey = computed<string | number>(() =>
  granularity.value === 'm'
    ? formatYearMonth(year2.value, month2.value)
    : year2.value
)

const spanLabel = computed(() => {
  if (granularity.value === 'm') {
    const months = Math.abs((year2.value - year1.value) * 12 + (month2.value - month1.value))
    return formatShortSpan(
      months,
      { zeroText: tCommon('common.sameMonth'), fullUnderYear: true },
      locale.value
    )
  }
  const diff = Math.abs(year2.value - year1.value)
  return formatShortSpan(
    diff * 12,
    { zeroText: tCommon('common.sameYear') },
    locale.value
  )
})

const outOfRangeInfo = computed(() => {
  if (calcResult.value.reason !== 'out-of-range' || !validRange.value) return null
  const r = validRange.value

  if (granularity.value === 'y') {
    const lim = r.limitingMinYearCategory
    const limText = lim
      ? tAdvanced('basket.limitedBy', {
          code: lim.code,
          name: catText(lim).primary,
        })
      : ''
    return {
      message: tAdvanced('basket.outOfRangeYearly', {
        range: `${r.minYear} – ${r.maxYear}`,
        lim: limText,
      }),
      buttonLabel: tAdvanced('basket.clampRange'),
      action: () => {
        if (!Number.isInteger(year1.value) || year1.value < r.minYear) year1.value = r.minYear
        else if (year1.value > r.maxYear) year1.value = r.maxYear
        if (!Number.isInteger(year2.value) || year2.value < r.minYear) year2.value = r.minYear
        else if (year2.value > r.maxYear) year2.value = r.maxYear
      },
    }
  }

  const lim = r.limitingMinMonthCategory
  const limText = lim
    ? tAdvanced('basket.limitedBy', {
        code: lim.code,
        name: catText(lim).primary,
      })
    : ''
  const minP = parseYearMonth(r.minMonth)
  const maxP = parseYearMonth(r.maxMonth)
  const ym1 = Number.isInteger(year1.value) ? formatYearMonth(year1.value, month1.value) : ''
  const ym2 = Number.isInteger(year2.value) ? formatYearMonth(year2.value, month2.value) : ''

  return {
    message: tAdvanced('basket.outOfRangeMonthly', {
      range: `${formatYearMonthLabel(r.minMonth, locale.value)} – ${formatYearMonthLabel(r.maxMonth, locale.value)}`,
      lim: limText,
    }),
    buttonLabel: tAdvanced('basket.clampRange'),
    action: () => {
      if (!ym1 || ym1 < r.minMonth) {
        year1.value = minP.year
        month1.value = minP.month
      } else if (ym1 > r.maxMonth) {
        year1.value = maxP.year
        month1.value = maxP.month
      }
      if (!ym2 || ym2 < r.minMonth) {
        year2.value = minP.year
        month2.value = minP.month
      } else if (ym2 > r.maxMonth) {
        year2.value = maxP.year
        month2.value = maxP.month
      }
    },
  }
})

const levelBadgeClass = (digits: AdvancedCategoryLevel): string => {
  if (digits === 2) {
    return 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-700/70'
  }
  if (digits === 3) {
    return 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/70'
  }
  if (digits === 4) {
    return 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700/70'
  }
  return 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700/70'
}

const flashRow = (code: string) => {
  highlightedCode.value = code
  if (highlightTimer !== null) window.clearTimeout(highlightTimer)
  highlightTimer = window.setTimeout(() => {
    highlightedCode.value = null
  }, 1400)
}

const handleAddCategory = (code: string) => {
  const res = addBasketCategory(code)
  if (res === 'added') {
    flashRow(code)
    trackEvent('AdvancedCalculator', 'Add Category', code)
  }
}

const handleFocusExisting = (code: string) => {
  flashRow(code)
  const el = document.getElementById(`basket-row-${code}`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

const handleRemoveCategory = (code: string) => {
  removeBasketCategory(code)
  trackEvent('AdvancedCalculator', 'Remove Category', code)
}

const onWeightChange = (code: string, raw: string) => {
  const parsed = Number(raw)
  updateBasketItemWeight(code, Number.isFinite(parsed) && parsed >= 0 ? parsed : 0)
}

const handleNormalize = () => {
  normalizeBasketWeights()
  trackEvent('AdvancedCalculator', 'Normalize Weights')
}

const handleEqualize = () => {
  equalizeBasketWeights()
  trackEvent('AdvancedCalculator', 'Equalize Weights')
}

const handleSetInputMode = (mode: WeightInputMode) => {
  setBasketInputMode(mode)
  trackEvent('AdvancedCalculator', 'Switch Weight Mode', mode)
}

const handleApplyPreset = (presetId: string) => {
  applyBasketPreset(presetId)
  trackEvent('AdvancedCalculator', 'Apply Preset', presetId)
}

const handleClearBasket = () => {
  clearBasket()
  trackEvent('AdvancedCalculator', 'Clear Basket')
}

const setGranularity = (mode: AdvancedGranularity) => {
  if (granularity.value === mode) return
  granularity.value = mode
  if (mode === 'm') {
    month1.value = Math.max(1, Math.min(month1.value, getMaxMonthForYear(year1.value)))
    month2.value = Math.max(1, Math.min(month2.value, getMaxMonthForYear(year2.value)))
    loadAdvancedMonthlyDatasets().catch(() => {
      // Handled reactively in UI
    })
  }
  trackEvent('AdvancedCalculator', 'Switch Granularity', mode === 'm' ? 'Monthly' : 'Yearly')
}

const retryMonthlyLoad = () => {
  loadAdvancedMonthlyDatasets().catch(() => {
    // Handled reactively in UI
  })
}

const formatRm = (val: number): string =>
  val.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const formatRmCompact = (val: number): string =>
  val >= 1000
    ? val.toLocaleString('en-MY', { maximumFractionDigits: 0 })
    : val.toLocaleString('en-MY', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

const formatSignedRm = (val: number): string => {
  const sign = val >= 0 ? '+' : '-'
  return `${sign}RM ${formatRm(Math.abs(val))}`
}

const formatSignedPct = (val: number): string => {
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}%`
}
</script>
