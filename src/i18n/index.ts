import { locale, type Locale } from '@/state/localeState'

export type TranslationParams = Record<string, string | number>

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match
  )
}

export function createTranslator<T extends Record<string, string>>(dict: {
  en: T
  ms: Record<keyof T, string>
}) {
  return (key: keyof T, params?: TranslationParams, loc: Locale = locale.value): string => {
    const raw = dict[loc][key] ?? dict.en[key]
    return interpolate(raw, params)
  }
}

export const MONTH_NAMES_BY_LOCALE: Record<Locale, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ms: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'],
}

export function getMonthNames(loc: Locale = locale.value): readonly string[] {
  return MONTH_NAMES_BY_LOCALE[loc]
}

export function formatPeriodShort(
  year: number,
  month: number,
  loc: Locale = locale.value
): string {
  const name = MONTH_NAMES_BY_LOCALE[loc][month - 1] ?? String(month)
  return `${name} ${year}`
}

export function formatTickMonth(
  year: number,
  month: number,
  loc: Locale = locale.value
): string {
  const name = MONTH_NAMES_BY_LOCALE[loc][month - 1] ?? String(month)
  return `${name} '${String(year).slice(-2)}`
}

export function formatShortDate(iso: string, loc: Locale = locale.value): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(loc === 'ms' ? 'ms-MY' : 'en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function pickCategoryText(
  node: { descEn: string; descBm: string },
  loc: Locale = locale.value
): { primary: string; secondary: string; hasDistinctSecondary: boolean } {
  const hasDistinctSecondary =
    node.descBm.trim().toLowerCase() !== node.descEn.trim().toLowerCase()
  const primary = loc === 'ms' ? node.descBm : node.descEn
  const secondary = hasDistinctSecondary ? (loc === 'ms' ? node.descEn : node.descBm) : ''
  return { primary, secondary, hasDistinctSecondary }
}

export function formatShortSpan(
  totalMonths: number,
  options: { zeroText?: string; fullUnderYear?: boolean } = {},
  loc: Locale = locale.value
): string {
  if (totalMonths === 0 && options.zeroText) {
    return options.zeroText
  }
  const yrs = Math.floor(totalMonths / 12)
  const mos = totalMonths % 12

  if (yrs === 0) {
    if (options.fullUnderYear) {
      return loc === 'ms' ? `${mos} bulan` : `${mos} ${mos === 1 ? 'month' : 'months'}`
    }
    return loc === 'ms' ? `${mos} bln` : `${mos} ${mos === 1 ? 'mo' : 'mos'}`
  }

  if (mos === 0) {
    return loc === 'ms' ? `${yrs} thn` : `${yrs} ${yrs === 1 ? 'yr' : 'yrs'}`
  }

  return loc === 'ms' ? `${yrs}t ${mos}b` : `${yrs}y ${mos}m`
}

export function formatSignedPp(val: number, decimals = 1, loc: Locale = locale.value): string {
  const sign = val > 0 ? '+' : ''
  const unit = loc === 'ms' ? 'mp' : 'pp'
  return `${sign}${val.toFixed(decimals)} ${unit}`
}
