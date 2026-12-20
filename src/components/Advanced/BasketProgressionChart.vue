<template>
  <div
    v-if="series.length > 0"
    class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/50 p-4 space-y-3"
  >
    <!-- Chart Top Bar: Title, Mode Switch & Benchmark Toggle -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {{ tCommon('chart.valueProgression') }}
        </span>
        <span class="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
          {{ series[0].label }} – {{ series[series.length - 1].label }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <label
          v-if="viewMode === 'line' && hasOverallSeries"
          class="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none"
        >
          <input
            type="checkbox"
            :checked="showBenchmark"
            @change="emit('update:showBenchmark', ($event.target as HTMLInputElement).checked)"
            class="rounded border-gray-300 dark:border-gray-600 text-emerald-600 focus:ring-emerald-500 dark:bg-gray-800 h-3.5 w-3.5"
          />
          <span>{{ tAdvanced('bchart.officialCpi') }}</span>
        </label>

        <div class="inline-flex rounded-md shadow-sm" role="group" :aria-label="tAdvanced('bchart.viewAria')">
          <button
            type="button"
            @click="emit('update:viewMode', 'line')"
            class="border px-2.5 py-1 text-xs font-medium rounded-l-md transition-colors"
            :class="
              viewMode === 'line'
                ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            "
          >
            {{ tAdvanced('bchart.viewLine') }}
          </button>
          <button
            type="button"
            @click="emit('update:viewMode', 'stacked')"
            class="-ml-px border px-2.5 py-1 text-xs font-medium rounded-r-md transition-colors"
            :class="
              viewMode === 'stacked'
                ? 'border-blue-500 bg-blue-50 text-blue-600 z-10 dark:border-blue-400 dark:bg-blue-900/40 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            "
          >
            {{ tAdvanced('bchart.viewStacked') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Active Point Readout -->
    <div
      v-if="activePoint"
      class="flex flex-wrap items-baseline justify-between gap-2 text-sm border-b border-gray-200/70 dark:border-gray-700/70 pb-2"
    >
      <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <span class="font-semibold text-gray-700 dark:text-gray-200 tabular-nums">
          {{ activePoint.label }}:
        </span>
        <span class="font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
          RM {{ formatRmFull(activePoint.basketValue) }}
        </span>
        <span class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {{ tAdvanced('bchart.indexReadout', { val: activePoint.rebasedIndex.toFixed(1) }) }}
        </span>
      </div>

      <div
        v-if="viewMode === 'line' && showBenchmark && activePoint.overallValue !== undefined"
        class="flex flex-wrap items-baseline gap-x-2 text-xs tabular-nums"
      >
        <span class="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
          <span class="inline-block w-3 border-t-2 border-dashed border-emerald-500 dark:border-emerald-400"></span>
          {{ tAdvanced('bchart.officialCpiReadout', { val: formatRmFull(activePoint.overallValue) }) }}
        </span>
        <span
          class="font-medium"
          :class="
            activePoint.basketValue - activePoint.overallValue >= 0
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-emerald-700 dark:text-emerald-400'
          "
        >
          ({{ formatSignedRm(activePoint.basketValue - activePoint.overallValue) }})
        </span>
      </div>
    </div>

    <!-- Single-Period Fallback -->
    <p
      v-if="series.length === 1"
      class="text-xs text-gray-500 dark:text-gray-400 py-5 text-center"
    >
      {{ tAdvanced('bchart.singlePeriodFallback') }}
    </p>

    <!-- SVG Chart -->
    <div v-else class="w-full">
      <svg
        ref="svgRef"
        :viewBox="`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`"
        class="w-full h-auto select-none touch-pan-y overflow-visible"
        role="img"
        :aria-label="tAdvanced('bchart.svgAria', { from: series[0].label, to: series[series.length - 1].label })"
      >
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              :stop-color="theme === 'dark' ? '#5D84FF' : '#2757FF'"
              :stop-opacity="theme === 'dark' ? 0.24 : 0.15"
            />
            <stop
              offset="100%"
              :stop-color="theme === 'dark' ? '#5D84FF' : '#2757FF'"
              stop-opacity="0.0"
            />
          </linearGradient>
        </defs>

        <!-- Horizontal Dashed Gridlines & Y-Axis Labels -->
        <g v-for="tick in yTicks" :key="tick.label + tick.y">
          <line
            :x1="MARGIN.left"
            :x2="SVG_WIDTH - MARGIN.right"
            :y1="tick.y"
            :y2="tick.y"
            class="stroke-gray-200 dark:stroke-gray-700"
            stroke-width="1"
            stroke-dasharray="3 3"
          />
          <text
            :x="MARGIN.left - 8"
            :y="tick.y + 3.5"
            text-anchor="end"
            class="fill-gray-500 dark:fill-gray-400 text-[10px] tabular-nums"
          >
            {{ tick.label }}
          </text>
        </g>

        <!-- VIEW 1: Line Comparison (Custom Basket vs Overall CPI) -->
        <template v-if="viewMode === 'line'">
          <path :d="areaPath" :fill="`url(#${gradientId})`" />

          <!-- Official Overall CPI Dashed Benchmark Line -->
          <polyline
            v-if="showBenchmark && overallPolylinePoints"
            :points="overallPolylinePoints"
            fill="none"
            class="stroke-emerald-500 dark:stroke-emerald-400"
            stroke-width="1.85"
            stroke-dasharray="5 4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- Basket Line -->
          <polyline
            :points="basketPolylinePoints"
            fill="none"
            class="stroke-blue-500 dark:stroke-blue-400"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- Static Markers -->
          <circle
            v-for="(marker, idx) in staticMarkers"
            :key="`m-${marker.key}-${idx}`"
            :cx="marker.x"
            :cy="marker.y"
            :r="series.length <= 16 ? 2.75 : 3"
            class="fill-white dark:fill-gray-900 stroke-blue-500 dark:stroke-blue-400"
            stroke-width="1.75"
          />

          <!-- Scrub Guide & Active Dots -->
          <line
            v-if="isHovering && activeLineCoord"
            :x1="activeLineCoord.x"
            :x2="activeLineCoord.x"
            :y1="MARGIN.top"
            :y2="SVG_HEIGHT - MARGIN.bottom"
            class="stroke-blue-300 dark:stroke-blue-500/70"
            stroke-width="1"
            stroke-dasharray="3 3"
          />
          <circle
            v-if="showBenchmark && activeLineCoord && activeLineCoord.overallY !== undefined"
            :cx="activeLineCoord.x"
            :cy="activeLineCoord.overallY"
            r="3.75"
            class="fill-emerald-500 dark:fill-emerald-400 stroke-white dark:stroke-gray-900"
            stroke-width="1.75"
          />
          <circle
            v-if="activeLineCoord"
            :cx="activeLineCoord.x"
            :cy="activeLineCoord.y"
            r="4.5"
            class="fill-blue-500 dark:fill-blue-400 stroke-white dark:stroke-gray-900"
            stroke-width="2"
          />
        </template>

        <!-- VIEW 2: Stacked Area by Category -->
        <template v-else>
          <path
            v-for="band in stackedBands"
            :key="band.id"
            :d="band.path"
            :fill="band.color"
            :fill-opacity="theme === 'dark' ? 0.72 : 0.78"
            class="stroke-white/60 dark:stroke-gray-900/60"
            stroke-width="0.75"
          />

          <!-- Total Basket Top Outline -->
          <polyline
            :points="stackedTopPolyline"
            fill="none"
            class="stroke-gray-700 dark:stroke-gray-200"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- Scrub Guide -->
          <line
            v-if="activeStackedX !== null"
            :x1="activeStackedX"
            :x2="activeStackedX"
            :y1="MARGIN.top"
            :y2="SVG_HEIGHT - MARGIN.bottom"
            class="stroke-gray-500 dark:stroke-gray-300"
            stroke-width="1.25"
            stroke-dasharray="3 3"
          />
        </template>

        <!-- X-Axis Labels -->
        <text
          v-for="(tick, idx) in xTicks"
          :key="`${tick.label}-${idx}`"
          :x="tick.x"
          :y="SVG_HEIGHT - 6"
          :text-anchor="tick.anchor"
          class="fill-gray-500 dark:fill-gray-400 text-[10px] tabular-nums"
        >
          {{ tick.label }}
        </text>

        <!-- Interactive Pointer Overlay -->
        <rect
          :x="MARGIN.left"
          :y="MARGIN.top"
          :width="PLOT_WIDTH"
          :height="PLOT_HEIGHT"
          fill="transparent"
          class="cursor-crosshair"
          @mousemove="onMouseMove"
          @mouseleave="clearHover"
          @touchstart.passive="onTouchMove"
          @touchmove.passive="onTouchMove"
          @touchend="clearHover"
        />
      </svg>

      <!-- Stacked View Interactive Legend -->
      <div
        v-if="viewMode === 'stacked' && stackedLegendItems.length > 0"
        class="mt-3 pt-2.5 border-t border-gray-200/70 dark:border-gray-700/70 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs"
      >
        <div
          v-for="item in stackedLegendItems"
          :key="item.id"
          class="flex items-center justify-between gap-2 min-w-0"
        >
          <div class="flex items-center gap-1.5 min-w-0">
            <span
              class="h-2.5 w-2.5 rounded-sm shrink-0"
              :style="{ backgroundColor: item.color }"
            ></span>
            <span class="text-gray-700 dark:text-gray-300 truncate">{{ item.label }}</span>
          </div>
          <span class="font-medium text-gray-900 dark:text-gray-100 tabular-nums shrink-0">
            RM {{ formatRmFull(item.activeVal) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
let advChartSeq = 0
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tAdvanced } from '@/i18n/advanced'
import { locale } from '@/state/localeState'
import { theme } from '@/state/themeState'
import type { BasketBreakdownRow, BasketProgressionPoint } from '@/types/advancedCpi'

const props = defineProps<{
  series: BasketProgressionPoint[]
  rows: BasketBreakdownRow[]
  colorByCode: Record<string, string>
  targetKey?: string | number
  showBenchmark: boolean
  viewMode: 'line' | 'stacked'
}>()

const emit = defineEmits<{
  (e: 'update:showBenchmark', val: boolean): void
  (e: 'update:viewMode', val: 'line' | 'stacked'): void
}>()

const SVG_WIDTH = 660
const SVG_HEIGHT = 230
const MARGIN = { top: 14, right: 16, bottom: 26, left: 66 }
const PLOT_WIDTH = SVG_WIDTH - MARGIN.left - MARGIN.right
const PLOT_HEIGHT = SVG_HEIGHT - MARGIN.top - MARGIN.bottom

const gradientId = `adv-basket-grad-${++advChartSeq}`
const svgRef = ref<SVGSVGElement | null>(null)
const activeIndex = ref<number | null>(null)

const isHovering = computed(() => activeIndex.value !== null)

const hasOverallSeries = computed(() =>
  props.series.some((pt) => pt.overallValue !== undefined)
)

const defaultIndex = computed(() => {
  if (props.targetKey !== undefined) {
    const idx = props.series.findIndex((pt) => pt.key === props.targetKey)
    if (idx >= 0) return idx
  }
  return Math.max(0, props.series.length - 1)
})

const displayIndex = computed(() => {
  if (
    activeIndex.value !== null &&
    activeIndex.value >= 0 &&
    activeIndex.value < props.series.length
  ) {
    return activeIndex.value
  }
  return defaultIndex.value
})

const activePoint = computed(() => props.series[displayIndex.value] ?? null)

// Y bounds differ between Line mode (tight zoomed bounds) and Stacked mode (0-based!)
const yBounds = computed(() => {
  if (props.series.length === 0) return { min: 0, max: 100 }

  if (props.viewMode === 'stacked') {
    const maxVal = Math.max(...props.series.map((p) => p.basketValue), 1)
    return { min: 0, max: maxVal * 1.08 }
  }

  const vals: number[] = props.series.map((p) => p.basketValue)
  if (props.showBenchmark) {
    for (const p of props.series) {
      if (p.overallValue !== undefined) vals.push(p.overallValue)
    }
  }

  const rawMin = Math.min(...vals)
  const rawMax = Math.max(...vals)
  const span = rawMax - rawMin

  if (span < 1e-9) {
    const pad = Math.max(Math.abs(rawMin) * 0.05, 1)
    const min = rawMin >= 0 && rawMin - pad < 0 ? 0 : rawMin - pad
    return { min, max: rawMax + pad }
  }

  const pad = span * 0.1
  const min = rawMin >= 0 && rawMin - pad < 0 ? 0 : rawMin - pad
  return { min, max: rawMax + pad }
})

const xForIdx = (idx: number, total: number): number => {
  if (total <= 1) return MARGIN.left
  return MARGIN.left + (idx / (total - 1)) * PLOT_WIDTH
}

const yForVal = (val: number): number => {
  const { min, max } = yBounds.value
  const span = max - min || 1
  return MARGIN.top + ((max - val) / span) * PLOT_HEIGHT
}

const lineCoords = computed(() => {
  const n = props.series.length
  if (n < 2) return []
  return props.series.map((pt, idx) => ({
    key: pt.key,
    tickLabel: pt.tickLabel,
    x: xForIdx(idx, n),
    y: yForVal(pt.basketValue),
    overallY: pt.overallValue !== undefined ? yForVal(pt.overallValue) : undefined,
  }))
})

const activeLineCoord = computed(() => lineCoords.value[displayIndex.value] ?? null)

const basketPolylinePoints = computed(() =>
  lineCoords.value.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
)

const overallPolylinePoints = computed(() => {
  const valid = lineCoords.value.filter((c) => c.overallY !== undefined)
  if (valid.length < 2) return ''
  return valid.map((c) => `${c.x.toFixed(1)},${(c.overallY as number).toFixed(1)}`).join(' ')
})

const areaPath = computed(() => {
  const c = lineCoords.value
  if (c.length < 2) return ''
  const bottomY = MARGIN.top + PLOT_HEIGHT
  const linePart = c.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' L ')
  return `M ${c[0].x.toFixed(1)},${bottomY} L ${linePart} L ${c[c.length - 1].x.toFixed(1)},${bottomY} Z`
})

const staticMarkers = computed(() => {
  const c = lineCoords.value
  if (c.length < 2) return []
  if (c.length <= 16) return c
  return [c[0], c[c.length - 1]]
})

// Stacked area series: top 6 categories by end value + optional "Other categories" bucket
interface StackSlice {
  id: string
  label: string
  codes: string[]
  color: string
}

const stackSlices = computed<StackSlice[]>(() => {
  const sorted = [...props.rows].sort((a, b) => b.value2 - a.value2)
  const MAX_NAMED = 6
  const top = sorted.slice(0, MAX_NAMED)
  const rest = sorted.slice(MAX_NAMED)

  const slices: StackSlice[] = top.map((r) => ({
    id: r.category.code,
    label: `${r.category.code} ${pickCategoryText(r.category, locale.value).primary}`,
    codes: [r.category.code],
    color: props.colorByCode[r.category.code] ?? '#3B82F6',
  }))

  if (rest.length > 0) {
    slices.push({
      id: '__other__',
      label: tAdvanced('bchart.otherBucket', { n: rest.length }),
      codes: rest.map((r) => r.category.code),
      color: '#94A3B8',
    })
  }

  return slices
})

const stackedBands = computed(() => {
  const n = props.series.length
  if (n < 2 || props.viewMode !== 'stacked') return []

  const cumulative = new Array<number>(n).fill(0)
  const bands: Array<{ id: string; label: string; color: string; path: string }> = []

  for (const slice of stackSlices.value) {
    const lowerY: number[] = []
    const upperY: number[] = []

    for (let i = 0; i < n; i++) {
      const pt = props.series[i]
      let sliceVal = 0
      for (const code of slice.codes) {
        sliceVal += pt.categoryValues[code] ?? 0
      }
      const prev = cumulative[i]
      const next = prev + sliceVal
      lowerY.push(yForVal(prev))
      upperY.push(yForVal(next))
      cumulative[i] = next
    }

    const topEdge = upperY
      .map((y, i) => `${xForIdx(i, n).toFixed(1)},${y.toFixed(1)}`)
      .join(' L ')
    const bottomEdge = [...lowerY]
      .reverse()
      .map((y, revIdx) => `${xForIdx(n - 1 - revIdx, n).toFixed(1)},${y.toFixed(1)}`)
      .join(' L ')

    bands.push({
      id: slice.id,
      label: slice.label,
      color: slice.color,
      path: `M ${topEdge} L ${bottomEdge} Z`,
    })
  }

  return bands
})

const stackedTopPolyline = computed(() => {
  const n = props.series.length
  if (n < 2) return ''
  return props.series
    .map((pt, idx) => `${xForIdx(idx, n).toFixed(1)},${yForVal(pt.basketValue).toFixed(1)}`)
    .join(' ')
})

const activeStackedX = computed(() => {
  const n = props.series.length
  if (n < 2 || !isHovering.value) return null
  return xForIdx(displayIndex.value, n)
})

const stackedLegendItems = computed(() => {
  const pt = activePoint.value
  if (!pt) return []
  return stackSlices.value.map((slice) => {
    let val = 0
    for (const code of slice.codes) {
      val += pt.categoryValues[code] ?? 0
    }
    return {
      id: slice.id,
      label: slice.label,
      color: slice.color,
      activeVal: val,
    }
  })
})

const formatCompactRm = (val: number, span: number): string => {
  const abs = Math.abs(val)
  const sign = val < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}RM ${parseFloat((abs / 1_000_000).toFixed(2))}M`
  if (abs >= 10_000) return `${sign}RM ${parseFloat((abs / 1_000).toFixed(1))}k`
  if (abs >= 1_000) return `${sign}RM ${parseFloat((abs / 1_000).toFixed(2))}k`
  if (span < 10) return `${sign}RM ${abs.toFixed(1)}`
  return `${sign}RM ${Math.round(abs)}`
}

const yTicks = computed(() => {
  const { min, max } = yBounds.value
  const span = max - min
  const steps = 3
  const result: Array<{ y: number; label: string }> = []
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps
    const val = max - ratio * span
    result.push({
      y: MARGIN.top + ratio * PLOT_HEIGHT,
      label: formatCompactRm(val, span),
    })
  }
  return result
})

const xTicks = computed(() => {
  const n = props.series.length
  if (n < 2) return []

  let indices: number[]
  if (n <= 5) {
    indices = props.series.map((_, idx) => idx)
  } else {
    const raw = [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4))
    indices = Array.from(new Set(raw))
    if (indices.length >= 3) {
      const lastX = xForIdx(indices[indices.length - 1], n)
      const prevX = xForIdx(indices[indices.length - 2], n)
      if (lastX - prevX < 52) {
        indices.splice(indices.length - 2, 1)
      }
    }
  }

  return indices.map((idx, pos) => {
    let anchor: 'start' | 'middle' | 'end' = 'middle'
    if (pos === 0) anchor = 'start'
    else if (pos === indices.length - 1) anchor = 'end'
    return {
      label: props.series[idx].tickLabel,
      x: xForIdx(idx, n),
      anchor,
    }
  })
})

const formatRmFull = (val: number): string =>
  val.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const formatSignedRm = (val: number): string => {
  const sign = val >= 0 ? '+' : '-'
  return `${sign}RM ${formatRmFull(Math.abs(val))}`
}

const updateActiveFromClientX = (clientX: number) => {
  const svg = svgRef.value
  const n = props.series.length
  if (!svg || n < 2) return
  const rect = svg.getBoundingClientRect()
  if (rect.width <= 0) return
  const svgX = ((clientX - rect.left) / rect.width) * SVG_WIDTH
  const ratio = Math.max(0, Math.min(1, (svgX - MARGIN.left) / PLOT_WIDTH))
  activeIndex.value = Math.round(ratio * (n - 1))
}

const onMouseMove = (event: MouseEvent) => {
  updateActiveFromClientX(event.clientX)
}

const onTouchMove = (event: TouchEvent) => {
  if (event.touches.length > 0) {
    updateActiveFromClientX(event.touches[0].clientX)
  }
}

const clearHover = () => {
  activeIndex.value = null
}
</script>
