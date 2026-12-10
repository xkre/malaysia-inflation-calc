<template>
  <div class="space-y-3">
    <!-- Action Toolbar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <!-- Save Button -->
        <button
          type="button"
          :disabled="!canSaveCurrent"
          @click="togglePanel('save')"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
          :class="
            openPanel === 'save'
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-500'
          "
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          <span>Save</span>
        </button>

        <!-- Saved Baskets Drawer Button -->
        <button
          type="button"
          @click="togglePanel('saved')"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors"
          :class="
            openPanel === 'saved'
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-500'
          "
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          </svg>
          <span>Saved</span>
          <span
            v-if="savedBaskets.length > 0"
            class="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200 tabular-nums"
          >
            {{ savedBaskets.length }}
          </span>
        </button>

        <!-- Share & Export Button -->
        <button
          type="button"
          :disabled="!canSaveCurrent"
          @click="togglePanel('share')"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
          :class="
            openPanel === 'share'
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
              : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:text-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-500'
          "
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
          <span>Share &amp; Export</span>
        </button>
      </div>

      <!-- Quick Copy Link + Active Loaded Name -->
      <div class="flex items-center gap-2">
        <span
          v-if="loadedBasketName"
          class="hidden sm:inline-block max-w-[180px] truncate text-xs text-gray-500 dark:text-gray-400"
          :title="loadedBasketName"
        >
          {{ loadedBasketName }}
        </span>
        <button
          type="button"
          :disabled="!canSaveCurrent"
          @click="copyCurrentLink"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
          </svg>
          <span>{{ copiedQuick ? 'Copied!' : 'Copy Link' }}</span>
        </button>
      </div>
    </div>

    <!-- Status Notice -->
    <div
      v-if="statusMsg"
      class="rounded-md px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 border"
      :class="
        statusType === 'error'
          ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/70'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
      "
    >
      <span>{{ statusMsg }}</span>
      <button type="button" @click="statusMsg = ''" class="opacity-70 hover:opacity-100">×</button>
    </div>

    <!-- PANEL 1: Save Basket -->
    <div
      v-if="openPanel === 'save'"
      class="rounded-md border border-blue-200 dark:border-blue-800/70 bg-white dark:bg-gray-800/70 p-4 space-y-3"
    >
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold text-gray-900 dark:text-white">
          Save Current {{ subMode === 'pricecatcher' ? 'PriceCatcher Cart' : 'CPI Basket' }}
        </h3>
        <button
          type="button"
          @click="openPanel = null"
          class="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          Close
        </button>
      </div>

      <form @submit.prevent="handleSaveNew" class="flex flex-col sm:flex-row gap-2">
        <input
          v-model="saveNameInput"
          type="text"
          maxlength="80"
          placeholder="Name your basket (e.g. Monthly KL Family Budget)..."
          class="flex-1 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-1.5 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
        />
        <div class="flex items-center gap-1.5">
          <button
            type="submit"
            class="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            Save New
          </button>
          <button
            v-if="matchingLoadedBasket"
            type="button"
            @click="handleOverwriteLoaded"
            class="px-3 py-1.5 rounded-md text-xs font-medium border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:bg-blue-900/40 dark:text-blue-300 transition-colors"
          >
            Update "{{ matchingLoadedBasket.name }}"
          </button>
        </div>
      </form>
      <p class="text-[11px] text-gray-500 dark:text-gray-400">
        Saved locally in this browser (works offline in PWA). Use Export JSON to back up across devices.
      </p>
    </div>

    <!-- PANEL 2: Saved Baskets Drawer -->
    <div
      v-if="openPanel === 'saved'"
      class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/70 p-4 space-y-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-semibold text-gray-900 dark:text-white">
            Saved Baskets ({{ savedBaskets.length }})
          </h3>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Stored offline in this browser · Load, rename, share, or export as JSON
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            @click="triggerImportJson"
            class="px-2.5 py-1 rounded text-xs font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-blue-400 transition-colors"
          >
            Import JSON
          </button>
          <button
            v-if="savedBaskets.length > 0"
            type="button"
            @click="handleExportAllJson"
            class="px-2.5 py-1 rounded text-xs font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-blue-400 transition-colors"
          >
            Export All JSON
          </button>
          <button
            type="button"
            @click="openPanel = null"
            class="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            Close
          </button>
        </div>
      </div>

      <input
        ref="importInputRef"
        type="file"
        accept="application/json,.json"
        class="hidden"
        @change="handleImportFile"
      />

      <div
        v-if="savedBaskets.length === 0"
        class="rounded-md border border-dashed border-gray-300 dark:border-gray-700 py-6 px-4 text-center space-y-1.5"
      >
        <p class="text-sm font-medium text-gray-700 dark:text-gray-300">No saved baskets yet</p>
        <p class="text-xs text-gray-500 dark:text-gray-400">
          Click <strong>Save</strong> above to store your current CPI basket or PriceCatcher cart, or import a <code>.json</code> backup.
        </p>
      </div>

      <ul v-else class="divide-y divide-gray-100 dark:divide-gray-700/70 max-h-80 overflow-y-auto">
        <li
          v-for="entry in savedBaskets"
          :key="entry.id"
          class="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div class="min-w-0 flex-1">
            <div v-if="renamingId === entry.id" class="flex items-center gap-1.5">
              <input
                v-model="renameDraft"
                type="text"
                maxlength="80"
                @keydown.enter="commitRename(entry.id)"
                @keydown.escape="renamingId = null"
                class="w-full max-w-xs rounded border border-blue-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 py-0.5 px-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                @click="commitRename(entry.id)"
                class="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Save
              </button>
              <button
                type="button"
                @click="renamingId = null"
                class="text-xs text-gray-500 hover:underline"
              >
                Cancel
              </button>
            </div>
            <div v-else class="flex flex-wrap items-center gap-1.5">
              <span
                class="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                :class="
                  entry.kind === 'pricecatcher'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700/70'
                    : 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/70'
                "
              >
                {{ entry.kind === 'pricecatcher' ? 'PriceCatcher' : 'CPI Basket' }}
              </span>
              <span class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                {{ entry.name }}
              </span>
              <span
                v-if="loadedBasketId === entry.id"
                class="text-[10px] px-1.5 py-0.2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
              >
                Loaded
              </span>
            </div>
            <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              {{ describeSavedBasket(entry) }} · Updated {{ formatShortDate(entry.updatedAt) }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              @click="handleLoadSaved(entry)"
              class="px-2.5 py-1 rounded text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/70 transition-colors"
            >
              Load
            </button>
            <button
              type="button"
              @click="copySavedLink(entry)"
              title="Copy share link"
              class="px-2 py-1 rounded text-xs text-gray-600 hover:text-blue-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-blue-400 dark:hover:bg-gray-700 transition-colors"
            >
              Link
            </button>
            <button
              type="button"
              @click="startRename(entry)"
              title="Rename basket"
              class="px-2 py-1 rounded text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-700 transition-colors"
            >
              Rename
            </button>
            <button
              type="button"
              @click="handleDuplicateSaved(entry)"
              title="Duplicate basket"
              class="px-2 py-1 rounded text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-700 transition-colors"
            >
              Copy
            </button>
            <button
              type="button"
              @click="handleDeleteSaved(entry.id)"
              title="Delete basket"
              class="px-2 py-1 rounded text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-950/40 transition-colors"
            >
              Delete
            </button>
          </div>
        </li>
      </ul>
    </div>

    <!-- PANEL 3: Share & Export -->
    <div
      v-if="openPanel === 'share'"
      class="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/70 p-4 space-y-4"
    >
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-semibold text-gray-900 dark:text-white">
            Share &amp; Export {{ subMode === 'pricecatcher' ? 'PriceCatcher Cart' : 'CPI Basket' }}
          </h3>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Stateless link — works offline and never expires ({{ currentShareUrl.length }} chars)
          </p>
        </div>
        <button
          type="button"
          @click="openPanel = null"
          class="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          Close
        </button>
      </div>

      <!-- Share Link Input + Actions -->
      <div class="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          readonly
          :value="currentShareUrl"
          aria-label="Shareable basket URL"
          @focus="($event.target as HTMLInputElement).select()"
          class="flex-1 rounded-md border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 text-gray-700 dark:text-gray-200 py-1.5 px-3 text-xs font-mono focus:border-blue-500 focus:outline-none"
        />
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="copyCurrentLink"
            class="px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            {{ copiedQuick ? 'Copied!' : 'Copy Link' }}
          </button>
          <button
            v-if="canNativeShare"
            type="button"
            @click="handleNativeShare"
            class="px-3 py-1.5 rounded-md text-xs font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-blue-400 transition-colors"
          >
            Share...
          </button>
        </div>
      </div>

      <!-- Export Actions + QR Code Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <!-- Export Buttons -->
        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Download &amp; Export
          </p>
          <div class="flex flex-col gap-2">
            <button
              type="button"
              :disabled="generatingPng"
              @click="handleDownloadReceiptPng"
              class="w-full text-left px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2 disabled:opacity-50"
            >
              <div>
                <div class="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  {{ generatingPng ? 'Rendering PNG...' : 'Inflation Receipt Card (.png)' }}
                </div>
                <div class="text-[11px] text-gray-500 dark:text-gray-400">
                  Clean visual summary ready for WhatsApp, Telegram, or X
                </div>
              </div>
              <span class="text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">PNG</span>
            </button>

            <button
              type="button"
              @click="handleDownloadCsv"
              class="w-full text-left px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <div class="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  Breakdown Spreadsheet (.csv)
                </div>
                <div class="text-[11px] text-gray-500 dark:text-gray-400">
                  Itemized values, weights/quantities &amp; % changes for Excel
                </div>
              </div>
              <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">CSV</span>
            </button>

            <button
              type="button"
              @click="handleDownloadCurrentJson"
              class="w-full text-left px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <div class="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  Portable Basket File (.json)
                </div>
                <div class="text-[11px] text-gray-500 dark:text-gray-400">
                  Re-importable backup for another browser or device
                </div>
              </div>
              <span class="text-xs font-semibold text-gray-600 dark:text-gray-300 shrink-0">JSON</span>
            </button>
          </div>
        </div>

        <!-- QR Code Handoff -->
        <div class="flex flex-col items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/50 p-3 text-center space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Scan on Phone (QR)
          </p>
          <div
            v-if="qrData"
            class="bg-white p-2 rounded-md border border-gray-200 inline-block shadow-sm"
          >
            <svg
              :viewBox="`0 0 ${qrData.size + 8} ${qrData.size + 8}`"
              width="148"
              height="148"
              shape-rendering="crispEdges"
              role="img"
              aria-label="QR code for shareable basket link"
            >
              <rect width="100%" height="100%" fill="#FFFFFF" />
              <path :d="qrData.path" fill="#0F172A" />
            </svg>
          </div>
          <p v-else class="text-xs text-gray-500 dark:text-gray-400 py-6">
            Basket URL exceeds QR capacity ({{ currentShareUrl.length }} chars). Use Copy Link or Export JSON instead.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { advancedBasketState } from '@/state/advancedBasketState'
import { applyPriceCatcherSnapshot, priceCatcherState } from '@/state/priceCatcherState'
import { loadAdvancedMonthlyDatasets } from '@/services/advancedBasketService'
import { getPriceCatcherPremiseByCode } from '@/services/priceCatcherService'
import {
  buildCpiBreakdownCsv,
  buildCpiShareUrl,
  buildPriceCatcherCsv,
  buildPriceCatcherShareUrl,
  createSavedCpiBasket,
  createSavedPriceCatcherBasket,
  generateCpiReceiptPng,
  generatePriceCatcherReceiptPng,
  parseImportBundle,
  readSavedBaskets,
  serializeExportBundle,
  suggestDefaultBasketName,
  triggerFileDownload,
  writeSavedBaskets,
  type CpiBasketSnapshot,
  type PriceCatcherSnapshot,
  type SavedBasket,
} from '@/services/basketPersistenceService'
import { generateQrMatrix, qrMatrixToSvgPath } from '@/helpers/qrCode'
import { trackEvent } from '@/helpers/matomo'

const {
  subMode,
  granularity,
  inputMode,
  totalValue1,
  year1,
  month1,
  year2,
  month2,
  items,
  activePresetId,
} = advancedBasketState

const openPanel = ref<'save' | 'saved' | 'share' | null>(null)
const savedBaskets = ref<SavedBasket[]>([])
const loadedBasketId = ref<string | null>(null)
const loadedBasketName = ref<string>('')
const saveNameInput = ref<string>('')
const renamingId = ref<string | null>(null)
const renameDraft = ref<string>('')
const copiedQuick = ref(false)
const generatingPng = ref(false)
const statusMsg = ref('')
const statusType = ref<'success' | 'error'>('success')
const importInputRef = ref<HTMLInputElement | null>(null)

let statusTimer: number | null = null
let copyTimer: number | null = null

const canNativeShare = computed(
  () => typeof navigator !== 'undefined' && typeof navigator.share === 'function'
)

const canSaveCurrent = computed(() => {
  if (subMode.value === 'pricecatcher') {
    return (
      priceCatcherState.selectedPremiseCode.value !== null &&
      priceCatcherState.cart.value.length > 0
    )
  }
  return items.value.length > 0
})

const matchingLoadedBasket = computed(() => {
  if (!loadedBasketId.value) return null
  const found = savedBaskets.value.find((b) => b.id === loadedBasketId.value)
  if (!found) return null
  const currentKind = subMode.value === 'pricecatcher' ? 'pricecatcher' : 'cpi'
  return found.kind === currentKind ? found : null
})

const getCurrentCpiSnapshot = (): CpiBasketSnapshot => ({
  granularity: granularity.value,
  inputMode: inputMode.value,
  totalValue1: totalValue1.value,
  year1: year1.value,
  month1: month1.value,
  year2: year2.value,
  month2: month2.value,
  items: items.value.map((i) => ({ ...i })),
})

const getCurrentPriceCatcherSnapshot = (): PriceCatcherSnapshot | null => {
  const pCode = priceCatcherState.selectedPremiseCode.value
  if (pCode === null) return null
  const p = getPriceCatcherPremiseByCode(pCode)
  return {
    premiseCode: pCode,
    premiseName: p?.n,
    ym1: priceCatcherState.ym1.value,
    ym2: priceCatcherState.ym2.value,
    allowFallback: priceCatcherState.allowFallback.value,
    cart: priceCatcherState.cart.value.map((c) => ({ ...c })),
  }
}

const currentShareUrl = computed(() => {
  if (subMode.value === 'pricecatcher') {
    const snap = getCurrentPriceCatcherSnapshot()
    if (!snap) return ''
    return buildPriceCatcherShareUrl(snap, loadedBasketName.value || undefined)
  }
  return buildCpiShareUrl(getCurrentCpiSnapshot(), loadedBasketName.value || undefined)
})

const qrData = computed(() => {
  if (openPanel.value !== 'share' || !currentShareUrl.value) return null
  const matrix = generateQrMatrix(currentShareUrl.value)
  if (!matrix) return null
  return {
    size: matrix.size,
    version: matrix.version,
    path: qrMatrixToSvgPath(matrix, 4),
  }
})

const notify = (msg: string, type: 'success' | 'error' = 'success') => {
  statusMsg.value = msg
  statusType.value = type
  if (statusTimer !== null) window.clearTimeout(statusTimer)
  statusTimer = window.setTimeout(() => {
    statusMsg.value = ''
  }, 3600)
}

const togglePanel = (panel: 'save' | 'saved' | 'share') => {
  if (openPanel.value === panel) {
    openPanel.value = null
    return
  }
  if (panel === 'save') {
    saveNameInput.value =
      loadedBasketName.value ||
      suggestDefaultBasketName(
        subMode.value === 'pricecatcher' ? 'pricecatcher' : 'cpi',
        priceCatcherState.selectedPremiseCode.value,
        subMode.value === 'pricecatcher' ? priceCatcherState.cart.value.length : items.value.length
      )
  }
  if (panel === 'saved') {
    savedBaskets.value = readSavedBaskets()
  }
  openPanel.value = panel
}

const persistList = (next: SavedBasket[]) => {
  savedBaskets.value = next
  writeSavedBaskets(next)
}

const handleSaveNew = () => {
  const name = saveNameInput.value.trim()
  if (subMode.value === 'pricecatcher') {
    const snap = getCurrentPriceCatcherSnapshot()
    if (!snap || snap.cart.length === 0) {
      notify('Add at least one item to your cart before saving.', 'error')
      return
    }
    const created = createSavedPriceCatcherBasket(name || 'PriceCatcher Cart', snap)
    persistList([created, ...savedBaskets.value])
    loadedBasketId.value = created.id
    loadedBasketName.value = created.name
    openPanel.value = null
    notify(`Saved "${created.name}"`)
    trackEvent('BasketPersistence', 'Save', 'pricecatcher')
  } else {
    if (items.value.length === 0) {
      notify('Add at least one CPI category before saving.', 'error')
      return
    }
    const created = createSavedCpiBasket(name || 'Custom CPI Basket', getCurrentCpiSnapshot())
    persistList([created, ...savedBaskets.value])
    loadedBasketId.value = created.id
    loadedBasketName.value = created.name
    openPanel.value = null
    notify(`Saved "${created.name}"`)
    trackEvent('BasketPersistence', 'Save', 'cpi')
  }
}

const handleOverwriteLoaded = () => {
  const existing = matchingLoadedBasket.value
  if (!existing) return
  const now = new Date().toISOString()
  const updatedName = saveNameInput.value.trim() || existing.name

  const nextList = savedBaskets.value.map((b) => {
    if (b.id !== existing.id) return b
    if (b.kind === 'pricecatcher') {
      const snap = getCurrentPriceCatcherSnapshot()
      if (!snap) return b
      return { ...b, name: updatedName, updatedAt: now, payload: snap }
    }
    return { ...b, name: updatedName, updatedAt: now, payload: getCurrentCpiSnapshot() }
  })

  persistList(nextList)
  loadedBasketName.value = updatedName
  openPanel.value = null
  notify(`Updated "${updatedName}"`)
}

const handleLoadSaved = async (entry: SavedBasket) => {
  if (entry.kind === 'cpi') {
    subMode.value = 'cpi-basket'
    granularity.value = entry.payload.granularity
    inputMode.value = entry.payload.inputMode
    totalValue1.value = entry.payload.totalValue1
    year1.value = entry.payload.year1
    month1.value = entry.payload.month1
    year2.value = entry.payload.year2
    month2.value = entry.payload.month2
    items.value = entry.payload.items.map((i) => ({ ...i }))
    activePresetId.value = null
    if (entry.payload.granularity === 'm') {
      loadAdvancedMonthlyDatasets().catch(() => {})
    }
    loadedBasketId.value = entry.id
    loadedBasketName.value = entry.name
    openPanel.value = null
    notify(`Loaded "${entry.name}"`)
    trackEvent('BasketPersistence', 'Load', 'cpi')
  } else {
    subMode.value = 'pricecatcher'
    const ok = await applyPriceCatcherSnapshot(entry.payload)
    if (ok) {
      loadedBasketId.value = entry.id
      loadedBasketName.value = entry.name
      openPanel.value = null
      notify(`Loaded "${entry.name}"`)
      trackEvent('BasketPersistence', 'Load', 'pricecatcher')
    } else {
      notify('Premise from saved cart was not found in current PriceCatcher directory.', 'error')
    }
  }
}

const startRename = (entry: SavedBasket) => {
  renamingId.value = entry.id
  renameDraft.value = entry.name
}

const commitRename = (id: string) => {
  const trimmed = renameDraft.value.trim().slice(0, 80)
  if (!trimmed) {
    renamingId.value = null
    return
  }
  const now = new Date().toISOString()
  persistList(
    savedBaskets.value.map((b) => (b.id === id ? { ...b, name: trimmed, updatedAt: now } : b))
  )
  if (loadedBasketId.value === id) loadedBasketName.value = trimmed
  renamingId.value = null
}

const handleDuplicateSaved = (entry: SavedBasket) => {
  const dup =
    entry.kind === 'cpi'
      ? createSavedCpiBasket(`${entry.name} (Copy)`, entry.payload)
      : createSavedPriceCatcherBasket(`${entry.name} (Copy)`, entry.payload)
  persistList([dup, ...savedBaskets.value])
  notify(`Duplicated as "${dup.name}"`)
}

const handleDeleteSaved = (id: string) => {
  persistList(savedBaskets.value.filter((b) => b.id !== id))
  if (loadedBasketId.value === id) {
    loadedBasketId.value = null
    loadedBasketName.value = ''
  }
  notify('Deleted saved basket.')
}

const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

const copyCurrentLink = async () => {
  if (!currentShareUrl.value) return
  const ok = await copyTextToClipboard(currentShareUrl.value)
  if (ok) {
    copiedQuick.value = true
    if (copyTimer !== null) window.clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => {
      copiedQuick.value = false
    }, 2000)
    notify('Shareable basket link copied to clipboard.')
    trackEvent('BasketPersistence', 'Copy Link', subMode.value)
  } else {
    notify('Could not copy automatically — select the URL in Share & Export.', 'error')
  }
}

