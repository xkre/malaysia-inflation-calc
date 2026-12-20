import { reactive } from 'vue'
import { formatPeriodShort, MONTH_NAMES_BY_LOCALE } from '@/i18n'
import { locale, type Locale } from '@/state/localeState'
import {
  cpiCore,
  cpiLowIncome,
  cpiMalaysia,
  cpiRural,
  cpiSabahLabuan,
  cpiSarawak,
  cpiSemenanjung,
  cpiStates,
  cpiUrban,
  inflation,
} from "../assets/data"
import { bigMacIndex } from "@/assets/data/misc/bigMacIndex"

import { ChartPoint } from "@/types/chart"
import { InflationType } from "@/types/InflatitonTypeEnum"
import { MalaysiaPart } from "@/types/malaysiaPartEnum"

export type SimpleGranularity = 'y' | 'm'
export type SimpleCalcErrorCode = 'no-data' | 'invalid-part' | 'error'

export const SIMPLE_MONTH_NAMES = MONTH_NAMES_BY_LOCALE.en

export interface SimpleMonthlyMeta {
  minMonth: string
  maxMonth: string
  ytdYear: number
  ytdMonths: number
  dates: string[]
}

type MonthlyTuple = [number, number[]]

interface SimpleMonthlyDataset {
  meta: SimpleMonthlyMeta
  malaysia: Record<string, MonthlyTuple>
  urban: Record<string, MonthlyTuple>
  rural: Record<string, MonthlyTuple>
  lowIncome: Record<string, MonthlyTuple>
}

export const SIMPLE_YTD_YEAR = 2026
export const SIMPLE_YTD_MONTHS = 10

const simpleMonthlyLoadState = reactive<{
  loaded: boolean
  loading: boolean
  error: string | null
}>({
  loaded: false,
  loading: false,
  error: null,
})

let cachedSimpleMonthly: SimpleMonthlyDataset | null = null
let cachedSimpleDateIndex: Map<string, number> | null = null
let pendingSimpleMonthlyPromise: Promise<SimpleMonthlyDataset> | null = null

const inflationYears = Object.keys(inflation).map(x => parseInt(x))
const beginYear = inflationYears[0]
const endYear = inflationYears[inflationYears.length-1]

export const getYearlyInflation = (year1: number, year2: number): YearlyInflation[] => {
  const smaller = year1 < year2 ? year1 : year2
  const larger = year1 > year2 ? year1 : year2

  if (smaller < beginYear) throw 'no-data'
  if (larger > endYear) throw 'no-data'

  const yearlyInflation = Object.keys(inflation)
    .map(x => Number(x))
    .filter(x => x > smaller && x <= larger)
    .map(x => ({
      year: x,
      inflation: inflation[x]
    }))

  return yearlyInflation
}

export const getCumulativeInflation = (year1: number, year2: number): number => {
  if (year1 === year2) return 1

  const yearlyInflation = getYearlyInflation(year1, year2)

  if (yearlyInflation.length === 0) {
    throw 'no-data'
  }

  console.debug({ inflation })
  console.debug({ yearlyInflation, length: yearlyInflation.length })

  let cumulInflation = 1

  if (year2 > year1) {
    for (const yearInflation of yearlyInflation) {
      const rate = yearInflation.inflation

      cumulInflation = cumulInflation + rate * cumulInflation / 100
    }
  } else {
    yearlyInflation.reverse()

    for (const yearInflation of yearlyInflation) {
      const rate = yearInflation.inflation

      cumulInflation = cumulInflation - rate * cumulInflation / 100
    }
  }

  console.debug(`Cumulative inflation from ${year1} to ${year2}:`, cumulInflation)

  return cumulInflation
}

