import { reactive } from 'vue'
import { formatTickMonth, pickCategoryText } from '@/i18n'
import { tAdvanced } from '@/i18n/advanced'
import { locale, type Locale } from '@/state/localeState'
import { cpiMalaysia } from '@/assets/data/cpiMalaysia'
import {
  SIMPLE_YTD_MONTHS,
  SIMPLE_YTD_YEAR,
  getAvailableMonthRange,
  getMonthlyCPI as getSimpleMonthlyCPI,
  loadSimpleMonthlyData,
} from '@/services/inflationService'
import {
  MONTH_NAMES,
  calculateCAGR,
  formatMonthLabel,
  formatYearMonth,
  formatYearMonthLabel,
  getAnnualCPI as getDetailedAnnualCPI,
  getAnnualMeta,
  getDivisions,
  getMaxMonthForYear,
  getMonthlyCPI as getDetailedMonthlyCPI,
  loadMonthlyDataset as loadDetailedMonthlyDataset,
  monthlyLoadError as detailedMonthlyLoadError,
  monthlyLoaded as detailedMonthlyLoaded,
  monthlyLoading as detailedMonthlyLoading,
  parseYearMonth,
} from '@/services/detailedInflationService'
import mcoicopTreeJson from '@/assets/data/detailed/mcoicopTree.json'
import cpiDetailedAnnualJson from '@/assets/data/detailed/cpiDetailedAnnual.json'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'
import type {
  DetailedCpiAnnualDataset,
  DetailedCpiMonthlyDataset,
  McoicopTreeData,
} from '@/types/detailedCpi'
import type {
  AdvancedCategory,
  AdvancedCategoryLevel,
  AdvancedGranularity,
  BasketBreakdownRow,
  BasketCalculationResult,
  BasketItemInput,
  BasketPreset,
  BasketProgressionPoint,
  BasketValidRange,
  WeightInputMode,
} from '@/types/advancedCpi'

const treeData = mcoicopTreeJson as unknown as McoicopTreeData
const detailedAnnual = cpiDetailedAnnualJson as unknown as DetailedCpiAnnualDataset

export const DIVISION_TO_INFLATION_TYPE: Record<string, InflationType> = {
  '01': InflationType.Food,
  '02': InflationType.AlcoholTobacco,
  '03': InflationType.Clothing,
  '04': InflationType.Housing,
  '05': InflationType.Furnishing,
  '06': InflationType.Health,
  '07': InflationType.Transport,
  '08': InflationType.Communication,
  '09': InflationType.Recreative,
  '10': InflationType.Education,
  '11': InflationType.RestaurantHotels,
  '12': InflationType.Insurance,
  '13': InflationType.Misc,
}

export const ADVANCED_LEVEL_LABELS: Record<AdvancedCategoryLevel, string> = {
  2: 'Division · 2D',
  3: 'Group · 3D',
  4: 'Class · 4D',
  5: 'Subclass · 5D',
}

export const ADVANCED_LEVEL_SHORT: Record<AdvancedCategoryLevel, string> = {
  2: '2D',
  3: '3D',
  4: '4D',
  5: '5D',
}

// Compute exact annual bounds for each 2D division from cpiMalaysia
const cpiMalaysiaYears = Object.keys(cpiMalaysia)
  .map(Number)
  .filter((y) => Number.isInteger(y))
  .sort((a, b) => a - b)

const getDivisionYearBounds = (
  type: InflationType
): { minYear: number; maxYear: number } => {
  let minYear = 2010
  let maxYear = SIMPLE_YTD_YEAR
  let found = false
  for (const y of cpiMalaysiaYears) {
    if (cpiMalaysia[y]?.[type] !== undefined) {
      if (!found) {
        minYear = y
        found = true
      }
      maxYear = y
    }
  }
  return { minYear, maxYear }
}

// Build unified 342-category registry (13 2D Divisions + 329 3D/4D/5D MCOICOP nodes)
const allCategories: AdvancedCategory[] = []
const categoryMap = new Map<string, AdvancedCategory>()

