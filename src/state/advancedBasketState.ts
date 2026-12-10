import { ref, watch } from 'vue'
import type { LocationQuery, RouteLocationRaw } from 'vue-router'
import { router } from '@/router'
import {
  BASKET_PRESETS,
  getAdvancedCategory,
  getAdvancedMeta,
  getMaxMonthForYear,
  loadAdvancedMonthlyDatasets,
} from '@/services/advancedBasketService'
import {
  priceCatcherState,
  serializePriceCatcherCartParam,
} from '@/state/priceCatcherState'
import type {
  AdvancedGranularity,
  AdvancedSubMode,
  BasketItemInput,
  WeightInputMode,
} from '@/types/advancedCpi'

const meta = getAdvancedMeta()
const defaultPreset = BASKET_PRESETS.find((p) => p.id === 'urban-renter') ?? BASKET_PRESETS[0]

const subMode = ref<AdvancedSubMode>('cpi-basket')
const granularity = ref<AdvancedGranularity>('y')
const inputMode = ref<WeightInputMode>('weight')
const totalValue1 = ref<number>(defaultPreset.defaultTotalRm)
const year1 = ref<number>(2015)
const month1 = ref<number>(1)
const year2 = ref<number>(Math.min(2025, meta.maxYear))
const month2 = ref<number>(getMaxMonthForYear(Math.min(2025, meta.maxYear)))
const items = ref<BasketItemInput[]>(defaultPreset.items.map((i) => ({ ...i })))
const activePresetId = ref<string | null>(defaultPreset.id)
const showBenchmark = ref<boolean>(true)
const chartView = ref<'line' | 'stacked'>('line')

const readQueryString = (val: unknown): string | null => {
  if (typeof val === 'string') return val
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0]
  return null
}

const parseIntStrict = (raw: string | null): number | null => {
  if (raw === null || raw.trim() === '') return null
  const num = Number(raw)
  return Number.isInteger(num) ? num : null
}

const clampMonth = (month: number, year: number): number => {
  const maxM = getMaxMonthForYear(year)
  return Math.max(1, Math.min(maxM, month))
}

const roundTo = (val: number, decimals: number): number => {
  const factor = Math.pow(10, decimals)
  return Math.round(val * factor) / factor
}

export const serializeBasketParam = (list: BasketItemInput[]): string =>
  list
    .map((item) => {
      const w = Number.isFinite(item.weight) && item.weight >= 0 ? roundTo(item.weight, 2) : 0
      return `${item.code}:${w}`
    })
    .join(',')

export const parseBasketParam = (raw: string | null): BasketItemInput[] | null => {
  if (!raw || !raw.trim()) return null
  const seen = new Set<string>()
  const parsed: BasketItemInput[] = []

  for (const part of raw.split(',')) {
    const [codeRaw, weightRaw] = part.split(':')
    const code = codeRaw?.trim()
    if (!code || seen.has(code) || !getAdvancedCategory(code)) continue
    const w = Number(weightRaw)
    if (!Number.isFinite(w) || w < 0) continue
    seen.add(code)
    parsed.push({ code, weight: roundTo(w, 2) })
  }

  return parsed.length > 0 ? parsed : null
}

