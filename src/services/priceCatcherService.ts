import { reactive } from 'vue'
import { formatTickMonth } from '@/i18n'
import { tAdvanced } from '@/i18n/advanced'
import { locale, type Locale } from '@/state/localeState'
import {
  calculateCAGR,
  formatMonthLabel,
  parseYearMonth,
} from '@/services/detailedInflationService'
import type {
  CartCalculationResult,
  CartComparisonRow,
  CartItemInput,
  CartProgressionPoint,
  DistrictShard,
  PremiseCatalogItem,
  PriceCatcherCartPreset,
  PriceCatcherCartPresetId,
  PriceCatcherCategory,
  PriceCatcherItem,
  PriceCatcherMeta,
  PriceCatcherPremise,
  PriceCatcherSeriesTuple,
  PriceResolutionSource,
  RegionalMedianShard,
  ResolvedItemPrice,
  StateAverageShard,
} from '@/types/priceCatcher'

const DATA_BASE = `${import.meta.env.BASE_URL}data/pricecatcher`
const EAST_MALAYSIA_SLUGS = new Set(['sabah', 'sarawak', 'w-p-labuan'])
const EATERY_PREMISE_TYPES = new Set([
  'Restoran Melayu',
  'Restoran India Muslim',
  'Restoran Cina',
  'Medan Selera',
  'Foodcourt',
])

export const getPremiseMainCategory = (premiseType: string): PriceCatcherCategory =>
  EATERY_PREMISE_TYPES.has(premiseType.trim()) ? 'eateries' : 'groceries'

let metaData: PriceCatcherMeta | null = null
let itemsList: PriceCatcherItem[] = []
let premisesList: PriceCatcherPremise[] = []
let itemMap = new Map<number, PriceCatcherItem>()
let premiseMap = new Map<number, PriceCatcherPremise>()
let dateToIdx = new Map<string, number>()
let statesList: string[] = []
let districtsByState = new Map<string, string[]>()
let premisesByStateDistrict = new Map<string, PriceCatcherPremise[]>()
let premisesByCategory: Record<PriceCatcherCategory, PriceCatcherPremise[]> = {
  groceries: [],
  eateries: [],
}
let statesByCategory: Record<PriceCatcherCategory, string[]> = {
  groceries: [],
  eateries: [],
}
let districtsByStateCategory: Record<PriceCatcherCategory, Map<string, string[]>> = {
  groceries: new Map(),
  eateries: new Map(),
}
let premisesByStateDistrictCategory: Record<
  PriceCatcherCategory,
  Map<string, PriceCatcherPremise[]>
> = {
  groceries: new Map(),
  eateries: new Map(),
}
let districtCountsByCategory: Record<PriceCatcherCategory, number> = {
  groceries: 0,
  eateries: 0,
}

const districtShardCache = new Map<string, DistrictShard>()
const pendingShardPromises = new Map<string, Promise<DistrictShard>>()
const stateShardCache = new Map<string, StateAverageShard>()
const pendingStateShardPromises = new Map<string, Promise<StateAverageShard>>()
let regionalMedianShard: RegionalMedianShard | null = null

export const getStateSlugFromDistrictSlug = (districtSlug: string): string =>
  districtSlug.split('--')[0] || districtSlug

export const getRegionKeyForStateSlug = (stateSlug: string): 'west' | 'east' =>
  EAST_MALAYSIA_SLUGS.has(stateSlug) ? 'east' : 'west'

export const priceCatcherLookupState = reactive<{
  loaded: boolean
  loading: boolean
  error: string | null
  errorCode: 'lookup-load' | 'lookup-generic' | 'gzip-unsupported' | null
  shardVersion: number
  loadingShardSlug: string | null
  shardError: string | null
  shardErrorCode: 'shard-load' | 'shard-generic' | 'gzip-unsupported' | null
  shardErrorSlug: string | null
}>({
  loaded: false,
  loading: false,
  error: null,
  errorCode: null,
  shardVersion: 0,
  loadingShardSlug: null,
  shardError: null,
  shardErrorCode: null,
  shardErrorSlug: null,
})

let pendingLookupPromise: Promise<void> | null = null

export const loadPriceCatcherLookups = async (): Promise<void> => {
  if (priceCatcherLookupState.loaded) return
  if (pendingLookupPromise) return pendingLookupPromise

  priceCatcherLookupState.loading = true
  priceCatcherLookupState.error = null
  priceCatcherLookupState.errorCode = null

  pendingLookupPromise = Promise.all([
    fetch(`${DATA_BASE}/meta.json`),
    fetch(`${DATA_BASE}/lookup_item.json`),
    fetch(`${DATA_BASE}/lookup_premise.json`),
    fetch(`${DATA_BASE}/regions.json.gz`).catch(() => null),
  ])
    .then(async ([metaRes, itemRes, premiseRes, regionRes]) => {
      if (!metaRes.ok || !itemRes.ok || !premiseRes.ok) {
        throw Object.assign(new Error('lookup-load'), { pcCode: 'lookup-load' as const })
      }
      const [meta, items, premises] = (await Promise.all([
        metaRes.json(),
        itemRes.json(),
        premiseRes.json(),
      ])) as [PriceCatcherMeta, PriceCatcherItem[], PriceCatcherPremise[]]

      if (regionRes && regionRes.ok) {
        try {
          regionalMedianShard = await decodeMaybeGzippedJson<RegionalMedianShard>(regionRes)
        } catch {
          regionalMedianShard = null
        }
      }

      metaData = meta
      itemsList = items
      premisesList = premises

      itemMap = new Map(items.map((it) => [it.c, it]))
      premiseMap = new Map(premises.map((pr) => [pr.c, pr]))
      dateToIdx = new Map(meta.dates.map((ym, idx) => [ym, idx]))

      const stSet = new Set<string>()
      const distMap = new Map<string, Set<string>>()
      const sdMap = new Map<string, PriceCatcherPremise[]>()

      const catPremises: Record<PriceCatcherCategory, PriceCatcherPremise[]> = {
        groceries: [],
        eateries: [],
      }
      const catStates: Record<PriceCatcherCategory, Set<string>> = {
        groceries: new Set(),
        eateries: new Set(),
      }
      const catDistMap: Record<PriceCatcherCategory, Map<string, Set<string>>> = {
        groceries: new Map(),
        eateries: new Map(),
      }
      const catSdMap: Record<PriceCatcherCategory, Map<string, PriceCatcherPremise[]>> = {
        groceries: new Map(),
        eateries: new Map(),
      }
      const catDistrictKeys: Record<PriceCatcherCategory, Set<string>> = {
        groceries: new Set(),
        eateries: new Set(),
      }

      for (const p of premises) {
        stSet.add(p.s)
        if (!distMap.has(p.s)) distMap.set(p.s, new Set())
        distMap.get(p.s)!.add(p.d)

        const sdKey = `${p.s}||${p.d}`
        if (!sdMap.has(sdKey)) sdMap.set(sdKey, [])
        sdMap.get(sdKey)!.push(p)

        const cat = getPremiseMainCategory(p.t)
        catPremises[cat].push(p)
        catStates[cat].add(p.s)
        catDistrictKeys[cat].add(sdKey)
        if (!catDistMap[cat].has(p.s)) catDistMap[cat].set(p.s, new Set())
        catDistMap[cat].get(p.s)!.add(p.d)
        if (!catSdMap[cat].has(sdKey)) catSdMap[cat].set(sdKey, [])
        catSdMap[cat].get(sdKey)!.push(p)
      }

      statesList = Array.from(stSet).sort((a, b) => a.localeCompare(b))
      districtsByState = new Map(
        Array.from(distMap.entries()).map(([s, dSet]) => [
          s,
          Array.from(dSet).sort((a, b) => a.localeCompare(b)),
        ])
      )
      premisesByStateDistrict = sdMap
      premisesByCategory = catPremises
      statesByCategory = {
        groceries: Array.from(catStates.groceries).sort((a, b) => a.localeCompare(b)),
        eateries: Array.from(catStates.eateries).sort((a, b) => a.localeCompare(b)),
      }
      districtsByStateCategory = {
        groceries: new Map(
          Array.from(catDistMap.groceries.entries()).map(([s, dSet]) => [
            s,
            Array.from(dSet).sort((a, b) => a.localeCompare(b)),
          ])
        ),
        eateries: new Map(
          Array.from(catDistMap.eateries.entries()).map(([s, dSet]) => [
            s,
            Array.from(dSet).sort((a, b) => a.localeCompare(b)),
          ])
        ),
      }
      premisesByStateDistrictCategory = catSdMap
      districtCountsByCategory = {
        groceries: catDistrictKeys.groceries.size,
        eateries: catDistrictKeys.eateries.size,
      }

      priceCatcherLookupState.loaded = true
      priceCatcherLookupState.loading = false
    })
    .catch((err) => {
      priceCatcherLookupState.loading = false
      const code = (err as { pcCode?: string })?.pcCode
      if (code === 'gzip-unsupported') {
        priceCatcherLookupState.errorCode = 'gzip-unsupported'
        priceCatcherLookupState.error = tAdvanced('pc.errGzipUnsupported')
      } else if (code === 'lookup-load') {
        priceCatcherLookupState.errorCode = 'lookup-load'
        priceCatcherLookupState.error = tAdvanced('pc.errLookupLoad')
      } else {
        priceCatcherLookupState.errorCode = 'lookup-generic'
        priceCatcherLookupState.error =
          err instanceof Error ? err.message : tAdvanced('pc.errLookupGeneric')
      }
      pendingLookupPromise = null
      throw err
    })

  return pendingLookupPromise
}