for (const div of getDivisions()) {
  const inflType = DIVISION_TO_INFLATION_TYPE[div.code]
  if (!inflType) continue
  const { minYear, maxYear } = getDivisionYearBounds(inflType)
  const monthRange = getAvailableMonthRange(inflType, MalaysiaPart.Malaysia)
  const cat: AdvancedCategory = {
    code: div.code,
    digits: 2,
    division: div.code,
    group: null,
    classCode: null,
    descEn: div.descEn,
    descBm: div.descBm,
    minYear,
    maxYear,
    minMonth: monthRange?.minYm ?? `${Math.max(minYear, 1980)}-01`,
    maxMonth: monthRange?.maxYm ?? formatYearMonth(SIMPLE_YTD_YEAR, SIMPLE_YTD_MONTHS),
  }
  allCategories.push(cat)
  categoryMap.set(cat.code, cat)
}

for (const node of treeData.nodes) {
  const cat: AdvancedCategory = {
    code: node.code,
    digits: node.digits,
    division: node.division,
    group: node.group,
    classCode: node.classCode,
    descEn: node.descEn,
    descBm: node.descBm,
    minYear: node.minYear,
    maxYear: node.maxYear,
    minMonth: node.minMonth,
    maxMonth: node.maxMonth,
  }
  allCategories.push(cat)
  categoryMap.set(cat.code, cat)
}

export const ADVANCED_CATEGORY_COUNTS = {
  all: allCategories.length,
  2: allCategories.filter((c) => c.digits === 2).length,
  3: allCategories.filter((c) => c.digits === 3).length,
  4: allCategories.filter((c) => c.digits === 4).length,
  5: allCategories.filter((c) => c.digits === 5).length,
}

export const getAdvancedMeta = () => {
  const dMeta = getAnnualMeta()
  return {
    minYear: cpiMalaysiaYears[0] ?? 1980,
    maxYear: Math.min(dMeta.maxYear, SIMPLE_YTD_YEAR),
    ytdYear: Math.min(dMeta.ytdYear, SIMPLE_YTD_YEAR),
    ytdMonths: Math.min(dMeta.ytdMonths, SIMPLE_YTD_MONTHS),
    latestMonth: formatYearMonth(
      Math.min(dMeta.ytdYear, SIMPLE_YTD_YEAR),
      Math.min(dMeta.ytdMonths, SIMPLE_YTD_MONTHS)
    ),
  }
}

export const getAllAdvancedCategories = (): AdvancedCategory[] => allCategories

export const getAdvancedCategory = (code: string): AdvancedCategory | undefined =>
  categoryMap.get(code)

// Lazy monthly dataset coordination (Simple 2D monthly + Detailed 3D-5D monthly)
let cachedDetailedMonthly: DetailedCpiMonthlyDataset | null = null
let cachedSimpleDates: string[] = []

export const advancedMonthlyState = reactive<{
  loaded: boolean
  loading: boolean
  error: string | null
}>({
  loaded: false,
  loading: false,
  error: null,
})

let pendingMonthlyLoad: Promise<void> | null = null

export const loadAdvancedMonthlyDatasets = async (): Promise<void> => {
  if (advancedMonthlyState.loaded) return
  if (pendingMonthlyLoad) return pendingMonthlyLoad

  advancedMonthlyState.loading = true
  advancedMonthlyState.error = null

  pendingMonthlyLoad = Promise.all([loadSimpleMonthlyData(), loadDetailedMonthlyDataset()])
    .then(([simpleData, detailedData]) => {
      cachedSimpleDates = simpleData.meta.dates
      cachedDetailedMonthly = detailedData
      advancedMonthlyState.loaded = true
      advancedMonthlyState.loading = false
    })
    .catch((err) => {
      advancedMonthlyState.loading = false
      advancedMonthlyState.error =
        err instanceof Error ? err.message : 'Failed to load monthly CPI datasets'
      pendingMonthlyLoad = null
      throw err
    })

  return pendingMonthlyLoad
}

