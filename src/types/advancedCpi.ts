export type AdvancedCategoryLevel = 2 | 3 | 4 | 5

export type AdvancedGranularity = 'y' | 'm'

export type WeightInputMode = 'weight' | 'rm'

export type AdvancedSubMode = 'cpi-basket' | 'pricecatcher'

export interface AdvancedCategory {
  code: string
  digits: AdvancedCategoryLevel
  division: string
  group: string | null
  classCode: string | null
  descEn: string
  descBm: string
  minYear: number
  maxYear: number
  minMonth: string
  maxMonth: string
}

export interface BasketItemInput {
  code: string
  weight: number
}

export interface BasketPreset {
  id: string
  name: string
  shortLabel: string
  description: string
  defaultTotalRm: number
  items: BasketItemInput[]
}

export interface BasketValidRange {
  minYear: number
  maxYear: number
  limitingMinYearCategory?: AdvancedCategory
  minMonth: string
  maxMonth: string
  limitingMinMonthCategory?: AdvancedCategory
}

export interface BasketBreakdownRow {
  category: AdvancedCategory
  rawWeight: number
  share: number // 0..1
  sharePct: number // 0..100
  value1: number
  value2: number
  deltaRm: number
  changePct: number
  contributionPp: number
  cpi1: number
  cpi2: number
}

export interface BasketProgressionPoint {
  key: string | number
  label: string
  tickLabel: string
  basketValue: number
  rebasedIndex: number
  overallValue?: number
  categoryValues: Record<string, number>
}

export interface BasketCalculationResult {
  valid: boolean
  reason?: 'empty' | 'zero-weight' | 'loading-monthly' | 'monthly-error' | 'out-of-range'
  totalValue1: number
  totalValue2: number
  totalDeltaRm: number
  totalChangePct: number
  rebasedIndex2: number
  cagr: number | null
  overallValue2: number | null
  overallChangePct: number | null
  spreadVsOverallPp: number | null
  rows: BasketBreakdownRow[]
  series: BasketProgressionPoint[]
}
