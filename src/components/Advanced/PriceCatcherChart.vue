<template>
  <div
    v-if="series.length > 0"
    class="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/50 p-4 space-y-3"
  >
    <!-- Header & Active Readout -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
      <div class="flex items-center gap-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {{ tAdvanced('pchart.title') }}
        </span>
        <span class="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
          {{ series[0].label }} – {{ series[series.length - 1].label }}
        </span>
      </div>

      <div v-if="activePoint" class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
        <span class="font-semibold text-gray-700 dark:text-gray-200 tabular-nums">
          {{ activePoint.label }}:
        </span>
        <span class="font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
          RM {{ formatRm(activePoint.totalRm) }}
        </span>
        <span class="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          ({{ tAdvanced('pchart.itemsCount', { m: activePoint.matchedCount, t: activePoint.totalCount }) }}<template
            v-if="activePoint.estimatedCount > 0"
          >{{ tAdvanced('pchart.estCount', { n: activePoint.estimatedCount }) }}</template>)
        </span>
      </div>
    </div>

    <!-- Single-Month Fallback -->
    <p
      v-if="series.length === 1"
      class="text-xs text-gray-500 dark:text-gray-400 py-5 text-center"
    >
      {{ tAdvanced('pchart.singleMonthFallback') }}
    </p>

    <!-- SVG Line Chart -->
    <div v-else class="w-full">
      <svg
        ref="svgRef"
        :viewBox="`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`"
        class="w-full h-auto select-none touch-pan-y overflow-visible"
        role="img"
        :aria-label="tAdvanced('pchart.svgAria', { from: series[0].label, to: series[series.length - 1].label })"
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
              :stop-opacity="0.0"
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

        <!-- Area Fill -->
        <path :d="areaPath" :fill="`url(#${gradientId})`" />

        <!-- Line Series -->
        <polyline
          :points="polylinePoints"
          fill="none"
          class="stroke-blue-500 dark:stroke-blue-400"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Static Markers -->
        <circle
          v-for="(marker, idx) in staticMarkers"
          :key="`${marker.ym}-${idx}`"
          :cx="marker.x"
          :cy="marker.y"
          :r="series.length <= 16 ? 2.75 : 3"
          class="fill-white dark:fill-gray-900 stroke-blue-500 dark:stroke-blue-400"
          stroke-width="1.75"
        />

        <!-- Scrub Guide & Active Dot -->
        <line
          v-if="isHovering && activeCoord"
          :x1="activeCoord.x"
          :x2="activeCoord.x"
          :y1="MARGIN.top"
          :y2="SVG_HEIGHT - MARGIN.bottom"
          class="stroke-blue-300 dark:stroke-blue-500/70"
          stroke-width="1"
          stroke-dasharray="3 3"
        />
        <circle
          v-if="activeCoord"
          :cx="activeCoord.x"
          :cy="activeCoord.y"
          r="4.5"
          class="fill-blue-500 dark:fill-blue-400 stroke-white dark:stroke-gray-900"
          stroke-width="2"
        />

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

        <!-- Pointer Overlay -->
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
    </div>
  </div>
</template>

<script lang="ts">
let pcChartSeq = 0
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { tAdvanced } from '@/i18n/advanced'
import { theme } from '@/state/themeState'
import type { CartProgressionPoint } from '@/types/priceCatcher'

const props = defineProps<{
  series: CartProgressionPoint[]
  targetYm?: string
}>()

const SVG_WIDTH = 660
const SVG_HEIGHT = 215
const MARGIN = { top: 14, right: 16, bottom: 26, left: 66 }
const PLOT_WIDTH = SVG_WIDTH - MARGIN.left - MARGIN.right
const PLOT_HEIGHT = SVG_HEIGHT - MARGIN.top - MARGIN.bottom

const gradientId = `pc-cart-grad-${++pcChartSeq}`
const svgRef = ref<SVGSVGElement | null>(null)
const activeIndex = ref<number | null>(null)

const isHovering = computed(() => activeIndex.value !== null)

const defaultIndex = computed(() => {
  if (props.targetYm) {
    const idx = props.series.findIndex((p) => p.ym === props.targetYm)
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

const yBounds = computed(() => {
  const vals = props.series.map((p) => p.totalRm)
  const rawMin = Math.min(...vals)
  const rawMax = Math.max(...vals)
  const span = rawMax - rawMin

  if (span < 1e-9) {
    const pad = Math.max(Math.abs(rawMin) * 0.06, 1)
    const min = rawMin >= 0 && rawMin - pad < 0 ? 0 : rawMin - pad
    return { min, max: rawMax + pad }
  }

  const pad = span * 0.1
  const min = rawMin >= 0 && rawMin - pad < 0 ? 0 : rawMin - pad
  return { min, max: rawMax + pad }
})

const coords = computed(() => {
  const n = props.series.length
  if (n < 2) return []
  const { min, max } = yBounds.value
  const span = max - min || 1

  return props.series.map((p, idx) => ({
    ...p,
    x: MARGIN.left + (idx / (n - 1)) * PLOT_WIDTH,
    y: MARGIN.top + ((max - p.totalRm) / span) * PLOT_HEIGHT,
  }))
})

const activeCoord = computed(() => coords.value[displayIndex.value] ?? null)

const polylinePoints = computed(() =>
  coords.value.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
)

const areaPath = computed(() => {
  const c = coords.value
  if (c.length < 2) return ''
  const bottomY = MARGIN.top + PLOT_HEIGHT
  const linePart = c.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' L ')
  return `M ${c[0].x.toFixed(1)},${bottomY} L ${linePart} L ${c[c.length - 1].x.toFixed(1)},${bottomY} Z`
})

const staticMarkers = computed(() => {
  const c = coords.value
  if (c.length < 2) return []
  if (c.length <= 16) return c
  return [c[0], c[c.length - 1]]
})

const formatCompactRm = (val: number, span: number): string => {
  if (val >= 10_000) return `RM ${(val / 1_000).toFixed(1)}k`
  if (val >= 1_000) return `RM ${(val / 1_000).toFixed(2)}k`
  if (span < 15) return `RM ${val.toFixed(2)}`
  return `RM ${val.toFixed(1)}`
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
  const c = coords.value
  const n = c.length
  if (n < 2) return []

  let indices: number[]
  if (n <= 5) {
    indices = c.map((_, idx) => idx)
  } else {
    const raw = [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4))
    indices = Array.from(new Set(raw))
    if (indices.length >= 3) {
      const last = c[indices[indices.length - 1]]
      const prev = c[indices[indices.length - 2]]
      if (last.x - prev.x < 52) {
        indices.splice(indices.length - 2, 1)
      }
    }
  }

  return indices.map((idx, pos) => {
    const pt = c[idx]
    let anchor: 'start' | 'middle' | 'end' = 'middle'
    if (pos === 0) anchor = 'start'
    else if (pos === indices.length - 1) anchor = 'end'
    return { label: pt.tickLabel, x: pt.x, anchor }
  })
})

const formatRm = (val: number): string =>
  val.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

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

const onMouseMove = (event: MouseEvent) => updateActiveFromClientX(event.clientX)
const onTouchMove = (event: TouchEvent) => {
  if (event.touches.length > 0) updateActiveFromClientX(event.touches[0].clientX)
}
const clearHover = () => {
  activeIndex.value = null
}
</script>