const getCPIData = (part: MalaysiaPart): CPIDataset => {
  let cpiData: CPIDataset

  if (part === MalaysiaPart.Malaysia) {
    cpiData = cpiMalaysia
  } else if (part === MalaysiaPart.Semenanjung) {
    cpiData = cpiSemenanjung
  } else if (part === MalaysiaPart.SabahLabuan) {
    cpiData = cpiSabahLabuan
  } else if (part === MalaysiaPart.Sarawak) {
    cpiData = cpiSarawak
  } else if (part === MalaysiaPart.Urban) {
    cpiData = cpiUrban
  } else if (part === MalaysiaPart.Rural) {
    cpiData = cpiRural
  } else if (part === MalaysiaPart.LowIncome) {
    cpiData = cpiLowIncome
  } else if (cpiStates[part]) {
    cpiData = cpiStates[part]!
  } else {
    throw 'invalid-part'
  }

  return cpiData
}

export const isNationalOnlyType = (type: InflationType): boolean => {
  return (
    type === InflationType.General ||
    type === InflationType.BigMac ||
    type === InflationType.CoreCPI
  )
}

export const supportsMonthlyMode = (type: InflationType, part: MalaysiaPart): boolean => {
  if (type === InflationType.CoreCPI) return true
  if (type === InflationType.General || type === InflationType.BigMac) return false
  return (
    part === MalaysiaPart.Malaysia ||
    part === MalaysiaPart.Urban ||
    part === MalaysiaPart.Rural ||
    part === MalaysiaPart.LowIncome
  )
}

export const getCPI = (year1: number, year2: number, type: InflationType, part: MalaysiaPart): {year1?: number, year2?: number} => {
  if (type === InflationType.BigMac) {
    const year1Cpi = bigMacIndex[year1]
    const year2Cpi = bigMacIndex[year2]

    return {
      year1: year1Cpi,
      year2: year2Cpi
    }
  } else if (type === InflationType.CoreCPI) {
    return {
      year1: cpiCore[year1],
      year2: cpiCore[year2]
    }
  } else {
    const cpiData = getCPIData(part)

    const year1Cpi = cpiData[year1]?.[type]
    const year2Cpi = cpiData[year2]?.[type]
  
    return {
      year1: year1Cpi,
      year2: year2Cpi
    }
  }
}

export const getCPIRate = (year1: number, year2: number, type: InflationType, part: MalaysiaPart): number => {
  if (type === InflationType.General) throw 'error'

  const cpiData = getCPI(year1, year2, type, part)

  const year1Cpi = cpiData.year1
  const year2Cpi = cpiData.year2

  if (year1Cpi === undefined || year2Cpi === undefined) throw 'no-data'

  const relativePrice = year2Cpi / year1Cpi

  console.debug({ year1Cpi, year2Cpi, relativePrice })

  return relativePrice
}

/**
 * Returns the inclusive min/max year range with available data for a given inflation type and region/state.
 */
export const getAvailableYearRange = (
  type: InflationType,
  part: MalaysiaPart = MalaysiaPart.Malaysia
): { min: number; max: number } | null => {
  if (type === InflationType.General) {
    return { min: beginYear, max: endYear }
  }

  if (type === InflationType.BigMac) {
    const years = Object.keys(bigMacIndex).map(Number).sort((a, b) => a - b)
    return years.length ? { min: years[0], max: years[years.length - 1] } : null
  }

  if (type === InflationType.CoreCPI) {
    const years = Object.keys(cpiCore).map(Number).sort((a, b) => a - b)
    return years.length ? { min: years[0], max: years[years.length - 1] } : null
  }

  const cpiData = getCPIData(part)
  const years = Object.keys(cpiData)
    .map(Number)
    .filter(yr => cpiData[yr]?.[type] !== undefined)
    .sort((a, b) => a - b)

  return years.length ? { min: years[0], max: years[years.length - 1] } : null
}

export interface YearlyProgressionPoint {
  year: number
  value: number
  metric?: number
  yoyPct?: number
}

/**
 * Returns chronological year-by-year equivalent RM progression for CPI and Big Mac modes.
 * Never throws; returns an empty array if inputs or endpoints have no data.
 */