/**
 * Fetches and decodes a pre-gzipped district shard (.json.gz).
 * Transparently supports both raw gzip bytes (via browser DecompressionStream)
 * and already-decompressed responses (when a host auto-decodes Content-Encoding: gzip).
 */
const decodeMaybeGzippedJson = async <T>(response: Response): Promise<T> => {
  const buf = await response.arrayBuffer()
  const bytes = new Uint8Array(buf)

  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
  if (isGzip) {
    if (typeof DecompressionStream === 'undefined') {
      throw Object.assign(new Error('gzip-unsupported'), { pcCode: 'gzip-unsupported' as const })
    }
    const ds = new DecompressionStream('gzip')
    const stream = new Blob([bytes]).stream().pipeThrough(ds)
    const text = await new Response(stream).text()
    return JSON.parse(text) as T
  }

  const text = new TextDecoder('utf-8').decode(bytes)
  return JSON.parse(text) as T
}

export const loadStateAverageShard = async (
  stateSlug: string
): Promise<StateAverageShard> => {
  const cached = stateShardCache.get(stateSlug)
  if (cached) return cached

  const inflight = pendingStateShardPromises.get(stateSlug)
  if (inflight) return inflight

  const promise = fetch(`${DATA_BASE}/states/${encodeURIComponent(stateSlug)}.json.gz`)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`State average shard (${stateSlug}) could not be loaded.`)
      }
      const shard = await decodeMaybeGzippedJson<StateAverageShard>(res)
      stateShardCache.set(stateSlug, shard)
      priceCatcherLookupState.shardVersion += 1
      pendingStateShardPromises.delete(stateSlug)
      return shard
    })
    .catch((err) => {
      pendingStateShardPromises.delete(stateSlug)
      throw err
    })

  pendingStateShardPromises.set(stateSlug, promise)
  return promise
}

export const loadDistrictShard = async (slug: string): Promise<DistrictShard> => {
  const stateSlug = getStateSlugFromDistrictSlug(slug)
  // Preload state average shard in parallel (non-fatal fallback tier)
  loadStateAverageShard(stateSlug).catch(() => {})

  const cached = districtShardCache.get(slug)
  if (cached) return cached

  const inflight = pendingShardPromises.get(slug)
  if (inflight) return inflight

  priceCatcherLookupState.loadingShardSlug = slug
  priceCatcherLookupState.shardError = null
  priceCatcherLookupState.shardErrorCode = null
  priceCatcherLookupState.shardErrorSlug = null

  const promise = fetch(`${DATA_BASE}/districts/${encodeURIComponent(slug)}.json.gz`)
    .then(async (res) => {
      if (!res.ok) {
        throw Object.assign(new Error('shard-load'), { pcCode: 'shard-load' as const })
      }
      const shard = await decodeMaybeGzippedJson<DistrictShard>(res)
      districtShardCache.set(slug, shard)
      if (priceCatcherLookupState.loadingShardSlug === slug) {
        priceCatcherLookupState.loadingShardSlug = null
      }
      priceCatcherLookupState.shardVersion += 1
      pendingShardPromises.delete(slug)
      return shard
    })
    .catch((err) => {
      if (priceCatcherLookupState.loadingShardSlug === slug) {
        priceCatcherLookupState.loadingShardSlug = null
      }
      const code = (err as { pcCode?: string })?.pcCode
      if (code === 'gzip-unsupported') {
        priceCatcherLookupState.shardErrorCode = 'gzip-unsupported'
        priceCatcherLookupState.shardError = tAdvanced('pc.errGzipUnsupported')
      } else if (code === 'shard-load') {
        priceCatcherLookupState.shardErrorCode = 'shard-load'
        priceCatcherLookupState.shardErrorSlug = slug
        priceCatcherLookupState.shardError = tAdvanced('pc.errShardLoad', { slug })
      } else {
        priceCatcherLookupState.shardErrorCode = 'shard-generic'
        priceCatcherLookupState.shardError =
          err instanceof Error ? err.message : tAdvanced('pc.errShardGeneric')
      }
      pendingShardPromises.delete(slug)
      throw err
    })

  pendingShardPromises.set(slug, promise)
  return promise
}

export const getCachedDistrictShard = (slug: string): DistrictShard | undefined => {
  // Touch reactive counter so Vue computed properties refresh once a shard resolves
  void priceCatcherLookupState.shardVersion
  return districtShardCache.get(slug)
}

export const getPriceCatcherMeta = (): PriceCatcherMeta | null => metaData
export const getPriceCatcherStates = (category?: PriceCatcherCategory): string[] =>
  category ? statesByCategory[category] : statesList
export const getPriceCatcherDistricts = (
  state: string,
  category?: PriceCatcherCategory
): string[] =>
  category
    ? (districtsByStateCategory[category].get(state) ?? [])
    : (districtsByState.get(state) ?? [])
export const getPriceCatcherPremises = (
  state: string,
  district: string,
  category?: PriceCatcherCategory
): PriceCatcherPremise[] => {
  const key = `${state}||${district}`
  return category
    ? (premisesByStateDistrictCategory[category].get(key) ?? [])
    : (premisesByStateDistrict.get(key) ?? [])
}
export const getPriceCatcherPremisesByCategory = (
  category: PriceCatcherCategory
): PriceCatcherPremise[] => premisesByCategory[category]
export const getPriceCatcherCategoryStats = (): Record<
  PriceCatcherCategory,
  { premiseCount: number; districtCount: number }
> => ({
  groceries: {
    premiseCount: premisesByCategory.groceries.length,
    districtCount: districtCountsByCategory.groceries,
  },
  eateries: {
    premiseCount: premisesByCategory.eateries.length,
    districtCount: districtCountsByCategory.eateries,
  },
})
export const getAllPriceCatcherPremises = (): PriceCatcherPremise[] => premisesList
export const getPriceCatcherPremiseByCode = (code: number): PriceCatcherPremise | undefined =>
  premiseMap.get(code)
export const getPriceCatcherItemByCode = (code: number): PriceCatcherItem | undefined =>
  itemMap.get(code)
export const getAllPriceCatcherItems = (): PriceCatcherItem[] => itemsList

export const getDateIndex = (ym: string): number | undefined => dateToIdx.get(ym)

const lookupTupleCents = (
  tuple: PriceCatcherSeriesTuple | undefined,
  monthIdx: number
): number | null => {
  if (!tuple) return null
  const [startIdx, arr] = tuple
  const rel = monthIdx - startIdx
  if (rel < 0 || rel >= arr.length) return null
  const cents = arr[rel]
  return cents > 0 ? cents : null
}

const getLatestTupleCents = (tuple: PriceCatcherSeriesTuple | undefined): number | null => {
  if (!tuple) return null
  const [, arr] = tuple
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] > 0) return arr[i]
  }
  return null
}