export const isAdvancedMonthlyReady = (): boolean =>
  advancedMonthlyState.loaded || (detailedMonthlyLoaded.value && cachedSimpleDates.length > 0)

export const isAdvancedMonthlyLoading = (): boolean =>
  advancedMonthlyState.loading || detailedMonthlyLoading.value

export const hasAdvancedMonthlyError = (): boolean =>
  Boolean(advancedMonthlyState.error) || detailedMonthlyLoadError.value

// Built-in quick-start presets
export const BASKET_PRESETS: BasketPreset[] = [
  {
    id: 'dosm-2024',
    name: 'Official DOSM CPI 2024',
    shortLabel: 'DOSM 2024 Basket',
    description: 'All 13 COICOP 2018 divisions using official HES 2022 national CPI weights (100%).',
    defaultTotalRm: 3500,
    items: [
      { code: '01', weight: 29.8 },
      { code: '04', weight: 23.2 },
      { code: '07', weight: 11.3 },
      { code: '08', weight: 6.6 },
      { code: '13', weight: 5.8 },
      { code: '05', weight: 4.3 },
      { code: '12', weight: 4.0 },
      { code: '11', weight: 3.4 },
      { code: '09', weight: 3.0 },
      { code: '03', weight: 2.7 },
      { code: '06', weight: 2.7 },
      { code: '02', weight: 1.9 },
      { code: '10', weight: 1.3 },
    ],
  },
  {
    id: 'urban-renter',
    name: 'Urban Renter / Young Adult',
    shortLabel: 'Urban Renter',
    description: 'Typical single city worker: rent, eating out, groceries, petrol, utilities, internet.',
    defaultTotalRm: 3000,
    items: [
      { code: '041', weight: 32 }, // Actual rentals for housing
      { code: '001', weight: 22 }, // Food away from home
      { code: '011', weight: 15 }, // Food at home
      { code: '07222', weight: 10 }, // Petrol
      { code: '045', weight: 8 }, // Electricity, gas & fuel
      { code: '083', weight: 7 }, // Information & communication services
      { code: '131', weight: 6 }, // Personal care
    ],
  },
  {
    id: 'family-household',
    name: 'Malaysian Family Household',
    shortLabel: 'Family Household',
    description: 'Balanced household budget: groceries, housing, utilities, transport, healthcare & education.',
    defaultTotalRm: 6000,
    items: [
      { code: '011', weight: 24 }, // Food at home
      { code: '001', weight: 12 }, // Food away from home
      { code: '04', weight: 22 }, // Housing & utilities
      { code: '07222', weight: 10 }, // Petrol
      { code: '10', weight: 10 }, // Education
      { code: '06', weight: 8 }, // Health
      { code: '08', weight: 6 }, // Communication
      { code: '05', weight: 8 }, // Furnishings & household maintenance
    ],
  },
  {
    id: 'food-commute',
    name: 'Daily Essentials (Food & Commute)',
    shortLabel: 'Daily Essentials',
    description: 'Focused everyday spend on home groceries, eating out, petrol, and electricity.',
    defaultTotalRm: 1500,
    items: [
      { code: '011', weight: 35 }, // Food at home
      { code: '001', weight: 30 }, // Food away from home
      { code: '07222', weight: 20 }, // Petrol
      { code: '0451', weight: 15 }, // Electricity
    ],
  },
]

export const getBasketPresets = (loc: Locale = locale.value): BasketPreset[] =>
  BASKET_PRESETS.map((preset) => {
    const keyMap: Record<string, { label: Parameters<typeof tAdvanced>[0]; desc: Parameters<typeof tAdvanced>[0] }> = {
      'dosm-2024': { label: 'basket.preset.dosm2024.label', desc: 'basket.preset.dosm2024.desc' },
      'urban-renter': { label: 'basket.preset.urbanRenter.label', desc: 'basket.preset.urbanRenter.desc' },
      'family-household': { label: 'basket.preset.familyHousehold.label', desc: 'basket.preset.familyHousehold.desc' },
      'food-commute': { label: 'basket.preset.foodCommute.label', desc: 'basket.preset.foodCommute.desc' },
    }
    const keys = keyMap[preset.id]
    if (!keys) return preset
    return {
      ...preset,
      shortLabel: tAdvanced(keys.label, undefined, loc),
      description: tAdvanced(keys.desc, undefined, loc),
    }
  })