const copySavedLink = async (entry: SavedBasket) => {
  const url =
    entry.kind === 'cpi'
      ? buildCpiShareUrl(entry.payload, entry.name)
      : buildPriceCatcherShareUrl(entry.payload, entry.name)
  const ok = await copyTextToClipboard(url)
  notify(ok ? `Copied link for "${entry.name}".` : 'Failed to copy link.', ok ? 'success' : 'error')
}

const handleNativeShare = async () => {
  if (!canNativeShare.value || !currentShareUrl.value) return
  try {
    await navigator.share({
      title: loadedBasketName.value || 'Malaysia Inflation Calculator Basket',
      text: 'Check out my custom Malaysian inflation basket calculation:',
      url: currentShareUrl.value,
    })
    trackEvent('BasketPersistence', 'Native Share', subMode.value)
  } catch {
    // User cancelled share sheet
  }
}

const handleDownloadReceiptPng = async () => {
  generatingPng.value = true
  try {
    let blob: Blob | null = null
    if (subMode.value === 'pricecatcher') {
      const snap = getCurrentPriceCatcherSnapshot()
      if (snap) {
        blob = await generatePriceCatcherReceiptPng(snap, loadedBasketName.value || undefined)
      }
    } else {
      blob = await generateCpiReceiptPng(
        getCurrentCpiSnapshot(),
        loadedBasketName.value || 'Custom Malaysia CPI Basket'
      )
    }
    if (!blob) {
      notify('No valid calculation available to render receipt.', 'error')
      return
    }
    const stamp = new Date().toISOString().slice(0, 10)
    triggerFileDownload(blob, `malaysia-inflation-receipt-${stamp}.png`)
    notify('Downloaded Inflation Receipt PNG.')
    trackEvent('BasketPersistence', 'Export PNG', subMode.value)
  } finally {
    generatingPng.value = false
  }
}