const median = (nums: number[]): number | null => {
  if (nums.length === 0) return null
  const sorted = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Averages observed prices at the exact same premise across surrounding months
 * using progressive windows (+/-3m -> +/-6m -> +/-12m, up to 1 full year) so
 * missing single/multi-month gaps smooth out without jumpy transitions.
 */
const lookupPremiseMultiMonthAvg = (
  tuple: PriceCatcherSeriesTuple | undefined,
  monthIdx: number
): { cents: number; monthsUsed: number } | null => {
  if (!tuple) return null

  for (const radius of [3, 6, 12]) {
    let sum = 0
    let count = 0
    for (let offset = -radius; offset <= radius; offset++) {
      if (offset === 0) continue
      const c = lookupTupleCents(tuple, monthIdx + offset)
      if (c !== null) {
        sum += c
        count += 1
      }
    }
    if (count > 0) {
      return { cents: Math.round(sum / count), monthsUsed: count }
    }
  }

  return null
}

const lookupDistrictMedianCents = (
  premiseCode: number,
  itemCode: number,
  monthIdx: number,
  shard: DistrictShard
): { cents: number; source: 'district-type' | 'district' } | null => {
  const targetPremise = premiseMap.get(premiseCode)
  const targetType = targetPremise?.t
  const itemKey = String(itemCode)

  const collectAtMonth = (mIdx: number) => {
    const sameTypePrices: number[] = []
    const allDistrictPrices: number[] = []
    for (const [pStr, pItems] of Object.entries(shard.premises)) {
      const cents = lookupTupleCents(pItems[itemKey], mIdx)
      if (cents === null) continue
      allDistrictPrices.push(cents)
      if (targetType) {
        const pInfo = premiseMap.get(Number(pStr))
        if (pInfo && pInfo.t === targetType) {
          sameTypePrices.push(cents)
        }
      }
    }
    return { sameTypePrices, allDistrictPrices }
  }

  // Try exact month first, then smooth across +/-3m and +/-6m in the district
  for (const radius of [0, 3, 6]) {
    const sameTypeAll: number[] = []
    const districtAll: number[] = []
    for (let offset = -radius; offset <= radius; offset++) {
      const { sameTypePrices, allDistrictPrices } = collectAtMonth(monthIdx + offset)
      sameTypeAll.push(...sameTypePrices)
      districtAll.push(...allDistrictPrices)
    }
    const sameTypeMed = median(sameTypeAll)
    if (sameTypeMed !== null) {
      return { cents: Math.round(sameTypeMed), source: 'district-type' }
    }
    const districtMed = median(districtAll)
    if (districtMed !== null) {
      return { cents: Math.round(districtMed), source: 'district' }
    }
  }

  return null
}

const lookupStateAverageCents = (
  stateShard: StateAverageShard | undefined,
  itemCode: number,
  monthIdx: number
): { cents: number; monthsUsed?: number } | null => {
  if (!stateShard) return null
  const tuple = stateShard.items[String(itemCode)]
  if (!tuple) return null

  const exact = lookupTupleCents(tuple, monthIdx)
  if (exact !== null) {
    return { cents: exact }
  }

  for (const radius of [3, 6, 12]) {
    let sum = 0
    let count = 0
    for (let offset = -radius; offset <= radius; offset++) {
      if (offset === 0) continue
      const c = lookupTupleCents(tuple, monthIdx + offset)
      if (c !== null) {
        sum += c
        count += 1
      }
    }
    if (count > 0) {
      return { cents: Math.round(sum / count), monthsUsed: count }
    }
  }

  return null
}

const lookupRegionalMedianCents = (
  stateSlug: string,
  itemCode: number,
  monthIdx: number
): { cents: number; regionLabel: 'west' | 'east'; lastObservedYm?: string } | null => {
  if (!regionalMedianShard) return null
  const regionKey = getRegionKeyForStateSlug(stateSlug)
  const regionLabel: 'west' | 'east' = regionKey === 'east' ? 'east' : 'west'
  const tuple = regionalMedianShard[regionKey]?.[String(itemCode)]
  if (!tuple) return null

  const exact = lookupTupleCents(tuple, monthIdx)
  if (exact !== null) {
    return { cents: exact, regionLabel }
  }

  for (const radius of [3, 6, 12]) {
    const vals: number[] = []
    for (let offset = -radius; offset <= radius; offset++) {
      if (offset === 0) continue
      const c = lookupTupleCents(tuple, monthIdx + offset)
      if (c !== null) vals.push(c)
    }
    const med = median(vals)
    if (med !== null) {
      return { cents: Math.round(med), regionLabel }
    }
  }

  // Carry-forward / nearest-3-month regional median for items paused/discontinued by KPDN
  // (e.g. Gardenia / Massimo breads whose last KPDN survey was Jul 2025)
  const [startIdx, arr] = tuple
  const nearest: Array<{ dist: number; idx: number; cents: number }> = []
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > 0) {
      const mIdx = startIdx + i
      nearest.push({ dist: Math.abs(mIdx - monthIdx), idx: mIdx, cents: arr[i] })
    }
  }
  if (nearest.length === 0) return null

  nearest.sort((a, b) => a.dist - b.dist || b.idx - a.idx)
  const sample = nearest.slice(0, 3)
  const med = median(sample.map((x) => x.cents))
  if (med === null) return null

  const closestYm = metaData?.dates[sample[0].idx]
  return {
    cents: Math.round(med),
    regionLabel,
    lastObservedYm: closestYm,
  }
}

/**
 * Resolves a monthly item price for a premise at monthIdx without jumpy cliffs:
 *  1. Exact premise price at monthIdx ('premise')
 *  2. Multi-month average at the same premise (+/-3m -> +/-6m -> +/-12m, up to 1 year) ('premise-avg')
 *  3. If allowFallback: same-district + same-type median ('district-type') or district median ('district')
 *  4. If allowFallback: state monthly average ('state-avg') when 1y premise & district are unavailable
 *  5. If allowFallback: West/East Malaysia regional median ('region-med'), carrying forward nearest
 *     3-month regional median for standardized or paused KPDN items (e.g. Gardenia bread after Jul 2025)
 */
export const resolveItemPriceAtMonth = (
  premiseCode: number,
  itemCode: number,
  monthIdx: number,
  shard: DistrictShard,
  allowFallback: boolean
): ResolvedItemPrice => {
  const premiseTuple = shard.premises[String(premiseCode)]?.[String(itemCode)]
  const exactCents = lookupTupleCents(premiseTuple, monthIdx)
  if (exactCents !== null) {
    return { priceRm: exactCents / 100, source: 'premise' }
  }

  // Smooth using the same premise's multi-month average (up to 1 year) before other premises
  const multiMonthAvg = lookupPremiseMultiMonthAvg(premiseTuple, monthIdx)
  if (multiMonthAvg !== null) {
    return {
      priceRm: multiMonthAvg.cents / 100,
      source: 'premise-avg',
      monthsUsed: multiMonthAvg.monthsUsed,
    }
  }

  if (!allowFallback) {
    return { priceRm: null, source: 'missing' }
  }

  const distFallback = lookupDistrictMedianCents(premiseCode, itemCode, monthIdx, shard)
  if (distFallback !== null) {
    return { priceRm: distFallback.cents / 100, source: distFallback.source }
  }

  const stateSlug = getStateSlugFromDistrictSlug(shard.slug)
  const stateShard = stateShardCache.get(stateSlug)
  const stateFallback = lookupStateAverageCents(stateShard, itemCode, monthIdx)
  if (stateFallback !== null) {
    return {
      priceRm: stateFallback.cents / 100,
      source: 'state-avg',
      monthsUsed: stateFallback.monthsUsed,
    }
  }

  const regionFallback = lookupRegionalMedianCents(stateSlug, itemCode, monthIdx)
  if (regionFallback !== null) {
    return {
      priceRm: regionFallback.cents / 100,
      source: 'region-med',
      regionLabel: regionFallback.regionLabel,
      lastObservedYm: regionFallback.lastObservedYm,
    }
  }

  return { priceRm: null, source: 'missing' }
}

/**
 * Builds the item catalog available at the selected premise, enriched with
 * prices at ym1 and ym2 so users immediately see what is stocked & comparable.
 */