export const hydrateAdvancedStateFromQuery = (
  query: LocationQuery | Record<string, unknown>
) => {
  const gRaw = readQueryString(query.g)
  if (gRaw === 'm' || gRaw === 'y') {
    granularity.value = gRaw
  }

  const wmRaw = readQueryString(query.wm)
  if (wmRaw === 'r') {
    inputMode.value = 'rm'
  } else if (wmRaw === 'w') {
    inputMode.value = 'weight'
  }

  const y1Raw = parseIntStrict(readQueryString(query.y1))
  if (y1Raw !== null) year1.value = y1Raw

  const y2Raw = parseIntStrict(readQueryString(query.y2))
  if (y2Raw !== null) year2.value = y2Raw

  const m1Raw = parseIntStrict(readQueryString(query.m1))
  month1.value = clampMonth(m1Raw ?? month1.value, year1.value)

  const m2Raw = parseIntStrict(readQueryString(query.m2))
  month2.value = clampMonth(m2Raw ?? month2.value, year2.value)

  const v1Raw = readQueryString(query.v1)
  if (v1Raw !== null && v1Raw.trim() !== '') {
    const parsedVal = Number(v1Raw)
    if (Number.isFinite(parsedVal) && parsedVal >= 0) {
      totalValue1.value = parsedVal
    }
  }

  const basketRaw = parseBasketParam(readQueryString(query.b))
  if (basketRaw) {
    items.value = basketRaw
    activePresetId.value = null
  }

  if (granularity.value === 'm') {
    loadAdvancedMonthlyDatasets().catch(() => {
      // Handled reactively in UI
    })
  }
}

export const setupAdvancedRouteWatch = (): (() => void) => {
  return watch(
    [
      subMode,
      granularity,
      inputMode,
      totalValue1,
      year1,
      month1,
      year2,
      month2,
      items,
      priceCatcherState.selectedPremiseCode,
      priceCatcherState.ym1,
      priceCatcherState.ym2,
      priceCatcherState.allowFallback,
      priceCatcherState.cart,
    ],
    () => {
      if (router.currentRoute.value.name !== 'advanced') return

      let query: Record<string, string | number>

      if (subMode.value === 'pricecatcher') {
        query = { mode: 'pricecatcher' }
        if (priceCatcherState.selectedPremiseCode.value !== null) {
          query.p = priceCatcherState.selectedPremiseCode.value
        }
        query.pm1 = priceCatcherState.ym1.value
        query.pm2 = priceCatcherState.ym2.value
        query.fb = priceCatcherState.allowFallback.value ? 1 : 0
        if (priceCatcherState.cart.value.length > 0) {
          query.c = serializePriceCatcherCartParam(priceCatcherState.cart.value)
        }
      } else {
        query = {
          g: granularity.value,
          y1: year1.value,
          y2: year2.value,
          wm: inputMode.value === 'rm' ? 'r' : 'w',
        }

        if (inputMode.value === 'weight') {
          query.v1 = Number.isFinite(totalValue1.value) ? roundTo(totalValue1.value, 2) : 0
        }

        if (granularity.value === 'm') {
          query.m1 = month1.value
          query.m2 = month2.value
        }

        if (items.value.length > 0) {
          query.b = serializeBasketParam(items.value)
        }
      }

      const location: RouteLocationRaw = {
        name: 'advanced',
        query,
      }

      router.replace(location)
    },
    { deep: true }
  )
}

// Basket mutation helpers
export const addBasketCategory = (code: string): 'added' | 'exists' | 'invalid' => {
  if (!getAdvancedCategory(code)) return 'invalid'
  if (items.value.some((i) => i.code === code)) return 'exists'

  let defaultWeight = 10
  if (inputMode.value === 'rm') {
    defaultWeight = 200
  } else {
    const currentSum = items.value.reduce(
      (acc, it) => acc + (Number.isFinite(it.weight) && it.weight > 0 ? it.weight : 0),
      0
    )
    if (items.value.length === 0) {
      defaultWeight = 100
    } else if (currentSum < 100) {
      defaultWeight = roundTo(100 - currentSum, 1)
    } else {
      defaultWeight = 10
    }
  }

  items.value = [...items.value, { code, weight: defaultWeight }]
  activePresetId.value = null
  return 'added'
}

export const removeBasketCategory = (code: string) => {
  items.value = items.value.filter((i) => i.code !== code)
  activePresetId.value = null
}

export const updateBasketItemWeight = (code: string, weight: number) => {
  const safe = Number.isFinite(weight) && weight >= 0 ? weight : 0
  items.value = items.value.map((i) => (i.code === code ? { ...i, weight: safe } : i))
  activePresetId.value = null
}