const handleDownloadCsv = () => {
  let csv: string | null = null
  if (subMode.value === 'pricecatcher') {
    const snap = getCurrentPriceCatcherSnapshot()
    if (snap) csv = buildPriceCatcherCsv(snap)
  } else {
    csv = buildCpiBreakdownCsv(getCurrentCpiSnapshot())
  }
  if (!csv) {
    notify('No valid breakdown available to export.', 'error')
    return
  }
  const stamp = new Date().toISOString().slice(0, 10)
  triggerFileDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `malaysia-inflation-${subMode.value}-${stamp}.csv`
  )
  notify('Downloaded CSV breakdown.')
  trackEvent('BasketPersistence', 'Export CSV', subMode.value)
}

const handleDownloadCurrentJson = () => {
  let entry: SavedBasket | null = null
  if (subMode.value === 'pricecatcher') {
    const snap = getCurrentPriceCatcherSnapshot()
    if (snap) {
      entry = createSavedPriceCatcherBasket(
        loadedBasketName.value || snap.premiseName || 'PriceCatcher Cart',
        snap
      )
    }
  } else if (items.value.length > 0) {
    entry = createSavedCpiBasket(
      loadedBasketName.value || 'Custom CPI Basket',
      getCurrentCpiSnapshot()
    )
  }
  if (!entry) return
  const json = serializeExportBundle([entry])
  const stamp = new Date().toISOString().slice(0, 10)
  triggerFileDownload(
    new Blob([json], { type: 'application/json;charset=utf-8' }),
    `inflation-basket-${stamp}.json`
  )
  notify('Exported basket JSON.')
  trackEvent('BasketPersistence', 'Export JSON', subMode.value)
}