export const getCPISeries = (
  year1: number,
  year2: number,
  value1: number,
  type: InflationType,
  part: MalaysiaPart
): YearlyProgressionPoint[] => {
  if (type === InflationType.General) return []
  if (!Number.isInteger(year1) || !Number.isInteger(year2)) return []

  const endpoints = getCPI(year1, year2, type, part)
  if (endpoints.year1 === undefined || endpoints.year2 === undefined || endpoints.year1 === 0) {
    return []
  }

  const baseVal = Number.isFinite(value1) ? value1 : 0
  const startYear = Math.min(year1, year2)
  const endYear = Math.max(year1, year2)
  const points: YearlyProgressionPoint[] = []
  let prevMetric: number | undefined

  for (let y = startYear; y <= endYear; y++) {
    const cpiVal =
      type === InflationType.BigMac
        ? bigMacIndex[y]
        : type === InflationType.CoreCPI
          ? cpiCore[y]
          : getCPIData(part)[y]?.[type]

    if (cpiVal === undefined) continue

    const yoyPct =
      prevMetric !== undefined && prevMetric !== 0
        ? ((cpiVal - prevMetric) / prevMetric) * 100
        : undefined

    points.push({
      year: y,
      value: baseVal * (cpiVal / endpoints.year1),
      metric: cpiVal,
      yoyPct,
    })

    prevMetric = cpiVal
  }

  return points
}

/**
 * Returns chronological year-by-year compounded RM progression for General Inflation mode.
 * Supports forward (year2 > year1) and backward (year2 < year1) ranges without throwing.
 */
export const getGeneralInflationSeries = (
  year1: number,
  year2: number,
  value1: number
): YearlyProgressionPoint[] => {
  if (!Number.isInteger(year1) || !Number.isInteger(year2)) return []

  const smaller = Math.min(year1, year2)
  const larger = Math.max(year1, year2)
  if (smaller < beginYear || larger > endYear) return []

  const baseVal = Number.isFinite(value1) ? value1 : 0

  if (year1 === year2) {
    const rate = inflation[year1]
    return rate === undefined ? [] : [{ year: year1, value: baseVal, metric: rate }]
  }

  if (year2 > year1) {
    const points: YearlyProgressionPoint[] = [
      { year: year1, value: baseVal, metric: inflation[year1] },
    ]
    let curr = baseVal

    for (let y = year1 + 1; y <= year2; y++) {
      const rate = inflation[y]
      if (rate === undefined) return []
      curr = curr + (rate * curr) / 100
      points.push({
        year: y,
        value: curr,
        metric: rate,
        yoyPct: rate,
      })
    }

    return points
  }

  // Backward range (year2 < year1): step backwards from year1, then reverse chronologically
  const reversedPoints: YearlyProgressionPoint[] = [
    { year: year1, value: baseVal, metric: inflation[year1], yoyPct: inflation[year1] },
  ]
  let curr = baseVal

  for (let y = year1; y >= year2 + 1; y--) {
    const rate = inflation[y]
    if (rate === undefined) return []
    curr = curr - (rate * curr) / 100
    const prevYear = y - 1
    reversedPoints.push({
      year: prevYear,
      value: curr,
      metric: inflation[prevYear],
      yoyPct: inflation[prevYear],
    })
  }

  return reversedPoints.reverse()
}

export const formatSimpleYearMonth = (year: number, month: number): string => {
  const m = String(month).padStart(2, '0')
  return `${year}-${m}`
}

export const formatSimplePeriodShort = (
  year: number,
  month: number,
  loc: Locale = locale.value
): string => {
  return formatPeriodShort(year, month, loc)
}

export const getSimpleMonthlyLoadState = () => simpleMonthlyLoadState