export const searchAdvancedCategories = (
  query: string,
  levelFilter: AdvancedCategoryLevel | 'all' = 'all',
  limit = 45,
  loc: Locale = locale.value
): AdvancedCategory[] => {
  const trimmed = query.trim().toLowerCase()
  const pool =
    levelFilter === 'all'
      ? allCategories
      : allCategories.filter((c) => c.digits === levelFilter)

  if (!trimmed) {
    return levelFilter === 'all' ? pool.slice(0, 13) : pool.slice(0, limit)
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean)
  const scored: Array<{ cat: AdvancedCategory; rank: number }> = []

  for (const cat of pool) {
    const codeLower = cat.code.toLowerCase()
    const enLower = cat.descEn.toLowerCase()
    const bmLower = cat.descBm.toLowerCase()
    const primaryLower = loc === 'ms' ? bmLower : enLower
    const secondaryLower = loc === 'ms' ? enLower : bmLower

    const matchesAll = tokens.every(
      (tok) => codeLower.includes(tok) || enLower.includes(tok) || bmLower.includes(tok)
    )
    if (!matchesAll) continue

    let rank = 5
    if (codeLower === trimmed) rank = 0
    else if (codeLower.startsWith(trimmed)) rank = 1
    else if (primaryLower.startsWith(trimmed) || secondaryLower.startsWith(trimmed)) rank = 2
    else if (primaryLower.includes(trimmed)) rank = 3
    else if (secondaryLower.includes(trimmed)) rank = 4

    scored.push({ cat, rank })
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank
    if (a.cat.digits !== b.cat.digits) return a.cat.digits - b.cat.digits
    return a.cat.code.localeCompare(b.cat.code)
  })

  return scored.slice(0, limit).map((s) => s.cat)
}

export const getCategoryParentPath = (
  cat: AdvancedCategory,
  loc: Locale = locale.value
): string => {
  if (cat.digits === 2) return tAdvanced('adder.mainDivision', undefined, loc)
  const parts: string[] = []
  const div = categoryMap.get(cat.division)
  if (div) parts.push(`${div.code} ${pickCategoryText(div, loc).primary}`)
  if (cat.digits >= 4 && cat.group) {
    const grp = categoryMap.get(cat.group)
    if (grp) parts.push(`${grp.code} ${pickCategoryText(grp, loc).primary}`)
  }
  if (cat.digits === 5 && cat.classCode) {
    const cls = categoryMap.get(cat.classCode)
    if (cls) parts.push(`${cls.code} ${pickCategoryText(cls, loc).primary}`)
  }
  return parts.join(' › ')
}

/**
 * Detects ancestor-descendant overlaps between categories in the basket using MCOICOP
 * hierarchy columns (never string prefix slicing, to correctly handle Group 001 under Div 01).
 */
export const detectBasketOverlaps = (codes: string[]): Map<string, string[]> => {
  const result = new Map<string, string[]>()
  const cats = codes
    .map((c) => categoryMap.get(c))
    .filter((c): c is AdvancedCategory => Boolean(c))

  const isAncestor = (parent: AdvancedCategory, child: AdvancedCategory): boolean => {
    if (parent.digits >= child.digits) return false
    if (parent.digits === 2) return child.division === parent.code
    if (parent.digits === 3) return child.group === parent.code
    if (parent.digits === 4) return child.classCode === parent.code
    return false
  }

  for (let i = 0; i < cats.length; i++) {
    for (let j = 0; j < cats.length; j++) {
      if (i === j) continue
      if (isAncestor(cats[i], cats[j])) {
        const childList = result.get(cats[j].code) ?? []
        childList.push(cats[i].code)
        result.set(cats[j].code, childList)
      }
    }
  }

  return result
}