const handleExportAllJson = () => {
  if (savedBaskets.value.length === 0) return
  const json = serializeExportBundle(savedBaskets.value)
  const stamp = new Date().toISOString().slice(0, 10)
  triggerFileDownload(
    new Blob([json], { type: 'application/json;charset=utf-8' }),
    `inflation-baskets-backup-${stamp}.json`
  )
  notify(`Exported ${savedBaskets.value.length} saved baskets.`)
}

const triggerImportJson = () => {
  importInputRef.value?.click()
}

const handleImportFile = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  try {
    const text = await file.text()
    const parsed = parseImportBundle(text)
    if (parsed.error) {
      notify(parsed.error, 'error')
      return
    }
    persistList([...parsed.baskets, ...savedBaskets.value])
    const skippedNote = parsed.skipped > 0 ? ` (${parsed.skipped} invalid skipped)` : ''
    notify(
      `Imported ${parsed.baskets.length} ${parsed.baskets.length === 1 ? 'basket' : 'baskets'}${skippedNote}.`
    )
    trackEvent('BasketPersistence', 'Import JSON', String(parsed.baskets.length))
  } catch {
    notify('Could not read the selected file.', 'error')
  }
}

const describeSavedBasket = (entry: SavedBasket): string => {
  if (entry.kind === 'cpi') {
    const p1 = entry.payload.granularity === 'm' ? `${entry.payload.year1}-${String(entry.payload.month1).padStart(2, '0')}` : String(entry.payload.year1)
    const p2 = entry.payload.granularity === 'm' ? `${entry.payload.year2}-${String(entry.payload.month2).padStart(2, '0')}` : String(entry.payload.year2)
    return `${entry.payload.items.length} categories · ${p1} → ${p2}`
  }
  const pName = entry.payload.premiseName ? `${entry.payload.premiseName} · ` : ''
  return `${pName}${entry.payload.cart.length} items · ${entry.payload.ym1} → ${entry.payload.ym2}`
}

const formatShortDate = (iso: string): string => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

onMounted(() => {
  savedBaskets.value = readSavedBaskets()
})
</script>
