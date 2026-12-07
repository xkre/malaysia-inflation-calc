import { ref } from 'vue'
import { getQueryParam } from '@/services/routeService'
import {
  SIMPLE_YTD_MONTHS,
  SimpleGranularity,
  supportsMonthlyMode,
} from '@/services/inflationService'
import { InflationType } from '@/types/InflatitonTypeEnum'
import { MalaysiaPart } from '@/types/malaysiaPartEnum'

const isInitialSimpleRoute = !window.location.pathname.startsWith('/detailed')

const parseClampedInt = (raw: string | null, fallback: number, min: number, max: number): number => {
  if (raw === null) return fallback
  const n = Number(raw)
  if (!Number.isInteger(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

const rawType = isInitialSimpleRoute ? getQueryParam('i') : null
const validTypes = new Set<string>(Object.values(InflationType))
const inflationType = (
  rawType && validTypes.has(rawType) ? rawType : InflationType.TotalCPI
) as InflationType

const rawPart = isInitialSimpleRoute ? getQueryParam('p') : null
const parsedPart = rawPart !== null ? Number(rawPart) : NaN
const validParts = new Set<number>(
  Object.values(MalaysiaPart).filter((v): v is number => typeof v === 'number')
)
const part = (
  Number.isInteger(parsedPart) && validParts.has(parsedPart)
    ? parsedPart
    : MalaysiaPart.Malaysia
) as MalaysiaPart

const year1 = Number((isInitialSimpleRoute ? getQueryParam('y1') : null) ?? 2005)
const year2 = Number((isInitialSimpleRoute ? getQueryParam('y2') : null) ?? 2025)
const value1 = Number((isInitialSimpleRoute ? getQueryParam('v1') : null) ?? 1500)

const rawGranularity = isInitialSimpleRoute ? getQueryParam('g') : null
const granularity: SimpleGranularity =
  rawGranularity === 'm' && supportsMonthlyMode(inflationType, part) ? 'm' : 'y'

const month1 = parseClampedInt(isInitialSimpleRoute ? getQueryParam('m1') : null, 1, 1, 12)
const month2 = parseClampedInt(
  isInitialSimpleRoute ? getQueryParam('m2') : null,
  SIMPLE_YTD_MONTHS,
  1,
  12
)

export const calculatorState = {
  year1: ref(year1),
  year2: ref(year2),
  month1: ref(month1),
  month2: ref(month2),
  granularity: ref<SimpleGranularity>(granularity),
  value1: ref(value1),
  inflationType: ref(inflationType),
  part: ref(part),
}
