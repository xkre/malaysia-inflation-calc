export interface PriceCatcherMeta {
  generatedAt: string
  minMonth: string
  maxMonth: string
  dates: string[]
  premiseCount: number
  itemCount: number
  districtCount: number
  totalShardBytes: number
}

export interface PriceCatcherItem {
  /** item_code */
  c: number
  /** Display name (cleaned title-case BM) */
  n: string
  /** Unit of measurement (e.g. 1kg, 500 g, sepinggan) */
  u: string
  /** item_group */
  g: string
  /** item_category */
  k: string
  /** English search keywords */
  en: string
}

export interface PriceCatcherPremise {
  /** premise_code */
  c: number
  /** Premise name */
  n: string
  /** Address */
  a: string
  /** Premise type (trimmed) */
  t: string
  /** State */
  s: string
  /** District */
  d: string
  /** District shard filename slug (<state>--<district>) */
  slug: string
  /** Total unique items ever observed at this premise */
  ic: number
  /** Items observed within latest 3 active months of this premise */
  rc: number
  /** First active month index in meta.dates */
  fm: number
  /** Last active month index in meta.dates */
  lm: number
}

/** Tuple: [startMonthIdx, centsPerMonthArray] where 0 = not observed */
export type PriceCatcherSeriesTuple = [number, number[]]

export interface DistrictShard {
  slug: string
  state: string
  district: string
  /** premise_code (string) -> item_code (string) -> [startIdx, cents[]] */
  premises: Record<string, Record<string, PriceCatcherSeriesTuple>>
}

export interface StateAverageShard {
  slug: string
  state: string
  /** item_code (string) -> [startIdx, avgCents[]] across all premises in state */
  items: Record<string, PriceCatcherSeriesTuple>
}

export interface RegionalMedianShard {
  /** item_code (string) -> [startIdx, medianCents[]] across West Malaysia (13 Peninsular states) */
  west: Record<string, PriceCatcherSeriesTuple>
  /** item_code (string) -> [startIdx, medianCents[]] across East Malaysia (Sabah, Sarawak, Labuan) */
  east: Record<string, PriceCatcherSeriesTuple>
}

export interface CartItemInput {
  itemCode: number
  qty: number
}

export type PriceCatcherCategory = 'groceries' | 'eateries'

export type PriceCatcherCartPresetId =
  | 'household-low'
  | 'household-high'
  | 'single-renter'
  | 'university-student'

export interface PriceCatcherCartPreset {
  id: PriceCatcherCartPresetId
  label: string
  description: string
  eateryDescription: string
}

export type PriceResolutionSource =
  | 'premise'
  | 'premise-avg'
  | 'district-type'
  | 'district'
  | 'state-avg'
  | 'region-med'
  | 'missing'

export interface ResolvedItemPrice {
  priceRm: number | null
  source: PriceResolutionSource
  /** Number of surrounding months averaged when source === 'premise-avg' */
  monthsUsed?: number
  /** Region label when source === 'region-med' */
  regionLabel?: 'West MY' | 'East MY'
  /** Last observed YYYY-MM when carried forward beyond 12 months (e.g. discontinued KPDN items) */
  lastObservedYm?: string
}

export interface PremiseCatalogItem {
  item: PriceCatcherItem
  price1Rm: number | null
  price2Rm: number | null
  latestPriceRm: number | null
  inBoth: boolean
  inPremise: boolean
}

export interface CartComparisonRow {
  item: PriceCatcherItem
  qty: number
  unitPrice1: number | null
  source1: PriceResolutionSource
  monthsUsed1?: number
  regionLabel1?: 'West MY' | 'East MY'
  lastObservedYm1?: string
  unitPrice2: number | null
  source2: PriceResolutionSource
  monthsUsed2?: number
  regionLabel2?: 'West MY' | 'East MY'
  lastObservedYm2?: string
  subtotal1: number | null
  subtotal2: number | null
  deltaRm: number | null
  changePct: number | null
  matched: boolean
}

export interface CartProgressionPoint {
  ym: string
  label: string
  tickLabel: string
  totalRm: number
  matchedCount: number
  totalCount: number
  estimatedCount: number
}

export interface CartCalculationResult {
  ready: boolean
  matchedCount: number
  totalCount: number
  averagedCount1: number
  averagedCount2: number
  estimatedCount1: number
  estimatedCount2: number
  stateAvgCount1: number
  stateAvgCount2: number
  regionMedCount1: number
  regionMedCount2: number
  total1Rm: number
  total2Rm: number
  full1Rm: number
  full2Rm: number
  deltaRm: number
  changePct: number | null
  cagr: number | null
  rows: CartComparisonRow[]
  series: CartProgressionPoint[]
}