export const getBasketValidRange = (items: BasketItemInput[]): BasketValidRange | null => {
  const cats = items
    .map((i) => categoryMap.get(i.code))
    .filter((c): c is AdvancedCategory => Boolean(c))

  if (cats.length === 0) return null

  let minYear = -Infinity
  let maxYear = Infinity
  let limitingMinYearCategory: AdvancedCategory | undefined

  let minMonth = ''
  let maxMonth = '9999-99'
  let limitingMinMonthCategory: AdvancedCategory | undefined

  for (const cat of cats) {
    if (cat.minYear > minYear) {
      minYear = cat.minYear
      limitingMinYearCategory = cat
    }
    if (cat.maxYear < maxYear) {
      maxYear = cat.maxYear
    }
    if (!minMonth || cat.minMonth > minMonth) {
      minMonth = cat.minMonth
      limitingMinMonthCategory = cat
    }
    if (cat.maxMonth < maxMonth) {
      maxMonth = cat.maxMonth
    }
  }

  return {
    minYear,
    maxYear,
    limitingMinYearCategory,
    minMonth,
    maxMonth,
    limitingMinMonthCategory,
  }
}

// Single-period CPI lookups for unified 2D + 3D-5D categories
const lookupCategoryAnnualValue = (code: string, year: number): number | undefined => {
  const cat = categoryMap.get(code)
  if (!cat) return undefined
  if (cat.digits === 2) {
    const inflType = DIVISION_TO_INFLATION_TYPE[code]
    return inflType ? cpiMalaysia[year]?.[inflType] : undefined
  }
  return detailedAnnual.series[code]?.[String(year)]
}

const lookupOverallAnnualValue = (year: number): number | undefined => {
  return cpiMalaysia[year]?.total ?? detailedAnnual.overall[String(year)]
}

const lookupCategoryMonthlyValue = (code: string, ym: string): number | undefined => {
  const cat = categoryMap.get(code)
  if (!cat) return undefined
  if (cat.digits === 2) {
    const inflType = DIVISION_TO_INFLATION_TYPE[code]
    if (!inflType) return undefined
    const { year, month } = parseYearMonth(ym)
    return getSimpleMonthlyCPI(year, month, year, month, inflType, MalaysiaPart.Malaysia).cpi1
  }
  return getDetailedMonthlyCPI(ym, ym, code).cpi1
}

const lookupOverallMonthlyValue = (ym: string): number | undefined => {
  const { year, month } = parseYearMonth(ym)
  const simpleVal = getSimpleMonthlyCPI(
    year,
    month,
    year,
    month,
    InflationType.TotalCPI,
    MalaysiaPart.Malaysia
  ).cpi1
  if (simpleVal !== undefined) return simpleVal
  return getDetailedMonthlyCPI(ym, ym, 'overall').cpi1
}

const buildMonthlyKeysBetween = (ym1: string, ym2: string): string[] => {
  const p1 = parseYearMonth(ym1)
  const p2 = parseYearMonth(ym2)
  const total1 = p1.year * 12 + (p1.month - 1)
  const total2 = p2.year * 12 + (p2.month - 1)
  const start = Math.min(total1, total2)
  const end = Math.max(total1, total2)
  const keys: string[] = []
  for (let t = start; t <= end; t++) {
    const y = Math.floor(t / 12)
    const m = (t % 12) + 1
    keys.push(formatYearMonth(y, m))
  }
  return keys
}