export const getSimpleMonthlyMeta = (): Omit<SimpleMonthlyMeta, 'dates'> => {
  if (cachedSimpleMonthly) {
    const { minMonth, maxMonth, ytdYear, ytdMonths } = cachedSimpleMonthly.meta
    return { minMonth, maxMonth, ytdYear, ytdMonths }
  }
  return {
    minMonth: '1980-01',
    maxMonth: formatSimpleYearMonth(SIMPLE_YTD_YEAR, SIMPLE_YTD_MONTHS),
    ytdYear: SIMPLE_YTD_YEAR,
    ytdMonths: SIMPLE_YTD_MONTHS,
  }
}

export const loadSimpleMonthlyData = async (): Promise<SimpleMonthlyDataset> => {
  if (cachedSimpleMonthly) return cachedSimpleMonthly
  if (pendingSimpleMonthlyPromise) return pendingSimpleMonthlyPromise

  simpleMonthlyLoadState.loading = true
  simpleMonthlyLoadState.error = null

  pendingSimpleMonthlyPromise = import('@/assets/data/monthly/cpiSimpleMonthly.json')
    .then((mod) => {
      const payload = (mod.default ?? mod) as unknown as SimpleMonthlyDataset
      cachedSimpleMonthly = payload
      cachedSimpleDateIndex = new Map(payload.meta.dates.map((ym, idx) => [ym, idx]))
      simpleMonthlyLoadState.loaded = true
      simpleMonthlyLoadState.loading = false
      return payload
    })
    .catch((err) => {
      simpleMonthlyLoadState.loading = false
      simpleMonthlyLoadState.error =
        err instanceof Error ? err.message : 'Failed to load monthly CPI dataset'
      pendingSimpleMonthlyPromise = null
      throw err
    })

  return pendingSimpleMonthlyPromise
}

const getMonthlyGroupKey = (
  type: InflationType,
  part: MalaysiaPart
): 'malaysia' | 'urban' | 'rural' | 'lowIncome' | null => {
  if (type === InflationType.CoreCPI) return 'malaysia'
  if (part === MalaysiaPart.Malaysia) return 'malaysia'
  if (part === MalaysiaPart.Urban) return 'urban'
  if (part === MalaysiaPart.Rural) return 'rural'
  if (part === MalaysiaPart.LowIncome) return 'lowIncome'
  return null
}

const getMonthlyTuple = (type: InflationType, part: MalaysiaPart): MonthlyTuple | undefined => {
  if (!cachedSimpleMonthly) return undefined
  const groupKey = getMonthlyGroupKey(type, part)
  if (!groupKey) return undefined
  return cachedSimpleMonthly[groupKey][type]
}

const lookupMonthlyTupleValue = (tuple: MonthlyTuple | undefined, ym: string): number | undefined => {
  if (!tuple || !cachedSimpleDateIndex) return undefined
  const idx = cachedSimpleDateIndex.get(ym)
  if (idx === undefined) return undefined
  const [startIdx, values] = tuple
  const rel = idx - startIdx
  if (rel < 0 || rel >= values.length) return undefined
  return values[rel]
}

export interface AvailableMonthRange {
  minYear: number
  minMonth: number
  maxYear: number
  maxMonth: number
  minYm: string
  maxYm: string
}

/**
 * Returns the inclusive monthly availability range for a monthly-capable Simple selection.
 * Works synchronously before the lazy monthly JSON resolves and uses exact tuple bounds once loaded.
 */
export const getAvailableMonthRange = (
  type: InflationType,
  part: MalaysiaPart
): AvailableMonthRange | null => {
  if (!supportsMonthlyMode(type, part)) return null

  const meta = getSimpleMonthlyMeta()
  let minYm: string
  let maxYm = meta.maxMonth

  if (cachedSimpleMonthly) {
    const tuple = getMonthlyTuple(type, part)
    if (!tuple || tuple[1].length === 0) return null
    minYm = cachedSimpleMonthly.meta.dates[tuple[0]]
    maxYm = cachedSimpleMonthly.meta.dates[tuple[0] + tuple[1].length - 1]
  } else if (type === InflationType.CoreCPI) {
    minYm = '2018-01'
  } else if (
    part === MalaysiaPart.Urban ||
    part === MalaysiaPart.Rural ||
    part === MalaysiaPart.LowIncome
  ) {
    minYm = '2010-01'
  } else if (type === InflationType.Insurance) {
    minYm = '2010-01'
  } else if (
    type === InflationType.Communication ||
    type === InflationType.Education ||
    type === InflationType.RestaurantHotels ||
    type === InflationType.Misc
  ) {
    minYm = '2003-01'
  } else {
    minYm = '1980-01'
  }

  const [minYear, minMonth] = minYm.split('-').map(Number)
  const [maxYear, maxMonth] = maxYm.split('-').map(Number)
  return { minYear, minMonth, maxYear, maxMonth, minYm, maxYm }
}