export const getCatalogForPremise = (
  premiseCode: number,
  shard: DistrictShard,
  ym1: string,
  ym2: string,
  allowFallback: boolean
): PremiseCatalogItem[] => {
  const premiseItems = shard.premises[String(premiseCode)] ?? {}
  const idx1 = dateToIdx.get(ym1)
  const idx2 = dateToIdx.get(ym2)
  const results: PremiseCatalogItem[] = []

  for (const [itemCodeStr, tuple] of Object.entries(premiseItems)) {
    const itemCode = Number(itemCodeStr)
    const item = itemMap.get(itemCode)
    if (!item) continue

    const res1 =
      idx1 !== undefined
        ? resolveItemPriceAtMonth(premiseCode, itemCode, idx1, shard, allowFallback)
        : { priceRm: null, source: 'missing' as PriceResolutionSource }
    const res2 =
      idx2 !== undefined
        ? resolveItemPriceAtMonth(premiseCode, itemCode, idx2, shard, allowFallback)
        : { priceRm: null, source: 'missing' as PriceResolutionSource }
    const latestCents = getLatestTupleCents(tuple)

    results.push({
      item,
      price1Rm: res1.priceRm,
      price2Rm: res2.priceRm,
      latestPriceRm: latestCents !== null ? latestCents / 100 : null,
      inBoth: res1.priceRm !== null && res2.priceRm !== null,
      inPremise: true,
    })
  }

  results.sort((a, b) => {
    if (a.inBoth !== b.inBoth) return a.inBoth ? -1 : 1
    if ((a.price2Rm !== null) !== (b.price2Rm !== null)) return a.price2Rm !== null ? -1 : 1
    return a.item.n.localeCompare(b.item.n)
  })

  return results
}

export const searchPremiseCatalog = (
  catalog: PremiseCatalogItem[],
  query: string,
  groupFilter: string,
  filterField: 'g' | 'k' = 'g'
): PremiseCatalogItem[] => {
  const trimmed = query.trim().toLowerCase()
  const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : []

  const filtered = catalog.filter((entry) => {
    if (groupFilter !== 'all' && entry.item[filterField] !== groupFilter) return false
    if (tokens.length === 0) return true
    const haystack =
      `${entry.item.n} ${entry.item.k} ${entry.item.g} ${entry.item.u} ${entry.item.en} ${entry.item.c}`.toLowerCase()
    return tokens.every((tok) => haystack.includes(tok))
  })

  return filtered.slice(0, 80)
}

export const PRICE_CATCHER_PRESETS: PriceCatcherCartPreset[] = [
  {
    id: 'household-low',
    label: 'Household (Low-Income)',
    description:
      'Value-conscious family of 4 (2 parents + 2 kids): 10kg rice, chicken, value fish (kembung/cencaru), veggies, local fruit, 5kg cooking oil, sauces, 30-egg trays, value diapers & formula, and family toiletries.',
    eateryDescription:
      'Value family meal out (2 parents + 2 kids): 4 rice meals, 4 chicken/everyday dishes, eggs, shared veggies, noodles/roti & 4 value drinks.',
  },
  {
    id: 'household-high',
    label: 'Household (High-Income)',
    description:
      'Upgraded family of 4 (2 parents + 2 kids): basmathi/premium rice, beef/lamb, siakap/tenggiri/prawns, imported fruit, fresh milk, juice, yogurt, corn oil, premium diapers & formula, and larger toiletries.',
    eateryDescription:
      'Full family table spread (2 parents + 2 kids): rice/briyani, whole fish (siakap/bawal), prawns/squid, meat/tomyam, veggies, specialty noodles, fresh juices & iced drinks.',
  },
  {
    id: 'single-renter',
    label: 'Single Renter',
    description:
      'Solo home-cooking & daily essentials: rice, chicken, fish, veggies, onions, fruit, cooking oil, sauces, flour, sugar, eggs, bread, dishwashing soap, laundry powder & toiletries.',
    eateryDescription:
      'Solo dining with occasional splurges: rice & noodle staples, fish/seafood or meat dish, veggies, fresh fruit juice & regular drink.',
  },
  {
    id: 'university-student',
    label: 'University Student',
    description:
      'Campus dorm essentials: instant noodles, bread, eggs, 3-in-1 coffee, Milo, canned sardines, peanut butter, toiletries & laundry powder.',
    eateryDescription:
      'Basic student meals: nasi lemak/goreng, roti canai or fried noodles, egg/chicken side & basic teh/air kosong.',
  },
]

export const getPriceCatcherPresets = (
  loc: Locale = locale.value
): PriceCatcherCartPreset[] =>
  PRICE_CATCHER_PRESETS.map((preset) => {
    const keyMap: Record<
      PriceCatcherCartPresetId,
      {
        label: Parameters<typeof tAdvanced>[0]
        desc: Parameters<typeof tAdvanced>[0]
        eateryDesc: Parameters<typeof tAdvanced>[0]
      }
    > = {
      'household-low': {
        label: 'pc.preset.householdLow.label',
        desc: 'pc.preset.householdLow.desc',
        eateryDesc: 'pc.preset.householdLow.eateryDesc',
      },
      'household-high': {
        label: 'pc.preset.householdHigh.label',
        desc: 'pc.preset.householdHigh.desc',
        eateryDesc: 'pc.preset.householdHigh.eateryDesc',
      },
      'single-renter': {
        label: 'pc.preset.singleRenter.label',
        desc: 'pc.preset.singleRenter.desc',
        eateryDesc: 'pc.preset.singleRenter.eateryDesc',
      },
      'university-student': {
        label: 'pc.preset.universityStudent.label',
        desc: 'pc.preset.universityStudent.desc',
        eateryDesc: 'pc.preset.universityStudent.eateryDesc',
      },
    }
    const keys = keyMap[preset.id]
    return {
      ...preset,
      label: tAdvanced(keys.label, undefined, loc),
      description: tAdvanced(keys.desc, undefined, loc),
      eateryDescription: tAdvanced(keys.eateryDesc, undefined, loc),
    }
  })

interface PresetSlotRule {
  categories: string[]
  requireKeywords?: string[]
  preferKeywords?: string[]
  qty: number
}