export const calculateBasketResult = (params: {
  items: BasketItemInput[]
  inputMode: WeightInputMode
  totalValue1: number
  granularity: AdvancedGranularity
  year1: number
  month1: number
  year2: number
  month2: number
  locale?: Locale
}): BasketCalculationResult => {
  const loc = params.locale ?? locale.value
  const emptyFail = (
    reason: BasketCalculationResult['reason']
  ): BasketCalculationResult => ({
    valid: false,
    reason,
    totalValue1: 0,
    totalValue2: 0,
    totalDeltaRm: 0,
    totalChangePct: 0,
    rebasedIndex2: 100,
    cagr: null,
    overallValue2: null,
    overallChangePct: null,
    spreadVsOverallPp: null,
    rows: [],
    series: [],
  })

  if (params.items.length === 0) return emptyFail('empty')

  if (params.granularity === 'm') {
    if (isAdvancedMonthlyLoading() && !isAdvancedMonthlyReady()) {
      return emptyFail('loading-monthly')
    }
    if (hasAdvancedMonthlyError() && !isAdvancedMonthlyReady()) {
      return emptyFail('monthly-error')
    }
    if (!isAdvancedMonthlyReady()) {
      return emptyFail('loading-monthly')
    }
  }

  if (!Number.isInteger(params.year1) || !Number.isInteger(params.year2)) {
    return emptyFail('out-of-range')
  }

  // Filter valid registered categories with non-negative finite weights
  const resolvedItems: Array<{ category: AdvancedCategory; rawWeight: number }> = []
  let rawWeightSum = 0
  for (const item of params.items) {
    const cat = categoryMap.get(item.code)
    if (!cat) continue
    const w = Number.isFinite(item.weight) && item.weight > 0 ? item.weight : 0
    resolvedItems.push({ category: cat, rawWeight: w })
    rawWeightSum += w
  }

  if (resolvedItems.length === 0) return emptyFail('empty')
  if (rawWeightSum <= 0) return emptyFail('zero-weight')

  const effectiveTotalV1 =
    params.inputMode === 'rm'
      ? rawWeightSum
      : Number.isFinite(params.totalValue1) && params.totalValue1 >= 0
        ? params.totalValue1
        : 0

  const isMonthly = params.granularity === 'm'
  const ym1 = formatYearMonth(params.year1, params.month1)
  const ym2 = formatYearMonth(params.year2, params.month2)

  // Verify endpoint CPI values for all weighted items
  const endpointPairs: Array<{
    category: AdvancedCategory
    rawWeight: number
    share: number
    cpi1: number
    cpi2: number
  }> = []

  for (const entry of resolvedItems) {
    const cpi1 = isMonthly
      ? lookupCategoryMonthlyValue(entry.category.code, ym1)
      : lookupCategoryAnnualValue(entry.category.code, params.year1)
    const cpi2 = isMonthly
      ? lookupCategoryMonthlyValue(entry.category.code, ym2)
      : lookupCategoryAnnualValue(entry.category.code, params.year2)

    if (cpi1 === undefined || cpi2 === undefined || cpi1 <= 0) {
      return emptyFail('out-of-range')
    }

    endpointPairs.push({
      category: entry.category,
      rawWeight: entry.rawWeight,
      share: entry.rawWeight / rawWeightSum,
      cpi1,
      cpi2,
    })
  }

  // Compute Rebased Fixed-Share Laspeyres Basket values
  let totalValue2 = 0
  let rebasedRatioSum = 0
  const rows: BasketBreakdownRow[] = []

  for (const ep of endpointPairs) {
    const v1 = effectiveTotalV1 * ep.share
    const ratio = ep.cpi2 / ep.cpi1
    const v2 = v1 * ratio
    const deltaRm = v2 - v1
    const changePct = (ratio - 1) * 100
    const contributionPp = ep.share * changePct

    totalValue2 += v2
    rebasedRatioSum += ep.share * ratio

    rows.push({
      category: ep.category,
      rawWeight: ep.rawWeight,
      share: ep.share,
      sharePct: ep.share * 100,
      value1: v1,
      value2: v2,
      deltaRm,
      changePct,
      contributionPp,
      cpi1: ep.cpi1,
      cpi2: ep.cpi2,
    })
  }

  const totalDeltaRm = totalValue2 - effectiveTotalV1
  const totalChangePct = (rebasedRatioSum - 1) * 100
  const rebasedIndex2 = rebasedRatioSum * 100

  // Span in years for CAGR
  const spanYears = isMonthly
    ? ((params.year2 - params.year1) * 12 + (params.month2 - params.month1)) / 12
    : params.year2 - params.year1
  const cagr = calculateCAGR(100, rebasedIndex2, spanYears)

  // Official Malaysia Overall CPI benchmark over exact same period
  const overallCpi1 = isMonthly
    ? lookupOverallMonthlyValue(ym1)
    : lookupOverallAnnualValue(params.year1)
  const overallCpi2 = isMonthly
    ? lookupOverallMonthlyValue(ym2)
    : lookupOverallAnnualValue(params.year2)

  let overallValue2: number | null = null
  let overallChangePct: number | null = null
  let spreadVsOverallPp: number | null = null

  if (overallCpi1 !== undefined && overallCpi2 !== undefined && overallCpi1 > 0) {
    const overallRatio = overallCpi2 / overallCpi1
    overallValue2 = effectiveTotalV1 * overallRatio
    overallChangePct = (overallRatio - 1) * 100
    spreadVsOverallPp = totalChangePct - overallChangePct
  }

  // Chronological progression series
  const series: BasketProgressionPoint[] = []

  if (isMonthly) {
    const monthKeys = buildMonthlyKeysBetween(ym1, ym2)
    for (const ym of monthKeys) {
      let ptBasketVal = 0
      let ptRatioSum = 0
      let missing = false
      const categoryValues: Record<string, number> = {}

      for (const ep of endpointPairs) {
        const cpiT = lookupCategoryMonthlyValue(ep.category.code, ym)
        if (cpiT === undefined) {
          missing = true
          break
        }
        const ratioT = cpiT / ep.cpi1
        const catVal = effectiveTotalV1 * ep.share * ratioT
        categoryValues[ep.category.code] = catVal
        ptBasketVal += catVal
        ptRatioSum += ep.share * ratioT
      }

      if (missing) continue

      const overallT = lookupOverallMonthlyValue(ym)
      const overallVal =
        overallCpi1 && overallT !== undefined
          ? effectiveTotalV1 * (overallT / overallCpi1)
          : undefined

      const { year, month } = parseYearMonth(ym)
      series.push({
        key: ym,
        label: formatMonthLabel(year, month, loc),
        tickLabel: formatTickMonth(year, month, loc),
        basketValue: ptBasketVal,
        rebasedIndex: ptRatioSum * 100,
        overallValue: overallVal,
        categoryValues,
      })
    }
  } else {
    const startYear = Math.min(params.year1, params.year2)
    const endYear = Math.max(params.year1, params.year2)
    for (let y = startYear; y <= endYear; y++) {
      let ptBasketVal = 0
      let ptRatioSum = 0
      let missing = false
      const categoryValues: Record<string, number> = {}

      for (const ep of endpointPairs) {
        const cpiT = lookupCategoryAnnualValue(ep.category.code, y)
        if (cpiT === undefined) {
          missing = true
          break
        }
        const ratioT = cpiT / ep.cpi1
        const catVal = effectiveTotalV1 * ep.share * ratioT
        categoryValues[ep.category.code] = catVal
        ptBasketVal += catVal
        ptRatioSum += ep.share * ratioT
      }

      if (missing) continue

      const overallT = lookupOverallAnnualValue(y)
      const overallVal =
        overallCpi1 && overallT !== undefined
          ? effectiveTotalV1 * (overallT / overallCpi1)
          : undefined

      series.push({
        key: y,
        label: String(y),
        tickLabel: String(y),
        basketValue: ptBasketVal,
        rebasedIndex: ptRatioSum * 100,
        overallValue: overallVal,
        categoryValues,
      })
    }
  }

  return {
    valid: true,
    totalValue1: effectiveTotalV1,
    totalValue2,
    totalDeltaRm,
    totalChangePct,
    rebasedIndex2,
    cagr,
    overallValue2,
    overallChangePct,
    spreadVsOverallPp,
    rows,
    series,
  }
}

export {
  MONTH_NAMES,
  formatMonthLabel,
  formatYearMonth,
  formatYearMonthLabel,
  getMaxMonthForYear,
  parseYearMonth,
  getDetailedAnnualCPI,
  cachedDetailedMonthly,
}
