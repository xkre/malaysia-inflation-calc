<template>
  <div class="space-y-6">
    <!-- Initial Lookups Loading -->
    <div
      v-if="lookupState.loading && !lookupState.loaded"
      class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-8 text-center space-y-2"
    >
      <p class="text-sm font-medium text-gray-700 dark:text-gray-200">
        Loading KPDN PriceCatcher premise &amp; item directory...
      </p>
      <p class="text-xs text-gray-500 dark:text-gray-400">
        Monthly pre-aggregated OpenDOSM price archive (2022 – 2026)
      </p>
    </div>

    <!-- Error State -->
    <div
      v-else-if="lookupState.error"
      class="rounded-md border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 p-5 text-center space-y-2.5"
    >
      <p class="text-sm font-medium text-red-800 dark:text-red-200">{{ lookupState.error }}</p>
      <button
        type="button"
        @click="retryInit"
        class="px-3 py-1.5 rounded-md text-xs font-medium bg-red-100 text-red-900 hover:bg-red-200 dark:bg-red-900/60 dark:text-red-100 dark:hover:bg-red-900 transition-colors"
      >
        Retry
      </button>
    </div>

    <!-- Main PriceCatcher Interface -->
    <template v-else-if="lookupState.loaded && meta">
      <!-- Main Category Switcher: Groceries vs Eateries -->
      <div
        class="grid grid-cols-2 gap-3"
        role="tablist"
        aria-label="PriceCatcher main category"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="selectedCategory === 'groceries'"
          @click="handleCategoryChange('groceries')"
          class="flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors"
          :class="
            selectedCategory === 'groceries'
              ? 'border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-900/30 shadow-sm'
              : 'border-gray-200 bg-white hover:border-blue-300 dark:border-gray-700 dark:bg-gray-800/40 dark:hover:border-blue-500/60'
          "
        >
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
            :class="
              selectedCategory === 'groceries'
                ? 'bg-blue-600 text-white dark:bg-blue-500'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
            "
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center justify-between gap-1">
              <span
                class="text-sm font-semibold"
                :class="
                  selectedCategory === 'groceries'
                    ? 'text-blue-700 dark:text-blue-200'
                    : 'text-gray-900 dark:text-gray-100'
                "
              >
                Groceries
              </span>
              <span
                class="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded"
                :class="
                  selectedCategory === 'groceries'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-200'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                "
              >
                {{ categoryStats.groceries.premiseCount.toLocaleString() }}
              </span>
            </div>
            <p class="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              Supermarkets, hypermarkets, markets &amp; sundry shops
            </p>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          :aria-selected="selectedCategory === 'eateries'"
          @click="handleCategoryChange('eateries')"
          class="flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors"
          :class="
            selectedCategory === 'eateries'
              ? 'border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-900/30 shadow-sm'
              : 'border-gray-200 bg-white hover:border-blue-300 dark:border-gray-700 dark:bg-gray-800/40 dark:hover:border-blue-500/60'
          "
        >
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
            :class="
              selectedCategory === 'eateries'
                ? 'bg-blue-600 text-white dark:bg-blue-500'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
            "
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"></path>
              <path d="M7 2v20"></path>
              <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"></path>
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center justify-between gap-1">
              <span
                class="text-sm font-semibold"
                :class="
                  selectedCategory === 'eateries'
                    ? 'text-blue-700 dark:text-blue-200'
                    : 'text-gray-900 dark:text-gray-100'
                "
              >
                Eateries
              </span>
              <span
                class="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded"
                :class="
                  selectedCategory === 'eateries'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-200'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                "
              >
                {{ categoryStats.eateries.premiseCount.toLocaleString() }}
              </span>
            </div>
            <p class="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              Restaurants, mamak, kopitiam, food courts &amp; medan selera
            </p>
          </div>
        </button>
      </div>

      <!-- 1. Premise Selection Card -->
      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold text-gray-900 dark:text-white">
              {{ selectedCategory === 'eateries' ? '1. Select Eatery' : '1. Select Grocery Premise' }}
            </h2>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              {{ activeCategoryStats.premiseCount.toLocaleString() }}
              {{ selectedCategory === 'eateries' ? 'surveyed eateries' : 'surveyed grocery premises' }}
              across {{ activeCategoryStats.districtCount }} districts ({{ formatYm(meta.minMonth) }} – {{ formatYm(meta.maxMonth) }})
            </p>
          </div>
          <span
            v-if="lookupState.loadingShardSlug"
            class="text-xs text-blue-600 dark:text-blue-400 font-medium"
          >
            Loading district prices...
          </span>
        </div>

        <!-- Quick Premise Search -->
        <div ref="premiseSearchRef" class="relative">
          <div class="relative">
            <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 dark:text-gray-500">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </span>
            <input
              v-model="premiseQuery"
              type="text"
              autocomplete="off"
              :placeholder="
                selectedCategory === 'eateries'
                  ? 'Quick search eateries (e.g. Nasi Kandar, Restoran, Medan Selera, Kopitiam, Foodcourt)...'
                  : 'Quick search grocery premise (e.g. AEON, Mydin, Lotus, TF Value Mart, Pasar Besar Ipoh)...'
              "
              @focus="premiseDropdownOpen = true"
              @input="premiseDropdownOpen = true"
              @keydown.escape="premiseDropdownOpen = false"
              class="block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 py-2 pl-9 pr-9 shadow-sm text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            />
            <button
              v-if="premiseQuery"
              type="button"
              aria-label="Clear premise search"
              @click="premiseQuery = ''; premiseDropdownOpen = false"
              class="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div
            v-if="premiseDropdownOpen && premiseQuery.trim().length > 0"
            class="absolute z-30 mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden"
          >
            <div v-if="premiseSearchResults.length === 0" class="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 space-y-1.5">
              <p>
                No matching {{ selectedCategory === 'eateries' ? 'eateries' : 'grocery premises' }} found.
              </p>
              <button
                v-if="otherCategorySearchCount > 0"
                type="button"
                @click="switchToOtherCategorySearch"
                class="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Found {{ otherCategorySearchCount }} {{ otherCategorySearchCount === 1 ? 'match' : 'matches' }} in
                {{ selectedCategory === 'eateries' ? 'Groceries' : 'Eateries' }} — Switch category
              </button>
            </div>
            <ul v-else class="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
              <li v-for="p in premiseSearchResults" :key="p.c">
                <button
                  type="button"
                  @click="pickPremiseFromSearch(p.c)"
                  class="w-full text-left px-3.5 py-2.5 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {{ p.n }}
                    </span>
                    <span class="shrink-0 text-[11px] font-medium px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                      {{ p.ic }} {{ selectedCategory === 'eateries' ? 'dishes' : 'items' }}
                    </span>
                  </div>
                  <p class="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                    {{ p.t }} · {{ p.d }}, {{ p.s }}
                  </p>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <!-- Cascading Location Filters -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label for="pc-state" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
              State
            </label>
            <select
              id="pc-state"
              :value="selectedState"
              @change="onStateChange"
              class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-1.5 px-2.5 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              <option v-for="st in states" :key="st" :value="st">{{ st }}</option>
            </select>
          </div>

          <div>
            <label for="pc-district" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
              District
            </label>
            <select
              id="pc-district"
              :value="selectedDistrict"
              @change="onDistrictChange"
              class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-1.5 px-2.5 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              <option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>

          <div>
            <label for="pc-type" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
              {{ selectedCategory === 'eateries' ? 'Eatery Type' : 'Store Type' }}
            </label>
            <select
              id="pc-type"
              v-model="selectedPremiseType"
              @change="onPremiseTypeChange"
              class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-1.5 px-2.5 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              <option value="all">
                {{ selectedCategory === 'eateries' ? 'All eatery types' : 'All store types' }} ({{ districtPremises.length }})
              </option>
              <option v-for="pt in premiseTypeOptions" :key="pt" :value="pt">
                {{ pt }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <label for="pc-premise" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
            {{ selectedCategory === 'eateries' ? 'Eatery' : 'Premise' }} ({{ filteredPremises.length }})
          </label>
          <select
            id="pc-premise"
            :value="selectedPremiseCode ?? ''"
            @change="onPremiseChange"
            class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
          >
            <option v-for="p in filteredPremises" :key="p.c" :value="p.c">
              {{ p.n }} ({{ p.t }} · {{ p.ic }} {{ selectedCategory === 'eateries' ? 'dishes' : 'items' }})
            </option>
          </select>
        </div>

        <!-- Active Premise Summary Banner -->
        <div
          v-if="activePremise"
          class="rounded-md bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 p-3 text-xs space-y-1"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-semibold text-sm text-gray-900 dark:text-gray-100">
              {{ activePremise.n }}
            </span>
            <span class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-700/70 font-medium">
              {{ activePremise.t }}
            </span>
          </div>
          <p v-if="activePremise.a" class="text-gray-500 dark:text-gray-400">
            {{ activePremise.a }}
          </p>
          <p class="text-gray-500 dark:text-gray-400">
            Surveyed months:
            <span class="font-medium text-gray-700 dark:text-gray-300">
              {{ formatYm(meta.dates[activePremise.fm]) }} – {{ formatYm(meta.dates[activePremise.lm]) }}
            </span>
            · {{ activePremise.ic }} tracked {{ selectedCategory === 'eateries' ? 'dishes & drinks' : 'items' }}
          </p>
        </div>

        <div
          v-if="lookupState.shardError"
          class="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 p-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2"
        >
          <span>{{ lookupState.shardError }}</span>
          <button
            type="button"
            @click="reloadCurrentShard"
            class="font-semibold underline shrink-0"
          >
            Retry
          </button>
        </div>
      </div>

      <!-- 2. Time Points & Fallback Mode -->
      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-4 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-gray-900 dark:text-white">
            2. Compare Monthly Basket Prices
          </h2>
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              @click="applyMonthPreset(12)"
              class="px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-400 transition-colors"
            >
              1 Yr
            </button>
            <button
              type="button"
              @click="applyMonthPreset(24)"
              class="px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-400 transition-colors"
            >
              2 Yrs
            </button>
            <button
              type="button"
              @click="applyMonthPreset(999)"
              class="px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-400 transition-colors"
            >
              Since {{ activePremise ? meta.dates[activePremise.fm].slice(0, 4) : '2022' }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="pc-ym1" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
              Starting Month (Baseline)
            </label>
            <select
              id="pc-ym1"
              v-model="ym1"
              class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              <option v-for="ym in reversedDates" :key="`1-${ym}`" :value="ym">
                {{ formatYm(ym) }}
              </option>
            </select>
          </div>

          <div>
            <label for="pc-ym2" class="block text-xs font-medium text-gray-600 dark:text-gray-400">
              Target Month
            </label>
            <select
              id="pc-ym2"
              v-model="ym2"
              class="mt-1 block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-2 px-3 text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              <option v-for="ym in reversedDates" :key="`2-${ym}`" :value="ym">
                {{ formatYm(ym) }}
              </option>
            </select>
          </div>
        </div>

        <label class="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
          <input
            v-model="allowFallback"
            type="checkbox"
            class="mt-0.5 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 dark:bg-gray-800 h-3.5 w-3.5"
          />
          <span>
            <strong class="font-medium text-gray-800 dark:text-gray-200">Smooth missing months &amp; area fallbacks:</strong>
            missing premise months are averaged across surrounding months up to 1 year (<span class="font-medium text-sky-700 dark:text-sky-300">Avg</span>). When checked, items still unavailable fall back to {{ activePremise?.d || 'district' }} median (<span class="font-medium text-amber-700 dark:text-amber-400">Dist.</span>), {{ activePremise?.s || 'state' }} average (<span class="font-medium text-red-700 dark:text-red-400">State</span>), and West/East Malaysia median (<span class="font-medium text-purple-700 dark:text-purple-300">Region</span>, carrying forward the last known regional median for items paused by KPDN such as Gardenia bread).
          </span>
        </label>
      </div>

      <!-- 3. Premise Item Picker & Cart Card -->
      <div class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-semibold text-gray-900 dark:text-white">
              {{
                selectedCategory === 'eateries'
                  ? `3. Your Meal Order (${cart.length} ${cart.length === 1 ? 'item' : 'items'})`
                  : `3. Your Grocery Cart (${cart.length} ${cart.length === 1 ? 'item' : 'items'})`
              }}
            </h2>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Showing {{ premiseCatalog.length }}
              {{ selectedCategory === 'eateries' ? 'cooked dishes & drinks' : 'items' }}
              observed at this {{ selectedCategory === 'eateries' ? 'eatery' : 'premise' }} (search in BM or English)
            </p>
          </div>
          <button
            v-if="cart.length > 0"
            type="button"
            @click="handleClearCart"
            class="text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
          >
            {{ selectedCategory === 'eateries' ? 'Clear order' : 'Clear cart' }}
          </button>
        </div>

        <!-- Preset Cart Pills -->
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
            {{ selectedCategory === 'eateries' ? 'Preset order:' : 'Preset cart:' }}
          </span>
          <button
            v-for="preset in PRICE_CATCHER_PRESETS"
            :key="preset.id"
            type="button"
            :title="selectedCategory === 'eateries' ? preset.eateryDescription : preset.description"
            @click="handleApplyCartPreset(preset.id)"
            class="px-2.5 py-1 rounded-md text-xs font-medium border transition-colors"
            :class="
              activeCartPresetId === preset.id
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                : 'border-gray-200 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-500 dark:hover:bg-blue-900/20'
            "
          >
            {{ preset.label }}
          </button>
        </div>

        <!-- Item Search Combobox -->
        <div ref="itemSearchRef" class="relative space-y-2">
          <div class="relative">
            <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 dark:text-gray-500">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </span>
            <input
              v-model="itemQuery"
              type="text"
              autocomplete="off"
              :placeholder="
                selectedCategory === 'eateries'
                  ? 'Add cooked dish or drink — e.g. Nasi Lemak, Roti Canai, Teh Tarik, Ayam Goreng, Mee...'
                  : 'Add grocery item — e.g. Ayam, Chicken, Telur, Egg, Minyak, Rice, Milo...'
              "
              @focus="itemDropdownOpen = true"
              @input="itemDropdownOpen = true"
              @keydown.escape="itemDropdownOpen = false"
              class="block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 dark:placeholder-gray-500 py-2 pl-9 pr-9 shadow-sm text-sm focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-blue-500 dark:focus:ring-blue-400"
            />
            <button
              v-if="itemQuery || itemDropdownOpen"
              type="button"
              aria-label="Clear item search"
              @click="itemQuery = ''; itemGroupFilter = 'all'; itemDropdownOpen = false"
              class="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <!-- Item Group Filter Pills -->
          <div v-if="itemGroups.length > 1" class="flex flex-wrap gap-1.5">
            <button
              type="button"
              @click="itemGroupFilter = 'all'; itemDropdownOpen = true"
              class="px-2.5 py-1 rounded-full text-xs font-medium border transition-colors"
              :class="
                itemGroupFilter === 'all'
                  ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              "
            >
              All ({{ premiseCatalog.length }})
            </button>
            <button
              v-for="grp in itemGroups"
              :key="grp.name"
              type="button"
              @click="itemGroupFilter = grp.name; itemDropdownOpen = true"
              class="px-2.5 py-1 rounded-full text-xs font-medium border transition-colors"
              :class="
                itemGroupFilter === grp.name
                  ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              "
            >
              {{ grp.name }} ({{ grp.count }})
            </button>
          </div>

          <!-- Item Dropdown -->
          <div
            v-if="itemDropdownOpen"
            class="absolute z-30 mt-1 w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden"
          >
            <div v-if="filteredCatalog.length === 0" class="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
              No matching items tracked at this premise.
            </div>
            <ul v-else class="max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
              <li v-for="entry in filteredCatalog" :key="entry.item.c">
                <button
                  type="button"
                  @click="handleAddItem(entry.item.c)"
                  class="w-full text-left px-3.5 py-2.5 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <span class="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {{ entry.item.n }}
                      </span>
                      <span class="ml-1.5 text-xs text-gray-500 dark:text-gray-400">
                        ({{ entry.item.u }})
                      </span>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      <span
                        v-if="entry.price2Rm !== null"
                        class="text-xs font-semibold tabular-nums text-gray-700 dark:text-gray-200"
                      >
                        RM {{ formatRm(entry.price2Rm) }}
                      </span>
                      <span
                        class="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        :class="
                          cartCodeSet.has(entry.item.c)
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                        "
                      >
                        {{ cartCodeSet.has(entry.item.c) ? '+1' : '+ Add' }}
                      </span>
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
                    <span>{{ entry.item.g }} › {{ entry.item.k }}</span>
                    <span
                      v-if="entry.inBoth"
                      class="text-emerald-700 dark:text-emerald-400 font-medium"
                    >
                      · Priced in both months
                    </span>
                    <span
                      v-else-if="entry.price2Rm !== null"
                      class="text-amber-600 dark:text-amber-400"
                    >
                      · Priced in {{ formatYm(ym2) }} only
                    </span>
                    <span v-else class="text-gray-400">
                      · Last RM {{ entry.latestPriceRm !== null ? formatRm(entry.latestPriceRm) : '—' }}
                    </span>
                  </div>
                </button>
              </li>
            </ul>
            <div class="bg-gray-50 dark:bg-gray-900/60 px-3.5 py-1.5 text-[11px] text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center">
              <span>Showing {{ filteredCatalog.length }} items</span>
              <button
                type="button"
                @click="itemDropdownOpen = false"
                class="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>

        <!-- Cart Empty State -->
        <div
          v-if="cart.length === 0"
          class="rounded-md border border-dashed border-gray-300 dark:border-gray-700 py-8 px-4 text-center space-y-2"
        >
          <p class="text-sm font-medium text-gray-700 dark:text-gray-300">
            {{ selectedCategory === 'eateries' ? 'Your meal order is empty' : 'Your grocery cart is empty' }}
          </p>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Search {{ selectedCategory === 'eateries' ? 'dishes & drinks' : 'items' }} above or choose a preset {{ selectedCategory === 'eateries' ? 'order' : 'cart' }} (<strong>Household (Low-Income)</strong>, <strong>Household (High-Income)</strong>, <strong>Single Renter</strong>, or <strong>University Student</strong>) tailored to this {{ selectedCategory === 'eateries' ? 'eatery' : 'premise' }}.
          </p>
        </div>

        <!-- Cart Items Table / Rows -->
        <ul v-else class="divide-y divide-gray-100 dark:divide-gray-700/70">
          <li
            v-for="row in cartResult.rows"
            :key="row.item.c"
            class="py-3 first:pt-1 last:pb-1"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {{ row.item.n }}
                  </span>
                  <span class="text-xs text-gray-500 dark:text-gray-400">
                    ({{ row.item.u }})
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                  <span>
                    {{ formatYm(ym1) }}:
                    <strong class="font-medium text-gray-700 dark:text-gray-300">
                      {{ row.unitPrice1 !== null ? `RM ${formatRm(row.unitPrice1)}` : 'N/A' }}
                    </strong>
                    <span
                      v-if="row.source1 === 'premise-avg'"
                      :title="`Averaged across ${row.monthsUsed1 ?? 'several'} nearby months at this premise`"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70"
                    >
                      Avg{{ row.monthsUsed1 ? ` (${row.monthsUsed1}m)` : '' }}
                    </span>
                    <span
                      v-else-if="row.source1 === 'district-type' || row.source1 === 'district'"
                      title="Estimated using same-district median price"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70"
                    >
                      Dist.
                    </span>
                    <span
                      v-else-if="row.source1 === 'state-avg'"
                      :title="`Estimated using ${activePremise?.s || 'state'} average price (1y premise &amp; district unavailable)`"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 font-medium"
                    >
                      State
                    </span>
                    <span
                      v-else-if="row.source1 === 'region-med'"
                      :title="
                        row.lastObservedYm1
                          ? `${row.regionLabel1 || 'Regional'} median carried forward (last KPDN survey: ${formatYm(row.lastObservedYm1)})`
                          : `Estimated using ${row.regionLabel1 || 'Regional'} median price`
                      "
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/70 font-medium"
                    >
                      {{ row.regionLabel1 || 'Region' }}
                    </span>
                  </span>
                  <span>→</span>
                  <span>
                    {{ formatYm(ym2) }}:
                    <strong class="font-medium text-gray-700 dark:text-gray-300">
                      {{ row.unitPrice2 !== null ? `RM ${formatRm(row.unitPrice2)}` : 'N/A' }}
                    </strong>
                    <span
                      v-if="row.source2 === 'premise-avg'"
                      :title="`Averaged across ${row.monthsUsed2 ?? 'several'} nearby months at this premise`"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70"
                    >
                      Avg{{ row.monthsUsed2 ? ` (${row.monthsUsed2}m)` : '' }}
                    </span>
                    <span
                      v-else-if="row.source2 === 'district-type' || row.source2 === 'district'"
                      title="Estimated using same-district median price"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70"
                    >
                      Dist.
                    </span>
                    <span
                      v-else-if="row.source2 === 'state-avg'"
                      :title="`Estimated using ${activePremise?.s || 'state'} average price (1y premise &amp; district unavailable)`"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 font-medium"
                    >
                      State
                    </span>
                    <span
                      v-else-if="row.source2 === 'region-med'"
                      :title="
                        row.lastObservedYm2
                          ? `${row.regionLabel2 || 'Regional'} median carried forward (last KPDN survey: ${formatYm(row.lastObservedYm2)})`
                          : `Estimated using ${row.regionLabel2 || 'Regional'} median price`
                      "
                      class="ml-1 text-[10px] px-1 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/70 font-medium"
                    >
                      {{ row.regionLabel2 || 'Region' }}
                    </span>
                  </span>
                </div>
              </div>

              <!-- Qty Stepper + Subtotal Delta + Remove -->
              <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div class="inline-flex items-center rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    @click="stepQty(row.item.c, row.qty - 1)"
                    class="px-2 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-l-md"
                  >
                    −
                  </button>
                  <span class="px-2.5 text-xs font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                    {{ row.qty }}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    @click="stepQty(row.item.c, row.qty + 1)"
                    class="px-2 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-r-md"
                  >
                    +
                  </button>
                </div>

                <div class="w-24 text-right tabular-nums leading-tight">
                  <div class="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {{ row.subtotal2 !== null ? `RM ${formatRm(row.subtotal2)}` : 'No Data' }}
                  </div>
                  <div
                    v-if="row.changePct !== null"
                    class="text-[11px] font-medium"
                    :class="
                      row.changePct >= 0
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    "
                  >
                    {{ formatSignedPct(row.changePct) }}
                  </div>
                  <div v-else class="text-[11px] text-amber-600 dark:text-amber-400">
                    Unmatched
                  </div>
                </div>

                <button
                  type="button"
                  :aria-label="`Remove ${row.item.n}`"
                  @click="handleRemoveItem(row.item.c)"
                  class="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:text-gray-500 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <!-- 4. Hero Result Card -->
      <div class="border border-gray-300 dark:border-gray-700 dark:bg-gray-800/50 rounded-md overflow-hidden">
        <div class="p-5 text-center space-y-3">
          <p class="text-blue-500 dark:text-blue-400 text-xs sm:text-sm font-bold uppercase tracking-wider">
            matched cart total in {{ formatYm(ym2) }}
          </p>

          <div class="flex justify-center items-baseline space-x-1.5 dark:text-white">
            <p v-if="cartResult.matchedCount > 0 || cartResult.full2Rm > 0" class="text-lg">RM</p>
            <h2
              class="font-medium tabular-nums"
              :class="
                cartResult.matchedCount > 0 || cartResult.full2Rm > 0
                  ? 'text-4xl sm:text-5xl'
                  : 'text-2xl text-gray-500 dark:text-gray-400'
              "
            >
              {{
                cartResult.matchedCount > 0
                  ? formatRm(cartResult.total2Rm)
                  : cartResult.full2Rm > 0
                    ? formatRm(cartResult.full2Rm)
                    : 'No Data'
              }}
            </h2>
          </div>

          <p class="text-xs text-gray-500 dark:text-gray-400">
            {{ activePremise?.n }} ·
            <span class="font-medium text-gray-700 dark:text-gray-300">
              {{ cartResult.matchedCount }} / {{ cartResult.totalCount }} items matched
            </span>
            between {{ formatYm(ym1) }} and {{ formatYm(ym2) }}
            <span
              v-if="cartResult.averagedCount1 > 0 || cartResult.averagedCount2 > 0"
              class="text-sky-700 dark:text-sky-300"
            >
              · {{ Math.max(cartResult.averagedCount1, cartResult.averagedCount2) }} smoothed via multi-month avg
            </span>
            <span
              v-if="cartResult.estimatedCount1 > 0 || cartResult.estimatedCount2 > 0"
              class="text-amber-700 dark:text-amber-400"
            >
              · {{ Math.max(cartResult.estimatedCount1, cartResult.estimatedCount2) }} via district median
            </span>
            <span
              v-if="cartResult.stateAvgCount1 > 0 || cartResult.stateAvgCount2 > 0"
              class="text-red-700 dark:text-red-400 font-medium"
            >
              · {{ Math.max(cartResult.stateAvgCount1, cartResult.stateAvgCount2) }} via state avg
            </span>
            <span
              v-if="cartResult.regionMedCount1 > 0 || cartResult.regionMedCount2 > 0"
              class="text-purple-700 dark:text-purple-300 font-medium"
            >
              · {{ Math.max(cartResult.regionMedCount1, cartResult.regionMedCount2) }} via regional median
            </span>
          </p>
        </div>

        <div
          v-if="cartResult.matchedCount > 0"
          class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 dark:divide-gray-700 border-t border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 text-left"
        >
          <div class="p-3.5">
            <p class="text-xs font-medium text-gray-500 dark:text-gray-400">
              Baseline ({{ formatYm(ym1) }})
            </p>
            <p class="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
              RM {{ formatRm(cartResult.total1Rm) }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Same {{ cartResult.matchedCount }} matched items
            </p>
          </div>

          <div class="p-3.5">
            <p class="text-xs font-medium text-gray-500 dark:text-gray-400">Cart Price Change</p>
            <p
              class="mt-1 text-lg font-semibold tabular-nums"
              :class="
                (cartResult.changePct ?? 0) >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              "
            >
              {{ cartResult.changePct !== null ? formatSignedPct(cartResult.changePct) : '—' }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              <template v-if="cartResult.cagr !== null">
                {{ formatSignedPct(cartResult.cagr) }} / yr
              </template>
              <template v-else>Monthly comparison</template>
            </p>
          </div>

          <div class="p-3.5">
            <p class="text-xs font-medium text-gray-500 dark:text-gray-400">Ringgit Difference</p>
            <p class="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
              {{ formatSignedRm(cartResult.deltaRm) }}
            </p>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Monthly avg KPDN prices
            </p>
          </div>
        </div>
      </div>

      <!-- 5. Monthly Cart Progression Chart -->
      <price-catcher-chart
        v-if="cartResult.series.length > 0"
        :series="cartResult.series"
        :target-ym="ym2"
      ></price-catcher-chart>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import PriceCatcherChart from './PriceCatcherChart.vue'
import {
  addCartItem,
  applyPriceCatcherPreset,
  clearCart,
  initializePriceCatcherState,
  priceCatcherState,
  removeCartItem,
  selectPriceCatcherCategory,
  selectPriceCatcherDistrict,
  selectPriceCatcherPremise,
  selectPriceCatcherState,
  updateCartItemQty,
} from '@/state/priceCatcherState'
import {
  PRICE_CATCHER_PRESETS,
  calculatePriceCatcherCart,
  getCachedDistrictShard,
  getCatalogForPremise,
  getPriceCatcherCategoryStats,
  getPriceCatcherDistricts,
  getPriceCatcherMeta,
  getPriceCatcherPremiseByCode,
  getPriceCatcherPremises,
  getPriceCatcherPremisesByCategory,
  getPriceCatcherStates,
  loadDistrictShard,
  priceCatcherLookupState,
  searchPremiseCatalog,
} from '@/services/priceCatcherService'
import { formatYearMonthLabel } from '@/services/detailedInflationService'
import { trackEvent } from '@/helpers/matomo'
import type { PriceCatcherCartPresetId, PriceCatcherCategory } from '@/types/priceCatcher'

const lookupState = priceCatcherLookupState
const {
  selectedCategory,
  selectedState,
  selectedDistrict,
  selectedPremiseType,
  selectedPremiseCode,
  ym1,
  ym2,
  allowFallback,
  cart,
  activeCartPresetId,
} = priceCatcherState

const premiseQuery = ref('')
const premiseDropdownOpen = ref(false)
const premiseSearchRef = ref<HTMLElement | null>(null)

const itemQuery = ref('')
const itemGroupFilter = ref('all')
const itemDropdownOpen = ref(false)
const itemSearchRef = ref<HTMLElement | null>(null)

const meta = computed(() => {
  void lookupState.loaded
  return getPriceCatcherMeta()
})

const categoryStats = computed(() => {
  void lookupState.loaded
  return getPriceCatcherCategoryStats()
})

const activeCategoryStats = computed(() => categoryStats.value[selectedCategory.value])

const reversedDates = computed(() =>
  meta.value ? [...meta.value.dates].reverse() : []
)

const states = computed(() => {
  void lookupState.loaded
  return getPriceCatcherStates(selectedCategory.value)
})

const districts = computed(() =>
  selectedState.value ? getPriceCatcherDistricts(selectedState.value, selectedCategory.value) : []
)

const districtPremises = computed(() =>
  selectedState.value && selectedDistrict.value
    ? getPriceCatcherPremises(selectedState.value, selectedDistrict.value, selectedCategory.value)
    : []
)

const premiseTypeOptions = computed(() =>
  Array.from(new Set(districtPremises.value.map((p) => p.t))).sort((a, b) => a.localeCompare(b))
)

const filteredPremises = computed(() => {
  const list =
    selectedPremiseType.value === 'all'
      ? districtPremises.value
      : districtPremises.value.filter((p) => p.t === selectedPremiseType.value)
  return [...list].sort((a, b) => b.lm - a.lm || b.rc - a.rc || a.n.localeCompare(b.n))
})

const activePremise = computed(() => {
  void lookupState.loaded
  return selectedPremiseCode.value !== null
    ? getPriceCatcherPremiseByCode(selectedPremiseCode.value)
    : undefined
})

const activeShard = computed(() =>
  activePremise.value ? getCachedDistrictShard(activePremise.value.slug) : undefined
)

const filterPremisesByQuery = (category: PriceCatcherCategory, query: string) => {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const tokens = q.split(/\s+/).filter(Boolean)
  return getPriceCatcherPremisesByCategory(category).filter((p) => {
    const hay = `${p.n} ${p.a} ${p.d} ${p.s} ${p.t}`.toLowerCase()
    return tokens.every((t) => hay.includes(t))
  })
}

const premiseSearchResults = computed(() => {
  void lookupState.loaded
  const matches = filterPremisesByQuery(selectedCategory.value, premiseQuery.value)
  matches.sort((a, b) => b.lm - a.lm || b.rc - a.rc || b.ic - a.ic)
  return matches.slice(0, 40)
})

const otherCategorySearchCount = computed(() => {
  void lookupState.loaded
  if (!premiseQuery.value.trim() || premiseSearchResults.value.length > 0) return 0
  const other: PriceCatcherCategory =
    selectedCategory.value === 'eateries' ? 'groceries' : 'eateries'
  return filterPremisesByQuery(other, premiseQuery.value).length
})

const premiseCatalog = computed(() => {
  if (!activePremise.value || !activeShard.value) return []
  return getCatalogForPremise(
    activePremise.value.c,
    activeShard.value,
    ym1.value,
    ym2.value,
    allowFallback.value
  )
})

const itemFilterField = computed<'g' | 'k'>(() =>
  selectedCategory.value === 'eateries' ? 'k' : 'g'
)

const itemGroups = computed(() => {
  const field = itemFilterField.value
  const counts = new Map<string, number>()
  for (const entry of premiseCatalog.value) {
    const key = entry.item[field]
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
})

const filteredCatalog = computed(() =>
  searchPremiseCatalog(
    premiseCatalog.value,
    itemQuery.value,
    itemGroupFilter.value,
    itemFilterField.value
  )
)

watch([selectedCategory, selectedPremiseCode], () => {
  itemGroupFilter.value = 'all'
})

const cartCodeSet = computed(() => new Set(cart.value.map((c) => c.itemCode)))

const cartResult = computed(() => {
  if (!activePremise.value) {
    return {
      ready: false,
      matchedCount: 0,
      totalCount: cart.value.length,
      averagedCount1: 0,
      averagedCount2: 0,
      estimatedCount1: 0,
      estimatedCount2: 0,
      stateAvgCount1: 0,
      stateAvgCount2: 0,
      regionMedCount1: 0,
      regionMedCount2: 0,
      total1Rm: 0,
      total2Rm: 0,
      full1Rm: 0,
      full2Rm: 0,
      deltaRm: 0,
      changePct: null,
      cagr: null,
      rows: [],
      series: [],
    }
  }
  return calculatePriceCatcherCart({
    premiseCode: activePremise.value.c,
    cart: cart.value,
    ym1: ym1.value,
    ym2: ym2.value,
    allowFallback: allowFallback.value,
    shard: activeShard.value,
  })
})

const formatYm = (ym: string): string => (ym ? formatYearMonthLabel(ym) : '')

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

const retryInit = () => {
  initializePriceCatcherState().catch(() => {
    // Handled via lookupState.error
  })
}

const reloadCurrentShard = () => {
  if (activePremise.value) {
    loadDistrictShard(activePremise.value.slug).catch(() => {})
  }
}

const handleCategoryChange = (category: PriceCatcherCategory) => {
  if (selectedCategory.value === category) return
  premiseQuery.value = ''
  premiseDropdownOpen.value = false
  itemQuery.value = ''
  itemGroupFilter.value = 'all'
  selectPriceCatcherCategory(category).catch(() => {})
  trackEvent('PriceCatcher', 'Switch Category', category)
}

const switchToOtherCategorySearch = () => {
  const other: PriceCatcherCategory =
    selectedCategory.value === 'eateries' ? 'groceries' : 'eateries'
  selectPriceCatcherCategory(other).catch(() => {})
  premiseDropdownOpen.value = true
  trackEvent('PriceCatcher', 'Switch Category From Search', other)
}

const onStateChange = (event: Event) => {
  const st = (event.target as HTMLSelectElement).value
  selectPriceCatcherState(st).catch(() => {})
}

const onDistrictChange = (event: Event) => {
  const dist = (event.target as HTMLSelectElement).value
  selectPriceCatcherDistrict(dist).catch(() => {})
}

const onPremiseTypeChange = () => {
  if (filteredPremises.value.length > 0) {
    const stillValid = filteredPremises.value.some((p) => p.c === selectedPremiseCode.value)
    if (!stillValid) {
      selectPriceCatcherPremise(filteredPremises.value[0].c, true).catch(() => {})
    }
  }
}

const onPremiseChange = (event: Event) => {
  const code = Number((event.target as HTMLSelectElement).value)
  if (Number.isInteger(code)) {
    selectPriceCatcherPremise(code, true).catch(() => {})
    trackEvent('PriceCatcher', 'Select Premise', String(code))
  }
}

const pickPremiseFromSearch = (code: number) => {
  premiseQuery.value = ''
  premiseDropdownOpen.value = false
  selectedPremiseType.value = 'all'
  selectPriceCatcherPremise(code, true).catch(() => {})
  trackEvent('PriceCatcher', 'Search Premise', String(code))
}

const applyMonthPreset = (monthsBack: number) => {
  if (!meta.value || meta.value.dates.length === 0) return
  const dates = meta.value.dates
  const idx2 = dates.indexOf(ym2.value)
  const effectiveIdx2 = idx2 >= 0 ? idx2 : dates.length - 1
  const minIdx = activePremise.value ? activePremise.value.fm : 0
  const targetIdx1 =
    monthsBack >= 999 ? minIdx : Math.max(minIdx, effectiveIdx2 - monthsBack)
  ym1.value = dates[targetIdx1]
}

const handleAddItem = (itemCode: number) => {
  addCartItem(itemCode)
  trackEvent('PriceCatcher', 'Add Item', String(itemCode))
}

const stepQty = (itemCode: number, nextQty: number) => {
  if (nextQty <= 0) {
    removeCartItem(itemCode)
  } else {
    updateCartItemQty(itemCode, nextQty)
  }
}

const handleRemoveItem = (itemCode: number) => {
  removeCartItem(itemCode)
}

const handleClearCart = () => {
  clearCart()
}

const handleApplyCartPreset = (presetId: PriceCatcherCartPresetId) => {
  applyPriceCatcherPreset(presetId).catch(() => {})
  trackEvent('PriceCatcher', 'Apply Preset', presetId)
}

const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as Node
  if (premiseSearchRef.value && !premiseSearchRef.value.contains(target)) {
    premiseDropdownOpen.value = false
  }
  if (itemSearchRef.value && !itemSearchRef.value.contains(target)) {
    itemDropdownOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  initializePriceCatcherState().catch(() => {})
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