const GROCERY_PRESET_SLOTS: Record<PriceCatcherCartPresetId, PresetSlotRule[]> = {
  'household-low': [
    // Staples & breakfast (value-conscious family of 4: 2 parents + 2 kids)
    { categories: ['beras'], preferKeywords: ['sst5%', 'cap rambutan', 'cap jati', '10 kg', '10kg'], qty: 1 },
    { categories: ['roti'], preferKeywords: ['original classic', 'wholemeal', 'gardenia', 'massimo'], qty: 2 },
    { categories: ['telur'], preferKeywords: ['30 biji', 'gred c', 'gred b', 'gred a'], qty: 2 },
    {
      categories: ['mi segera', 'makanan segera', 'bihun'],
      preferKeywords: ['maggi', 'kari', 'cintan', 'mi sedap'],
      qty: 2,
    },
    { categories: ['sapuan (spreads)'], preferKeywords: ['planta', 'marjerin', 'seri kaya', 'mentega kacang'], qty: 1 },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['teh', 'kopi', 'nescafe', 'indocafe'],
      preferKeywords: ['teh boh', 'kapal api', 'nescafe 3 in 1', 'kopi'],
      qty: 1,
    },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['milo', 'horlicks', 'nestum', 'oat'],
      preferKeywords: ['900 g', '1kg', 'milo 3 in 1', 'milo', 'horlicks'],
      qty: 1,
    },
    {
      categories: ['krimer dan susu tepung', 'tersedia minum'],
      preferKeywords: ['krimer', 'susu pekat', 'dutch lady', '1 liter', 'susu'],
      qty: 2,
    },
    // Fresh produce (value proteins & local produce)
    { categories: ['ayam'], preferKeywords: ['bersih - standard', 'bersih'], qty: 3 },
    { categories: ['bahan laut', 'ikan darat'], preferKeywords: ['kembung', 'cencaru', 'selar', 'selayang', 'ikan'], qty: 2 },
    { categories: ['sayur-sayuran'], preferKeywords: ['sawi', 'bayam', 'kangkung', 'kobis'], qty: 3 },
    { categories: ['sayur-sayuran'], preferKeywords: ['timun', 'tomato', 'kacang panjang', 'taugeh'], qty: 2 },
    { categories: ['bawang'], preferKeywords: ['bawang besar', 'bawang merah', 'bawang putih'], qty: 2 },
    { categories: ['buah-buahan'], preferKeywords: ['pisang', 'betik', 'tembikai', 'jambu'], qty: 2 },
    // Cooking oil & pantry cooking materials
    {
      categories: ['minyak dan lemak'],
      requireKeywords: ['minyak masak'],
      preferKeywords: ['5 kg', '5kg', 'saji', 'buruh', 'seri murni', 'alif'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['kicap'],
      preferKeywords: ['650 ml', 'jalen', 'tamin', 'kipas udang', 'adabi'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['sos'],
      preferKeywords: ['sos cili', '500 g', 'life', 'kimball', 'maggi'],
      qty: 1,
    },
    { categories: ['gula'], preferKeywords: ['kasar', '1kg'], qty: 2 },
    {
      categories: ['rempah ratus (berbungkus)'],
      preferKeywords: ['garam', 'serbuk kari', 'serbuk kunyit'],
      qty: 1,
    },
    { categories: ['tepung'], preferKeywords: ['tepung gandum', 'cap sauh', '1kg'], qty: 1 },
    { categories: ['ikan dalam tin'], preferKeywords: ['sardin cap king cup', 'sardin cap ayam', '425 g', 'sardin'], qty: 2 },
    // Baby & children essentials (value brands)
    {
      categories: ['lampin pakai buang'],
      preferKeywords: ['drypers wee wee dry', 'diapex', 'fitti', 'petpet', 'drypers'],
      qty: 2,
    },
    {
      categories: ['susu bayi'],
      preferKeywords: ['dutch lady 123', 'dugro', 'fernleaf', 'lactogen', 'dutch lady 456'],
      qty: 2,
    },
    {
      categories: ['makanan bayi'],
      preferKeywords: ['cerelac', 'milna', 'farley'],
      qty: 1,
    },
    // Family-size home cleaning & toiletries (2 parents + 2 kids)
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun pencuci'],
      preferKeywords: ['sunlight', 'glo', 'axion', 'kuat harimau'],
      qty: 2,
    },
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun serbuk', 'detergen', 'daia', 'dynamo', 'breeze', 'top', 'attack', 'fab'],
      preferKeywords: ['2.1kg', '3.6 kg', 'daia', 'top', 'breeze', 'attack', 'fab'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['ubat gigi'],
      preferKeywords: ['250 g', 'fresh & white', 'darlie', 'colgate'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['berus gigi'],
      preferKeywords: ['colgate', 'oral b'],
      qty: 4,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['sabun mandian'],
      preferKeywords: ['920 ml', '950g', '500 ml', 'lifebuoy', 'dettol', 'lux'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['syampu'],
      preferKeywords: ['600 ml', '625ml', '340ml', 'rejoice', 'sunsilk', 'pantene'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['deodoran'],
      preferKeywords: ['rexona', 'nivea'],
      qty: 2,
    },
  ],
  'household-high': [
    // Upgraded staples, breakfast & dairy (higher-income family of 4: 2 parents + 2 kids)
    { categories: ['beras'], preferKeywords: ['basmathi', 'jasmine super 5', 'faiza', '10 kg', '5 kg'], qty: 1 },
    { categories: ['roti'], preferKeywords: ['breakthru', 'massimo', 'gardenia', 'wholemeal'], qty: 2 },
    { categories: ['telur'], preferKeywords: ['gred a', '30 biji', 'kampung', 'gred b'], qty: 2 },
    {
      categories: ['mi segera', 'makanan segera', 'bihun'],
      preferKeywords: ['maggi', 'kari', 'mi sedap'],
      qty: 1,
    },
    { categories: ['sapuan (spreads)'], preferKeywords: ['mentega kacang', 'buttercup', 'chesdale', 'cheese'], qty: 1 },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['nescafe', 'kopi', 'indocafe', 'teh'],
      preferKeywords: ['nescafe classic', 'nescafe 3 in 1', 'nescafe', 'teh lipton'],
      qty: 1,
    },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['milo', 'horlicks', 'nestum', 'oat'],
      preferKeywords: ['1kg', '900 g', 'milo 3 in 1', 'milo', 'quaker'],
      qty: 1,
    },
    {
      categories: ['tersedia minum'],
      requireKeywords: ['susu segar', 'marigold hl', 'fresh milk'],
      preferKeywords: ['farm fresh', 'marigold hl', 'dutch lady', '1 liter'],
      qty: 2,
    },
    {
      categories: ['tersedia minum'],
      requireKeywords: ['jus'],
      preferKeywords: ['peel fresh', 'sunkist', 'jus oren'],
      qty: 2,
    },
    {
      categories: ['tersedia minum'],
      requireKeywords: ['yogurt'],
      preferKeywords: ['lactel', 'marigold', 'yogurt'],
      qty: 2,
    },
    // Upgraded fresh proteins, seafood & imported produce
    { categories: ['ayam'], preferKeywords: ['bersih - standard', 'bersih'], qty: 3 },
    {
      categories: ['daging'],
      preferKeywords: ['daging lembu tempatan', 'daging lembu import', 'lamb', 'mutton', 'daging kambing', 'daging'],
      qty: 2,
    },
    {
      categories: ['bahan laut'],
      requireKeywords: ['siakap', 'tenggiri', 'bawal', 'merah', 'jenahak', 'kerapu', 'senangin'],
      preferKeywords: ['siakap', 'tenggiri', 'bawal putih', 'ikan merah', 'jenahak', 'kerapu'],
      qty: 2,
    },
    {
      categories: ['bahan laut'],
      requireKeywords: ['udang', 'sotong', 'ketam'],
      preferKeywords: ['udang harimau', 'udang putih besar', 'sotong', 'udang'],
      qty: 1,
    },
    { categories: ['sayur-sayuran'], preferKeywords: ['kailan', 'brokoli', 'bayam', 'sawi', 'pak choy'], qty: 3 },
    { categories: ['sayur-sayuran'], preferKeywords: ['tomato', 'lobak', 'bendi', 'timun'], qty: 2 },
    { categories: ['bawang'], preferKeywords: ['bawang putih', 'bawang merah', 'bawang besar'], qty: 2 },
    { categories: ['buah-buahan'], preferKeywords: ['anggur', 'epal merah', 'epal hijau', 'oren valencia', 'dragon fruit'], qty: 2 },
    // Upgraded cooking oils & pantry
    {
      categories: ['minyak dan lemak'],
      requireKeywords: ['minyak jagung', 'minyak masak'],
      preferKeywords: ['mazola', 'daisy', '3 kg', '5 kg', 'saji', 'seri murni'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['kicap'],
      preferKeywords: ['kipas udang', '650 ml', 'adabi', 'jalen'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['sos tiram', 'sos cili', 'sos'],
      preferKeywords: ['sos tiram', 'maggi', 'kimball', 'life'],
      qty: 1,
    },
    { categories: ['gula'], preferKeywords: ['halus', 'kasar', '1kg'], qty: 1 },
    {
      categories: ['rempah ratus (berbungkus)'],
      preferKeywords: ['garam', 'serbuk kari', 'serbuk kunyit'],
      qty: 1,
    },
    { categories: ['tepung'], preferKeywords: ['tepung gandum', 'cap sauh', '1kg'], qty: 1 },
    { categories: ['ikan dalam tin'], preferKeywords: ['tuna', 'sardin cap ayam', '425 g', 'sardin'], qty: 1 },
    // Premium baby & children essentials
    {
      categories: ['lampin pakai buang'],
      preferKeywords: ['mamypoko', 'huggies dry pants', 'drypers drypantz', 'petpet pants', 'huggies', 'drypers'],
      qty: 2,
    },
    {
      categories: ['susu bayi'],
      preferKeywords: ['enfagrow', 'pediasure', 'nan pro', 'anmum', 's-26 gold', 'sustagen', 'dutch lady'],
      qty: 2,
    },
    {
      categories: ['makanan bayi'],
      preferKeywords: ['cerelac', 'heinz', 'farley', 'milna'],
      qty: 2,
    },
    // Larger-pack & premium cleaning / toiletries (family of 4)
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun pencuci'],
      preferKeywords: ['sunlight', '1000 ml', '900ml', 'glo'],
      qty: 2,
    },
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['dynamo', 'sabun serbuk', 'detergen', 'breeze', 'top', 'attack', 'daia'],
      preferKeywords: ['dynamo', '3 kg', '2.6kg', '2.1kg', 'breeze', 'top'],
      qty: 1,
    },
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['pelembut pakaian', 'downy', 'softlan'],
      preferKeywords: ['downy', 'softlan'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['ubat gigi'],
      preferKeywords: ['250 g', 'darlie', 'colgate'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['berus gigi'],
      preferKeywords: ['oral b', 'colgate'],
      qty: 4,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['sabun mandian'],
      preferKeywords: ['950g', 'dettol', '920 ml', 'lifebuoy', '500 ml'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['syampu'],
      preferKeywords: ['head & shoulders', 'pantene', '600 ml', '625ml', 'rejoice', 'sunsilk'],
      qty: 2,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['deodoran'],
      preferKeywords: ['nivea', '150 ml', 'rexona'],
      qty: 2,
    },
  ],
  'single-renter': [
    // Staples & breakfast
    { categories: ['beras'], preferKeywords: ['5 kg', '10 kg', 'faiza', 'jati', 'jasmine'], qty: 1 },
    { categories: ['roti'], preferKeywords: ['breakthru', 'gardenia', 'massimo', 'wholemeal'], qty: 1 },
    { categories: ['telur'], preferKeywords: ['10 biji', 'kampung', 'gred b', 'gred a'], qty: 1 },
    {
      categories: ['mi segera', 'makanan segera', 'bihun'],
      preferKeywords: ['maggi', 'kari', 'mi sedap', 'cintan'],
      qty: 1,
    },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['nescafe', 'kopi', 'indocafe', 'teh'],
      preferKeywords: ['nescafe 3 in 1', 'nescafe', 'kopi', 'teh'],
      qty: 1,
    },
    {
      categories: ['tersedia minum', 'krimer dan susu tepung'],
      preferKeywords: ['susu segar', 'dutch lady', '1 liter', 'susu'],
      qty: 1,
    },
    // Fresh produce
    { categories: ['ayam'], preferKeywords: ['bersih - standard', 'bersih'], qty: 1 },
    { categories: ['bahan laut', 'ikan darat'], preferKeywords: ['kembung', 'selar', 'cencaru', 'ikan'], qty: 1 },
    { categories: ['sayur-sayuran'], preferKeywords: ['sawi', 'bayam', 'kobis', 'tomato', 'timun'], qty: 2 },
    { categories: ['bawang'], preferKeywords: ['bawang besar', 'bawang merah', 'bawang putih'], qty: 1 },
    { categories: ['buah-buahan'], preferKeywords: ['pisang', 'betik', 'epal', 'oren'], qty: 1 },
    // Cooking oil & cooking materials
    {
      categories: ['minyak dan lemak'],
      requireKeywords: ['minyak masak'],
      preferKeywords: ['2 kg', '1kg', 'saji', 'buruh', 'seri murni', 'alif'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['kicap'],
      preferKeywords: ['kipas udang', 'jalen', 'adabi', 'tamin'],
      qty: 1,
    },
    {
      categories: ['kicap dan sos'],
      requireKeywords: ['sos'],
      preferKeywords: ['sos cili', 'sos tiram', 'maggi', 'life', 'kimball'],
      qty: 1,
    },
    { categories: ['gula'], preferKeywords: ['kasar', 'halus', '1kg'], qty: 1 },
    {
      categories: ['rempah ratus (berbungkus)'],
      preferKeywords: ['garam', 'serbuk kunyit', 'serbuk kari'],
      qty: 1,
    },
    { categories: ['tepung'], preferKeywords: ['tepung gandum', 'cap sauh', '1kg'], qty: 1 },
    // Dishwashing, laundry & personal care
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun pencuci'],
      preferKeywords: ['sunlight', 'glo', 'axion'],
      qty: 1,
    },
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun serbuk', 'detergen', 'daia', 'dynamo', 'breeze', 'top', 'attack', 'fab'],
      preferKeywords: ['breeze', '750 g', 'top', 'attack', 'daia', 'fab'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['ubat gigi'],
      preferKeywords: ['darlie', 'colgate', 'fresh & white'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['berus gigi'],
      preferKeywords: ['colgate', 'oral b'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['sabun mandian'],
      preferKeywords: ['lifebuoy', 'dettol', 'lux'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['syampu'],
      preferKeywords: ['rejoice', 'pantene', 'head & shoulders', 'sunsilk'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['deodoran'],
      preferKeywords: ['nivea', 'rexona'],
      qty: 1,
    },
  ],
  'university-student': [
    {
      categories: ['mi segera', 'makanan segera', 'bihun'],
      preferKeywords: ['maggi', 'kari', 'mi sedap', 'cintan'],
      qty: 1,
    },
    {
      categories: ['roti'],
      preferKeywords: ['breakthru', 'gardenia', 'massimo', 'wholemeal'],
      qty: 1,
    },
    {
      categories: ['telur'],
      preferKeywords: ['kampung', '10 biji', 'gred b', 'gred c', 'gred a'],
      qty: 1,
    },
    {
      categories: ['bahan-bahan minuman', 'tersedia minum'],
      requireKeywords: ['nescafe', 'kopi', 'indocafe', 'teh'],
      preferKeywords: ['nescafe 3 in 1', 'nescafe blend', 'nescafe', 'kopi', 'teh'],
      qty: 1,
    },
    {
      categories: ['bahan-bahan minuman'],
      requireKeywords: ['milo', 'horlicks', 'nestum', 'oat'],
      preferKeywords: ['milo 3 in 1', 'milo', 'horlicks', 'nestum'],
      qty: 1,
    },
    {
      categories: ['ikan dalam tin'],
      preferKeywords: ['sardin cap ayam', '425 g', 'sardin', 'mackarel'],
      qty: 1,
    },
    {
      categories: ['sapuan (spreads)'],
      preferKeywords: ['mentega kacang', 'seri kaya', 'jem'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['ubat gigi'],
      preferKeywords: ['darlie', 'colgate', 'fresh & white'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['berus gigi'],
      preferKeywords: ['colgate', 'oral b'],
      qty: 1,
    },
    {
      categories: ['penjagaan diri'],
      requireKeywords: ['deodoran'],
      preferKeywords: ['nivea', 'rexona'],
      qty: 1,
    },
    {
      categories: ['penjagaan rumah'],
      requireKeywords: ['sabun serbuk', 'detergen', 'daia', 'dynamo', 'breeze', 'top', 'attack', 'fab'],
      preferKeywords: ['breeze', '750 g', 'top', 'attack', 'daia', 'fab', 'dynamo'],
      qty: 1,
    },
  ],
}

const EATERY_PRESET_SLOTS: Record<PriceCatcherCartPresetId, PresetSlotRule[]> = {
  'household-low': [
    // Value family dining (2 parents + 2 children): generous portions of everyday staples
    {
      categories: ['nasi'],
      preferKeywords: ['nasi putih', 'nasi + sayur + ayam', 'nasi ayam', 'nasi lemak', 'nasi goreng biasa', 'nasi goreng kampung'],
      qty: 4,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['ayam'],
      preferKeywords: ['ayam goreng', 'ayam masak kicap', 'ayam masak merah', 'ayam masak kari', 'sup ayam'],
      qty: 4,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['telur'],
      preferKeywords: ['telur dadar', 'telur mata kerbau', 'telur rebus'],
      qty: 2,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['sayur', 'pak choy'],
      preferKeywords: ['sayur campur', 'sayur kangkung', 'sayur taugeh', 'pak choy', 'sayur kailan'],
      qty: 2,
    },
    {
      categories: ['mee / bihun / kuey teow', 'lain-lain'],
      preferKeywords: ['bihun goreng', 'mi goreng biasa', 'kuetiau goreng', 'mi sup', 'roti canai biasa', 'maggi goreng'],
      qty: 2,
    },
    {
      categories: ['minuman'],
      preferKeywords: ['teh "o" ais', 'sirap ais', 'limau ais', 'teh ais', 'teh tarik', 'milo ais', 'air kosong'],
      qty: 4,
    },
  ],
  'household-high': [
    // Full family spread (2 parents + 2 children): whole fish, seafood, meat, tom yam & fresh juices
    {
      categories: ['nasi'],
      preferKeywords: ['nasi putih', 'nasi briyani', 'nasi goreng seafood', 'nasi goreng ayam', 'nasi ayam', 'nasi + sayur + daging'],
      qty: 4,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['ikan'],
      preferKeywords: ['ikan siakap', 'ikan kerapu', 'ikan bawal putih', 'ikan bawal hitam', 'ikan tilapia', 'ikan tenggiri', 'ikan kembung'],
      qty: 1,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['udang', 'sotong'],
      preferKeywords: ['udang butter', 'udang goreng', 'sotong goreng', 'tom yam udang', 'tom yam sotong', 'udang', 'sotong'],
      qty: 2,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['daging', 'kambing', 'tandoori', 'babi', 'ekor', 'tulang', 'ayam'],
      preferKeywords: ['daging masak', 'daging kambing', 'sup ekor', 'sup tulang', 'ayam tandoori', 'babi', 'ayam masak', 'ayam goreng'],
      qty: 2,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['tom yam', 'sup'],
      preferKeywords: ['tom yam campur', 'tom yam ayam', 'sup daging', 'sup ikan', 'sup campur', 'sup ayam'],
      qty: 2,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['sayur', 'pak choy'],
      preferKeywords: ['sayur kailan', 'sayur kangkung', 'pak choy', 'sayur campur'],
      qty: 2,
    },
    {
      categories: ['mee / bihun / kuey teow', 'lain-lain'],
      preferKeywords: ['mi udang', 'char kuetiau', 'mi hokkien', 'kuetiau ladna', 'murtabak daging', 'murtabak kambing', 'roti naan', 'mi goreng'],
      qty: 2,
    },
    {
      categories: ['minuman'],
      requireKeywords: ['jus', 'carrot susu'],
      preferKeywords: ['jus oren', 'jus mangga', 'jus tembikai', 'jus epal', 'carrot susu', 'jus laici'],
      qty: 2,
    },
    {
      categories: ['minuman'],
      preferKeywords: ['milo ais', 'nescafe ais', 'teh tarik', 'teh ais', 'kopi ais', 'horlicks ais'],
      qty: 2,
    },
  ],
  'single-renter': [
    // Solo dining: everyday mains + occasional splurge on fish/meat & fresh fruit juice
    {
      categories: ['nasi'],
      preferKeywords: ['nasi ayam', 'nasi goreng ayam', 'nasi + sayur + ayam', 'nasi + sayur + ikan', 'nasi lemak', 'nasi goreng kampung', 'nasi briyani'],
      qty: 1,
    },
    {
      categories: ['mee / bihun / kuey teow', 'lain-lain'],
      preferKeywords: ['char kuetiau', 'mi goreng mamak', 'mi kari', 'mi tom yam', 'wan tan mi', 'kuetiau goreng', 'bihun goreng', 'murtabak ayam', 'roti telur'],
      qty: 1,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['ikan', 'udang', 'sotong'],
      preferKeywords: ['ikan tenggiri', 'ikan kembung', 'ikan bawal', 'ikan siakap', 'ikan tilapia', 'sotong', 'udang', 'sup ikan'],
      qty: 1,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['daging', 'kambing', 'tandoori', 'babi', 'ayam'],
      preferKeywords: ['daging masak', 'daging kambing', 'ayam tandoori', 'sup daging', 'sup kambing', 'babi', 'ayam masak', 'ayam goreng'],
      qty: 1,
    },
    {
      categories: ['lauk'],
      requireKeywords: ['sayur', 'pak choy'],
      preferKeywords: ['sayur kailan', 'sayur kangkung', 'sayur campur', 'pak choy'],
      qty: 1,
    },
    {
      categories: ['minuman'],
      requireKeywords: ['jus', 'carrot susu'],
      preferKeywords: ['jus oren', 'jus tembikai', 'jus epal', 'jus mangga', 'carrot susu', 'jus laici', 'jus belimbing'],
      qty: 1,
    },
    {
      categories: ['minuman'],
      preferKeywords: ['teh ais', 'teh tarik', 'kopi ais', 'nescafe ais', 'milo ais', 'teh "o" ais'],
      qty: 1,
    },
  ],
  'university-student': [
    // Basic budget student meals
    {
      categories: ['nasi'],
      preferKeywords: ['nasi lemak', 'nasi + sayur + ayam', 'nasi goreng biasa', 'nasi goreng kampung', 'nasi ayam', 'nasi putih'],
      qty: 1,
    },
    {
      categories: ['lain-lain', 'mee / bihun / kuey teow'],
      preferKeywords: ['roti canai biasa', 'maggi goreng', 'bihun goreng', 'mi goreng biasa', 'mi goreng mamak', 'kuetiau goreng', 'roti telur'],
      qty: 1,
    },
    {
      categories: ['lauk'],
      preferKeywords: ['telur mata kerbau', 'telur dadar', 'telur rebus', 'ayam goreng', 'sayur campur'],
      qty: 1,
    },
    {
      categories: ['minuman'],
      preferKeywords: ['teh "o" ais', 'air kosong', 'air suam', 'sirap ais', 'limau ais', 'teh \'o\' panas', 'teh tarik'],
      qty: 2,
    },
  ],
}

const pickMatchForSlot = (
  pool: PremiseCatalogItem[],
  rule: PresetSlotRule,
  used: Set<number>
): PremiseCatalogItem | undefined => {
  const candidates = pool.filter((entry) => {
    if (used.has(entry.item.c)) return false
    const catLower = entry.item.k.toLowerCase()
    if (!rule.categories.some((target) => catLower === target || catLower.includes(target))) {
      return false
    }
    if (rule.requireKeywords && rule.requireKeywords.length > 0) {
      const text = `${entry.item.n} ${entry.item.u}`.toLowerCase()
      return rule.requireKeywords.some((kw) => text.includes(kw))
    }
    return true
  })
  if (candidates.length === 0) return undefined

  if (rule.preferKeywords && rule.preferKeywords.length > 0) {
    for (const kw of rule.preferKeywords) {
      const hit = candidates.find((entry) =>
        `${entry.item.n} ${entry.item.u}`.toLowerCase().includes(kw)
      )
      if (hit) return hit
    }
  }

  return candidates[0]
}

/**
 * Builds a persona-tailored cart ('household-low', 'household-high', 'single-renter', 'university-student')
 * dynamically matched to real items stocked at the selected premise.
 */
export const buildPresetCartForPremise = (
  presetId: PriceCatcherCartPresetId,
  premiseCode: number,
  shard: DistrictShard,
  ym1: string,
  ym2: string,
  allowFallback: boolean
): CartItemInput[] => {
  const catalog = getCatalogForPremise(premiseCode, shard, ym1, ym2, allowFallback)
  if (catalog.length === 0) return []

  const both = catalog.filter((c) => c.inBoth)
  const priced = catalog.filter((c) => c.price2Rm !== null || c.latestPriceRm !== null)
  const primaryPool = both.length >= 3 ? both : priced.length > 0 ? priced : catalog

  // Detect eatery premises via main category (with cooked-food share fallback)
  const premiseInfo = premiseMap.get(premiseCode)
  const isEatery = premiseInfo
    ? getPremiseMainCategory(premiseInfo.t) === 'eateries'
    : catalog.filter((c) => c.item.g.toLowerCase().includes('siap masak')).length / catalog.length >=
      0.5
  const slotRules = isEatery ? EATERY_PRESET_SLOTS[presetId] : GROCERY_PRESET_SLOTS[presetId]

  const picked: CartItemInput[] = []
  const used = new Set<number>()

  for (const rule of slotRules) {
    const hit =
      pickMatchForSlot(primaryPool, rule, used) ??
      pickMatchForSlot(priced, rule, used) ??
      pickMatchForSlot(catalog, rule, used)
    if (hit) {
      used.add(hit.item.c)
      picked.push({ itemCode: hit.item.c, qty: rule.qty })
    }
  }

  // Fallback top-up if a specialty premise (e.g. wet market / convenience store) matched fewer than 3 slots
  if (picked.length < 3) {
    for (const entry of primaryPool) {
      if (picked.length >= 5) break
      if (!used.has(entry.item.c)) {
        used.add(entry.item.c)
        picked.push({ itemCode: entry.item.c, qty: 1 })
      }
    }
  }

  return picked
}

/**
 * Default starter cart wrapper (uses 'household-low' preset).
 */
export const pickStarterCartForPremise = (
  premiseCode: number,
  shard: DistrictShard,
  ym1: string,
  ym2: string,
  allowFallback: boolean
): CartItemInput[] =>
  buildPresetCartForPremise('household-low', premiseCode, shard, ym1, ym2, allowFallback)

export const calculatePriceCatcherCart = (params: {
  premiseCode: number
  cart: CartItemInput[]
  ym1: string
  ym2: string
  allowFallback: boolean
  shard: DistrictShard | undefined
  locale?: Locale
}): CartCalculationResult => {
  const loc = params.locale ?? locale.value
  const empty: CartCalculationResult = {
    ready: false,
    matchedCount: 0,
    totalCount: params.cart.length,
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

  if (!metaData || !params.shard || params.cart.length === 0) return empty

  const idx1 = dateToIdx.get(params.ym1)
  const idx2 = dateToIdx.get(params.ym2)
  if (idx1 === undefined || idx2 === undefined) return empty

  const rows: CartComparisonRow[] = []
  let matchedCount = 0
  let averagedCount1 = 0
  let averagedCount2 = 0
  let estimatedCount1 = 0
  let estimatedCount2 = 0
  let stateAvgCount1 = 0
  let stateAvgCount2 = 0
  let regionMedCount1 = 0
  let regionMedCount2 = 0
  let total1Rm = 0
  let total2Rm = 0
  let full1Rm = 0
  let full2Rm = 0

  for (const line of params.cart) {
    const item = itemMap.get(line.itemCode)
    if (!item) continue
    const qty = Number.isFinite(line.qty) && line.qty > 0 ? line.qty : 0

    const r1 = resolveItemPriceAtMonth(
      params.premiseCode,
      line.itemCode,
      idx1,
      params.shard,
      params.allowFallback
    )
    const r2 = resolveItemPriceAtMonth(
      params.premiseCode,
      line.itemCode,
      idx2,
      params.shard,
      params.allowFallback
    )

    const sub1 = r1.priceRm !== null ? r1.priceRm * qty : null
    const sub2 = r2.priceRm !== null ? r2.priceRm * qty : null
    if (sub1 !== null) full1Rm += sub1
    if (sub2 !== null) full2Rm += sub2
    if (r1.source === 'premise-avg') averagedCount1 += 1
    if (r2.source === 'premise-avg') averagedCount2 += 1
    if (r1.source === 'district-type' || r1.source === 'district') estimatedCount1 += 1
    if (r2.source === 'district-type' || r2.source === 'district') estimatedCount2 += 1
    if (r1.source === 'state-avg') stateAvgCount1 += 1
    if (r2.source === 'state-avg') stateAvgCount2 += 1
    if (r1.source === 'region-med') regionMedCount1 += 1
    if (r2.source === 'region-med') regionMedCount2 += 1

    const matched = sub1 !== null && sub2 !== null
    if (matched) {
      matchedCount += 1
      total1Rm += sub1
      total2Rm += sub2
    }

    const deltaRm = matched ? sub2 - sub1 : null
    const changePct =
      matched && r1.priceRm && r1.priceRm > 0 && r2.priceRm !== null
        ? ((r2.priceRm - r1.priceRm) / r1.priceRm) * 100
        : null

    rows.push({
      item,
      qty,
      unitPrice1: r1.priceRm,
      source1: r1.source,
      monthsUsed1: r1.monthsUsed,
      regionLabel1: r1.regionLabel,
      lastObservedYm1: r1.lastObservedYm,
      unitPrice2: r2.priceRm,
      source2: r2.source,
      monthsUsed2: r2.monthsUsed,
      regionLabel2: r2.regionLabel,
      lastObservedYm2: r2.lastObservedYm,
      subtotal1: sub1,
      subtotal2: sub2,
      deltaRm,
      changePct,
      matched,
    })
  }

  const deltaRm = total2Rm - total1Rm
  const changePct = total1Rm > 0 && matchedCount > 0 ? (deltaRm / total1Rm) * 100 : null

  const p1 = parseYearMonth(params.ym1)
  const p2 = parseYearMonth(params.ym2)
  const spanYears = ((p2.year - p1.year) * 12 + (p2.month - p1.month)) / 12
  const cagr = total1Rm > 0 && total2Rm > 0 ? calculateCAGR(total1Rm, total2Rm, spanYears) : null

  // Chronological monthly progression across [min(idx1, idx2) .. max(idx1, idx2)]
  // Pre-resolve every matched item across all months and linearly bridge any remaining
  // long gaps so individual items never drop out mid-chart and cause jumpy cliffs.
  const matchedLines = rows.filter((r) => r.matched && r.qty > 0)
  const chartLines = matchedLines.length > 0 ? matchedLines : rows.filter((r) => r.qty > 0)

  const fromIdx = Math.min(idx1, idx2)
  const toIdx = Math.max(idx1, idx2)
  const monthCount = toIdx - fromIdx + 1

  const perItemSeries: Array<{
    qty: number
    prices: Array<number | null>
    estimated: boolean[]
  }> = chartLines.map((row) => {
    const prices: Array<number | null> = new Array(monthCount).fill(null)
    const estimated: boolean[] = new Array(monthCount).fill(false)

    for (let offset = 0; offset < monthCount; offset++) {
      const mIdx = fromIdx + offset
      const res = resolveItemPriceAtMonth(
        params.premiseCode,
        row.item.c,
        mIdx,
        params.shard!,
        params.allowFallback
      )
      prices[offset] = res.priceRm
      estimated[offset] = res.source !== 'premise'
    }

    // Bridge any remaining internal null gaps smoothly via linear interpolation
    let lastKnown = -1
    for (let i = 0; i < monthCount; i++) {
      if (prices[i] !== null) {
        if (lastKnown >= 0 && i - lastKnown > 1) {
          const leftVal = prices[lastKnown]!
          const rightVal = prices[i]!
          const span = i - lastKnown
          for (let k = lastKnown + 1; k < i; k++) {
            const t = (k - lastKnown) / span
            prices[k] = Math.round((leftVal + (rightVal - leftVal) * t) * 100) / 100
            estimated[k] = true
          }
        }
        lastKnown = i
      }
    }

    return { qty: row.qty, prices, estimated }
  })

  const series: CartProgressionPoint[] = []

  for (let offset = 0; offset < monthCount; offset++) {
    let ptTotal = 0
    let ptMatched = 0
    let ptEstimated = 0

    for (const itemTrack of perItemSeries) {
      const p = itemTrack.prices[offset]
      if (p !== null) {
        ptTotal += p * itemTrack.qty
        ptMatched += 1
        if (itemTrack.estimated[offset]) ptEstimated += 1
      }
    }

    if (ptMatched === 0) continue
    // Only include months where the complete matched basket is represented (avoid partial-basket cliffs)
    const mIdx = fromIdx + offset
    const isEndpoint = mIdx === idx1 || mIdx === idx2
    if (!isEndpoint && matchedLines.length > 0 && ptMatched < chartLines.length) continue

    const ym = metaData.dates[mIdx]
    const { year, month } = parseYearMonth(ym)
    series.push({
      ym,
      label: formatMonthLabel(year, month, loc),
      tickLabel: formatTickMonth(year, month, loc),
      totalRm: ptTotal,
      matchedCount: ptMatched,
      totalCount: chartLines.length,
      estimatedCount: ptEstimated,
    })
  }

  return {
    ready: true,
    matchedCount,
    totalCount: rows.length,
    averagedCount1,
    averagedCount2,
    estimatedCount1,
    estimatedCount2,
    stateAvgCount1,
    stateAvgCount2,
    regionMedCount1,
    regionMedCount2,
    total1Rm,
    total2Rm,
    full1Rm,
    full2Rm,
    deltaRm,
    changePct,
    cagr,
    rows,
    series,
  }
}