export const normalizeBasketWeights = () => {
  if (inputMode.value !== 'weight' || items.value.length === 0) return
  const sum = items.value.reduce(
    (acc, it) => acc + (Number.isFinite(it.weight) && it.weight > 0 ? it.weight : 0),
    0
  )
  if (sum <= 0) {
    equalizeBasketWeights()
    return
  }

  // Round to 1 decimal place and adjust the largest item so sum === 100.0 exactly
  const scaled = items.value.map((it) => ({
    code: it.code,
    weight: roundTo(((it.weight > 0 ? it.weight : 0) / sum) * 100, 1),
  }))
  const roundedSum = roundTo(
    scaled.reduce((acc, it) => acc + it.weight, 0),
    1
  )
  const diff = roundTo(100 - roundedSum, 1)
  if (diff !== 0 && scaled.length > 0) {
    let maxIdx = 0
    for (let i = 1; i < scaled.length; i++) {
      if (scaled[i].weight > scaled[maxIdx].weight) maxIdx = i
    }
    scaled[maxIdx].weight = roundTo(Math.max(0, scaled[maxIdx].weight + diff), 1)
  }

  items.value = scaled
  activePresetId.value = null
}

export const equalizeBasketWeights = () => {
  const n = items.value.length
  if (n === 0) return

  if (inputMode.value === 'rm') {
    const baseTotal =
      items.value.reduce((acc, it) => acc + (it.weight > 0 ? it.weight : 0), 0) ||
      totalValue1.value ||
      1000
    const each = roundTo(baseTotal / n, 2)
    items.value = items.value.map((it) => ({ code: it.code, weight: each }))
  } else {
    const each = roundTo(100 / n, 1)
    const next = items.value.map((it) => ({ code: it.code, weight: each }))
    const sum = roundTo(each * n, 1)
    const diff = roundTo(100 - sum, 1)
    if (diff !== 0) {
      next[0].weight = roundTo(next[0].weight + diff, 1)
    }
    items.value = next
  }
  activePresetId.value = null
}

export const setBasketInputMode = (nextMode: WeightInputMode) => {
  if (inputMode.value === nextMode) return
  const currentSum = items.value.reduce(
    (acc, it) => acc + (Number.isFinite(it.weight) && it.weight > 0 ? it.weight : 0),
    0
  )

  if (nextMode === 'rm') {
    const baseTotal =
      Number.isFinite(totalValue1.value) && totalValue1.value > 0 ? totalValue1.value : 1000
    if (currentSum > 0) {
      items.value = items.value.map((it) => ({
        code: it.code,
        weight: roundTo(baseTotal * ((it.weight > 0 ? it.weight : 0) / currentSum), 2),
      }))
    }
  } else {
    if (currentSum > 0) {
      totalValue1.value = roundTo(currentSum, 2)
      items.value = items.value.map((it) => ({
        code: it.code,
        weight: roundTo(((it.weight > 0 ? it.weight : 0) / currentSum) * 100, 1),
      }))
    }
  }

  inputMode.value = nextMode
}

export const applyBasketPreset = (presetId: string) => {
  const preset = BASKET_PRESETS.find((p) => p.id === presetId)
  if (!preset) return

  totalValue1.value = preset.defaultTotalRm
  if (inputMode.value === 'rm') {
    const sum = preset.items.reduce((acc, i) => acc + i.weight, 0) || 100
    items.value = preset.items.map((i) => ({
      code: i.code,
      weight: roundTo((preset.defaultTotalRm * i.weight) / sum, 2),
    }))
  } else {
    items.value = preset.items.map((i) => ({ ...i }))
  }
  activePresetId.value = preset.id
}

export const clearBasket = () => {
  items.value = []
  activePresetId.value = null
}

export const advancedBasketState = {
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
  showBenchmark,
  chartView,
}