export const getMonthlyCPI = (
  year1: number,
  month1: number,
  year2: number,
  month2: number,
  type: InflationType,
  part: MalaysiaPart
): { cpi1?: number; cpi2?: number; rate?: number } => {
  if (!cachedSimpleMonthly || !supportsMonthlyMode(type, part)) return {}
  if (!Number.isInteger(year1) || !Number.isInteger(year2)) return {}
  if (!Number.isInteger(month1) || !Number.isInteger(month2)) return {}

  const tuple = getMonthlyTuple(type, part)
  const ym1 = formatSimpleYearMonth(year1, month1)
  const ym2 = formatSimpleYearMonth(year2, month2)
  const cpi1 = lookupMonthlyTupleValue(tuple, ym1)
  const cpi2 = lookupMonthlyTupleValue(tuple, ym2)

  if (cpi1 === undefined || cpi2 === undefined || cpi1 === 0) {
    return { cpi1, cpi2 }
  }
  return { cpi1, cpi2, rate: cpi2 / cpi1 }
}

export const getMonthlyCPISeries = (
  year1: number,
  month1: number,
  year2: number,
  month2: number,
  value1: number,
  type: InflationType,
  part: MalaysiaPart,
  loc: Locale = locale.value
): ChartPoint[] => {
  if (!cachedSimpleMonthly || !cachedSimpleDateIndex || !supportsMonthlyMode(type, part)) {
    return []
  }
  const endpoints = getMonthlyCPI(year1, month1, year2, month2, type, part)
  if (endpoints.cpi1 === undefined || endpoints.cpi2 === undefined || endpoints.cpi1 === 0) {
    return []
  }

  const ym1 = formatSimpleYearMonth(year1, month1)
  const ym2 = formatSimpleYearMonth(year2, month2)
  const idx1 = cachedSimpleDateIndex.get(ym1)
  const idx2 = cachedSimpleDateIndex.get(ym2)
  if (idx1 === undefined || idx2 === undefined) return []

  const tuple = getMonthlyTuple(type, part)
  if (!tuple) return []
  const [startIdx, values] = tuple

  const minIdx = Math.min(idx1, idx2)
  const maxIdx = Math.max(idx1, idx2)
  const baseVal = Number.isFinite(value1) ? value1 : 0
  const dates = cachedSimpleMonthly.meta.dates
  const points: ChartPoint[] = []

  for (let i = minIdx; i <= maxIdx; i++) {
    const rel = i - startIdx
    if (rel < 0 || rel >= values.length) continue
    const cpiVal = values[rel]
    const ym = dates[i]
    const [yrStr, moStr] = ym.split('-')
    const yr = Number(yrStr)
    const mo = Number(moStr)

    // True 12-month YoY when available within series
    const prevYrRel = rel - 12
    const yoyPct =
      prevYrRel >= 0 && values[prevYrRel] !== 0
        ? ((cpiVal - values[prevYrRel]) / values[prevYrRel]) * 100
        : undefined

    points.push({
      key: ym,
      label: formatSimplePeriodShort(yr, mo, loc),
      tickLabel: formatSimplePeriodShort(yr, mo, loc),
      value: baseVal * (cpiVal / endpoints.cpi1),
      metric: cpiVal,
      yoyPct,
    })
  }

  return points
}
