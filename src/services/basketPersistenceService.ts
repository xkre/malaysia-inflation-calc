import { formatSignedPp, pickCategoryText } from '@/i18n'
import { tCommon } from '@/i18n/common'
import { tAdvanced } from '@/i18n/advanced'
import { locale, type Locale } from '@/state/localeState'
import {
  calculateBasketResult,
  formatMonthLabel,
  getAdvancedCategory,
} from '@/services/advancedBasketService'
import {
  calculatePriceCatcherCart,
  getCachedDistrictShard,
  getPriceCatcherItemByCode,
  getPriceCatcherPremiseByCode,
} from '@/services/priceCatcherService'
import { formatYearMonthLabel } from '@/services/detailedInflationService'
import { generateQrMatrix } from '@/helpers/qrCode'
import type {
  AdvancedGranularity,
  BasketItemInput,
  WeightInputMode,
} from '@/types/advancedCpi'
import type { CartItemInput } from '@/types/priceCatcher'

export const SAVED_BASKETS_STORAGE_KEY = 'malaysia-inflation-calc:saved-baskets:v1'

export interface CpiBasketSnapshot {
  granularity: AdvancedGranularity
  inputMode: WeightInputMode
  totalValue1: number
  year1: number
  month1: number
  year2: number
  month2: number
  items: BasketItemInput[]
}

export interface PriceCatcherSnapshot {
  premiseCode: number
  premiseName?: string
  ym1: string
  ym2: string
  allowFallback: boolean
  cart: CartItemInput[]
}

export type SavedBasket =
  | {
      id: string
      name: string
      kind: 'cpi'
      createdAt: string
      updatedAt: string
      payload: CpiBasketSnapshot
    }
  | {
      id: string
      name: string
      kind: 'pricecatcher'
      createdAt: string
      updatedAt: string
      payload: PriceCatcherSnapshot
    }

export interface BasketExportBundle {
  schemaVersion: 1
  app: 'malaysia-inflation-calc'
  exportedAt: string
  baskets: SavedBasket[]
}

const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val)

const sanitizeCpiPayload = (raw: unknown): CpiBasketSnapshot | null => {
  if (!isRecord(raw)) return null
  const granularity: AdvancedGranularity = raw.granularity === 'm' ? 'm' : 'y'
  const inputMode: WeightInputMode = raw.inputMode === 'rm' ? 'rm' : 'weight'
  const totalValue1 =
    typeof raw.totalValue1 === 'number' && Number.isFinite(raw.totalValue1) && raw.totalValue1 >= 0
      ? raw.totalValue1
      : 3000
  const year1 = typeof raw.year1 === 'number' && Number.isInteger(raw.year1) ? raw.year1 : 2015
  const month1 =
    typeof raw.month1 === 'number' && Number.isInteger(raw.month1)
      ? Math.max(1, Math.min(12, raw.month1))
      : 1
  const year2 = typeof raw.year2 === 'number' && Number.isInteger(raw.year2) ? raw.year2 : 2025
  const month2 =
    typeof raw.month2 === 'number' && Number.isInteger(raw.month2)
      ? Math.max(1, Math.min(12, raw.month2))
      : 12

  if (!Array.isArray(raw.items)) return null
  const seen = new Set<string>()
  const items: BasketItemInput[] = []
  for (const entry of raw.items) {
    if (!isRecord(entry) || typeof entry.code !== 'string') continue
    const code = entry.code.trim()
    if (!code || seen.has(code) || !getAdvancedCategory(code)) continue
    const weight =
      typeof entry.weight === 'number' && Number.isFinite(entry.weight) && entry.weight >= 0
        ? entry.weight
        : 0
    seen.add(code)
    items.push({ code, weight })
  }
  if (items.length === 0) return null

  return { granularity, inputMode, totalValue1, year1, month1, year2, month2, items }
}

const sanitizePriceCatcherPayload = (raw: unknown): PriceCatcherSnapshot | null => {
  if (!isRecord(raw)) return null
  const premiseCode =
    typeof raw.premiseCode === 'number' && Number.isInteger(raw.premiseCode) && raw.premiseCode > 0
      ? raw.premiseCode
      : null
  if (premiseCode === null) return null

  const ymRegex = /^\d{4}-\d{2}$/
  const ym1 = typeof raw.ym1 === 'string' && ymRegex.test(raw.ym1) ? raw.ym1 : '2024-01'
  const ym2 = typeof raw.ym2 === 'string' && ymRegex.test(raw.ym2) ? raw.ym2 : '2026-11'
  const allowFallback = typeof raw.allowFallback === 'boolean' ? raw.allowFallback : true
  const premiseName = typeof raw.premiseName === 'string' ? raw.premiseName.slice(0, 120) : undefined

  if (!Array.isArray(raw.cart)) return null
  const seen = new Set<number>()
  const cart: CartItemInput[] = []
  for (const entry of raw.cart) {
    if (!isRecord(entry)) continue
    const itemCode =
      typeof entry.itemCode === 'number' && Number.isInteger(entry.itemCode) && entry.itemCode > 0
        ? entry.itemCode
        : null
    if (itemCode === null || seen.has(itemCode)) continue
    const qty =
      typeof entry.qty === 'number' && Number.isFinite(entry.qty)
        ? Math.max(1, Math.min(99, Math.round(entry.qty)))
        : 1
    seen.add(itemCode)
    cart.push({ itemCode, qty })
  }
  if (cart.length === 0) return null

  return { premiseCode, premiseName, ym1, ym2, allowFallback, cart }
}

export const sanitizeSavedBasket = (
  raw: unknown,
  loc: Locale = locale.value
): SavedBasket | null => {
  if (!isRecord(raw)) return null
  const kind = raw.kind
  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 80)
      : tAdvanced('bar.defaultUntitled', undefined, loc)
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId()
  const now = new Date().toISOString()
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : now
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : now

  if (kind === 'cpi') {
    const payload = sanitizeCpiPayload(raw.payload)
    if (!payload) return null
    return { id, name, kind: 'cpi', createdAt, updatedAt, payload }
  }

  if (kind === 'pricecatcher') {
    const payload = sanitizePriceCatcherPayload(raw.payload)
    if (!payload) return null
    return { id, name, kind: 'pricecatcher', createdAt, updatedAt, payload }
  }

  return null
}

// --- localStorage CRUD ---

export const readSavedBaskets = (): SavedBasket[] => {
  try {
    const raw = localStorage.getItem(SAVED_BASKETS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((entry) => sanitizeSavedBasket(entry))
      .filter((b): b is SavedBasket => b !== null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch {
    return []
  }
}

export const writeSavedBaskets = (baskets: SavedBasket[]): void => {
  try {
    localStorage.setItem(SAVED_BASKETS_STORAGE_KEY, JSON.stringify(baskets))
  } catch {
    // Ignore quota/private-mode storage failures gracefully
  }
}

export const createSavedCpiBasket = (
  name: string,
  payload: CpiBasketSnapshot,
  loc: Locale = locale.value
): SavedBasket => {
  const now = new Date().toISOString()
  return {
    id: generateId(),
    name: name.trim().slice(0, 80) || tAdvanced('bar.defaultCustomCpi', undefined, loc),
    kind: 'cpi',
    createdAt: now,
    updatedAt: now,
    payload: {
      ...payload,
      items: payload.items.map((i) => ({ ...i })),
    },
  }
}

export const createSavedPriceCatcherBasket = (
  name: string,
  payload: PriceCatcherSnapshot,
  loc: Locale = locale.value
): SavedBasket => {
  const now = new Date().toISOString()
  return {
    id: generateId(),
    name: name.trim().slice(0, 80) || tAdvanced('bar.badgePc', undefined, loc),
    kind: 'pricecatcher',
    createdAt: now,
    updatedAt: now,
    payload: {
      ...payload,
      cart: payload.cart.map((c) => ({ ...c })),
    },
  }
}

// --- JSON Export / Import ---

export const serializeExportBundle = (baskets: SavedBasket[]): string => {
  const bundle: BasketExportBundle = {
    schemaVersion: 1,
    app: 'malaysia-inflation-calc',
    exportedAt: new Date().toISOString(),
    baskets,
  }
  return JSON.stringify(bundle, null, 2)
}

export const parseImportBundle = (
  jsonText: string,
  loc: Locale = locale.value
): { baskets: SavedBasket[]; skipped: number; error?: string } => {
  try {
    const parsed: unknown = JSON.parse(jsonText)
    let rawList: unknown[] = []

    if (isRecord(parsed) && Array.isArray(parsed.baskets)) {
      rawList = parsed.baskets
    } else if (Array.isArray(parsed)) {
      rawList = parsed
    } else if (isRecord(parsed) && (parsed.kind === 'cpi' || parsed.kind === 'pricecatcher')) {
      rawList = [parsed]
    } else {
      return { baskets: [], skipped: 0, error: tAdvanced('bar.errUnrecognizedJson', undefined, loc) }
    }

    const valid: SavedBasket[] = []
    let skipped = 0
    for (const item of rawList) {
      const cleaned = sanitizeSavedBasket(item, loc)
      if (cleaned) {
        valid.push({ ...cleaned, id: generateId() })
      } else {
        skipped += 1
      }
    }

    if (valid.length === 0) {
      return {
        baskets: [],
        skipped,
        error: tAdvanced('bar.errNoValidBaskets', undefined, loc),
      }
    }

    return { baskets: valid, skipped }
  } catch {
    return { baskets: [], skipped: 0, error: tAdvanced('bar.errInvalidJson', undefined, loc) }
  }
}

// --- Compact Share URL Builders ---

export const buildCpiShareUrl = (
  snapshot: CpiBasketSnapshot,
  customName?: string
): string => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://inflation-calc.xkre.me'
  const url = new URL('/advanced', origin)
  url.searchParams.set('g', snapshot.granularity)
  url.searchParams.set('y1', String(snapshot.year1))
  url.searchParams.set('y2', String(snapshot.year2))
  url.searchParams.set('wm', snapshot.inputMode === 'rm' ? 'r' : 'w')
  if (snapshot.inputMode === 'weight') {
    url.searchParams.set('v1', String(Math.round(snapshot.totalValue1 * 100) / 100))
  }
  if (snapshot.granularity === 'm') {
    url.searchParams.set('m1', String(snapshot.month1))
    url.searchParams.set('m2', String(snapshot.month2))
  }
  if (snapshot.items.length > 0) {
    const b = snapshot.items
      .map((it) => `${it.code}:${Math.round(it.weight * 100) / 100}`)
      .join(',')
    url.searchParams.set('b', b)
  }
  if (customName && customName.trim()) {
    url.searchParams.set('name', customName.trim().slice(0, 60))
  }
  return url.toString()
}

export const buildPriceCatcherShareUrl = (
  snapshot: PriceCatcherSnapshot,
  customName?: string
): string => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://inflation-calc.xkre.me'
  const url = new URL('/advanced', origin)
  url.searchParams.set('mode', 'pricecatcher')
  url.searchParams.set('p', String(snapshot.premiseCode))
  url.searchParams.set('pm1', snapshot.ym1)
  url.searchParams.set('pm2', snapshot.ym2)
  url.searchParams.set('fb', snapshot.allowFallback ? '1' : '0')
  if (snapshot.cart.length > 0) {
    const c = snapshot.cart.map((it) => `${it.itemCode}:${it.qty}`).join(',')
    url.searchParams.set('c', c)
  }
  if (customName && customName.trim()) {
    url.searchParams.set('name', customName.trim().slice(0, 60))
  }
  return url.toString()
}

// --- Download Helpers ---

export const triggerFileDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const escapeCsv = (val: string | number): string => {
  const s = String(val)
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export const buildCpiBreakdownCsv = (
  snapshot: CpiBasketSnapshot,
  loc: Locale = locale.value
): string | null => {
  const res = calculateBasketResult({
    items: snapshot.items,
    inputMode: snapshot.inputMode,
    totalValue1: snapshot.totalValue1,
    granularity: snapshot.granularity,
    year1: snapshot.year1,
    month1: snapshot.month1,
    year2: snapshot.year2,
    month2: snapshot.month2,
    locale: loc,
  })
  if (!res.valid) return null

  const p1 =
    snapshot.granularity === 'm'
      ? formatMonthLabel(snapshot.year1, snapshot.month1, loc)
      : String(snapshot.year1)
  const p2 =
    snapshot.granularity === 'm'
      ? formatMonthLabel(snapshot.year2, snapshot.month2, loc)
      : String(snapshot.year2)

  const lines: string[] = [
    [
      tAdvanced('csv.cpi.code', undefined, loc),
      tAdvanced('csv.cpi.catEn', undefined, loc),
      tAdvanced('csv.cpi.catBm', undefined, loc),
      tAdvanced('csv.cpi.share', undefined, loc),
      tAdvanced('csv.cpi.cpiPeriod', { p: p1 }, loc),
      tAdvanced('csv.cpi.cpiPeriod', { p: p2 }, loc),
      tAdvanced('csv.cpi.valPeriod', { p: p1 }, loc),
      tAdvanced('csv.cpi.valPeriod', { p: p2 }, loc),
      tAdvanced('csv.cpi.changeRm', undefined, loc),
      tAdvanced('csv.cpi.changePct', undefined, loc),
      tAdvanced('csv.cpi.contribution', undefined, loc),
    ].join(','),
  ]

  for (const row of res.rows) {
    lines.push(
      [
        escapeCsv(row.category.code),
        escapeCsv(row.category.descEn),
        escapeCsv(row.category.descBm),
        row.sharePct.toFixed(2),
        row.cpi1.toFixed(2),
        row.cpi2.toFixed(2),
        row.value1.toFixed(2),
        row.value2.toFixed(2),
        row.deltaRm.toFixed(2),
        row.changePct.toFixed(2),
        row.contributionPp.toFixed(2),
      ].join(',')
    )
  }

  lines.push(
    [
      tAdvanced('csv.cpi.totalCode', undefined, loc),
      tAdvanced('csv.cpi.totalLabel', undefined, loc),
      '',
      '100.00',
      '100.00',
      res.rebasedIndex2.toFixed(2),
      res.totalValue1.toFixed(2),
      res.totalValue2.toFixed(2),
      res.totalDeltaRm.toFixed(2),
      res.totalChangePct.toFixed(2),
      res.totalChangePct.toFixed(2),
    ].join(',')
  )

  return lines.join('\r\n')
}

export const buildPriceCatcherCsv = (
  snapshot: PriceCatcherSnapshot,
  loc: Locale = locale.value
): string | null => {
  const premise = getPriceCatcherPremiseByCode(snapshot.premiseCode)
  if (!premise) return null
  const shard = getCachedDistrictShard(premise.slug)
  if (!shard) return null

  const res = calculatePriceCatcherCart({
    premiseCode: snapshot.premiseCode,
    cart: snapshot.cart,
    ym1: snapshot.ym1,
    ym2: snapshot.ym2,
    allowFallback: snapshot.allowFallback,
    shard,
    locale: loc,
  })
  if (!res.ready || res.rows.length === 0) return null

  const p1 = formatYearMonthLabel(snapshot.ym1, loc)
  const p2 = formatYearMonthLabel(snapshot.ym2, loc)

  const lines: string[] = [
    [
      tAdvanced('csv.pc.itemCode', undefined, loc),
      tAdvanced('csv.pc.item', undefined, loc),
      tAdvanced('csv.pc.unit', undefined, loc),
      tAdvanced('csv.pc.qty', undefined, loc),
      tAdvanced('csv.pc.unitPeriod', { p: p1 }, loc),
      tAdvanced('csv.pc.sourcePeriod', { p: p1 }, loc),
      tAdvanced('csv.pc.unitPeriod', { p: p2 }, loc),
      tAdvanced('csv.pc.sourcePeriod', { p: p2 }, loc),
      tAdvanced('csv.pc.subPeriod', { p: p1 }, loc),
      tAdvanced('csv.pc.subPeriod', { p: p2 }, loc),
      tAdvanced('csv.pc.changeRm', undefined, loc),
      tAdvanced('csv.pc.changePct', undefined, loc),
    ].join(','),
  ]

  for (const row of res.rows) {
    lines.push(
      [
        row.item.c,
        escapeCsv(row.item.n),
        escapeCsv(row.item.u),
        row.qty,
        row.unitPrice1 !== null ? row.unitPrice1.toFixed(2) : '',
        row.source1,
        row.unitPrice2 !== null ? row.unitPrice2.toFixed(2) : '',
        row.source2,
        row.subtotal1 !== null ? row.subtotal1.toFixed(2) : '',
        row.subtotal2 !== null ? row.subtotal2.toFixed(2) : '',
        row.deltaRm !== null ? row.deltaRm.toFixed(2) : '',
        row.changePct !== null ? row.changePct.toFixed(2) : '',
      ].join(',')
    )
  }

  lines.push(
    [
      tAdvanced('csv.pc.totalCode', undefined, loc),
      escapeCsv(premise.n),
      tAdvanced('csv.pc.itemsCount', { m: res.matchedCount, t: res.totalCount }, loc),
      '',
      '',
      '',
      '',
      '',
      res.total1Rm.toFixed(2),
      res.total2Rm.toFixed(2),
      res.deltaRm.toFixed(2),
      res.changePct !== null ? res.changePct.toFixed(2) : '',
    ].join(',')
  )

  return lines.join('\r\n')
}

// --- Client-Side PNG Inflation Receipt Card Generator ---

interface ReceiptCardData {
  title: string
  subtitle: string
  period1: string
  period2: string
  value1Rm: number
  value2Rm: number
  changePct: number | null
  cagr: number | null
  benchmarkLine?: string
  shareUrl?: string
  lines: Array<{ label: string; sublabel?: string; v1: string; v2: string; pct: string }>
}

const fmtRm = (n: number): string =>
  n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const fmtPct = (n: number): string => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`

const truncateText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string => {
  if (ctx.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

const renderReceiptCardBlob = async (
  data: ReceiptCardData,
  loc: Locale = locale.value
): Promise<Blob | null> => {
  const width = 820
  const pad = 28
  const cardW = width - pad * 2
  const left = pad + 32
  const right = width - pad - 32

  const visibleLines = data.lines
  const qr = data.shareUrl ? generateQrMatrix(data.shareUrl) : null

  // Deterministic top-to-bottom vertical layout (renders all items with zero overlap)
  const headerTop = pad + 26
  const qrBoxSize = 104
  const headerBottom = qr ? headerTop + qrBoxSize + 40 : headerTop + 106
  const div1Y = headerBottom + 12
  const itemsStartY = div1Y + 32
  const rowHeight = 46
  const itemsEndY = itemsStartY + visibleLines.length * rowHeight
  const div2Y = itemsEndY - 10
  const summaryY = div2Y + 20
  const summaryH = 98
  const cardBottom = summaryY + summaryH + 26
  const height = cardBottom + pad

  const canvas = document.createElement('canvas')
  const scale = height * 2 <= 16000 ? 2 : 1
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.scale(scale, scale)

  // Background
  ctx.fillStyle = '#F8FAFC'
  ctx.fillRect(0, 0, width, height)

  // Outer card
  const cardH = height - pad * 2
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(pad, pad, cardW, cardH, 14)
  ctx.fill()
  ctx.stroke()

  // Blue top accent bar
  ctx.fillStyle = '#2563EB'
  ctx.beginPath()
  ctx.roundRect(pad, pad, cardW, 8, [14, 14, 0, 0])
  ctx.fill()

  // --- Header Left: Brand, Title, Subtitle, Period/Source ---
  const qrX = right - qrBoxSize
  const headerTextMaxW = qr ? qrX - left - 24 : cardW - 64

  ctx.fillStyle = '#2563EB'
  ctx.font = '700 12.5px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(tAdvanced('receipt.header', undefined, loc), left, headerTop + 18)

  ctx.fillStyle = '#0F172A'
  ctx.font = '700 24px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(truncateText(ctx, data.title, headerTextMaxW), left, headerTop + 48)

  ctx.fillStyle = '#475569'
  ctx.font = '500 14px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(truncateText(ctx, data.subtitle, headerTextMaxW), left, headerTop + 72)

  ctx.fillStyle = '#64748B'
  ctx.font = '500 12.5px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(
    truncateText(
      ctx,
      tAdvanced(
        'receipt.metaLine',
        {
          p1: data.period1,
          p2: data.period2,
          date: new Date().toISOString().slice(0, 10),
        },
        loc
      ),
      headerTextMaxW
    ),
    left,
    headerTop + 96
  )

  // --- Header Top-Right: QR Code + "Explore basket" + subtle URL ---
  if (qr) {
    const qrY = headerTop

    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#CBD5E1'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 8)
    ctx.fill()
    ctx.stroke()

    const quiet = 3
    const totalModules = qr.size + quiet * 2
    const innerPad = 5
    const drawable = qrBoxSize - innerPad * 2
    const modSize = drawable / totalModules
    const startX = qrX + innerPad + quiet * modSize
    const startY = qrY + innerPad + quiet * modSize

    ctx.fillStyle = '#0F172A'
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(
            startX + c * modSize,
            startY + r * modSize,
            modSize + 0.15,
            modSize + 0.15
          )
        }
      }
    }

    const qrCenterX = qrX + qrBoxSize / 2
    ctx.textAlign = 'center'
    ctx.fillStyle = '#334155'
    ctx.font = '600 11.5px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(tAdvanced('receipt.exploreBasket', undefined, loc), qrCenterX, qrY + qrBoxSize + 15)

    ctx.fillStyle = '#94A3B8'
    ctx.font = '500 9.5px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText('inflation-calc.xkre.me', qrCenterX, qrY + qrBoxSize + 28)
    ctx.textAlign = 'left'
  }

  // --- Divider 1 ---
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 1
  ctx.setLineDash([5, 5])
  ctx.beginPath()
  ctx.moveTo(left, div1Y)
  ctx.lineTo(right, div1Y)
  ctx.stroke()
  ctx.setLineDash([])

  // --- Itemized Lines ---
  let y = itemsStartY
  for (const row of visibleLines) {
    ctx.fillStyle = '#0F172A'
    ctx.font = '600 14px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(truncateText(ctx, row.label, 390), left, y)

    if (row.sublabel) {
      ctx.fillStyle = '#64748B'
      ctx.font = '400 11.5px system-ui, -apple-system, Segoe UI, sans-serif'
      ctx.fillText(truncateText(ctx, row.sublabel, 390), left, y + 16)
    }

    ctx.textAlign = 'right'
    ctx.fillStyle = '#334155'
    ctx.font = '500 13px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(`${row.v1} → ${row.v2}`, right - 88, y + 4)

    ctx.fillStyle = row.pct.startsWith('-') ? '#047857' : '#2563EB'
    ctx.font = '700 13px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(row.pct, right, y + 4)
    ctx.textAlign = 'left'

    y += rowHeight
  }

  // --- Divider 2 ---
  ctx.strokeStyle = '#CBD5E1'
  ctx.lineWidth = 1
  ctx.setLineDash([5, 5])
  ctx.beginPath()
  ctx.moveTo(left, div2Y)
  ctx.lineTo(right, div2Y)
  ctx.stroke()
  ctx.setLineDash([])

  // --- Bottom Price Summary Box ---
  ctx.fillStyle = '#F1F5F9'
  ctx.beginPath()
  ctx.roundRect(left, summaryY, cardW - 64, summaryH, 10)
  ctx.fill()

  ctx.fillStyle = '#64748B'
  ctx.font = '600 12px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`${data.period1}  →  ${data.period2}`, left + 20, summaryY + 26)

  ctx.fillStyle = '#0F172A'
  ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`RM ${fmtRm(data.value1Rm)}  →  RM ${fmtRm(data.value2Rm)}`, left + 20, summaryY + 60)

  if (data.benchmarkLine) {
    ctx.fillStyle = '#475569'
    ctx.font = '500 12.5px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(truncateText(ctx, data.benchmarkLine, cardW - 260), left + 20, summaryY + 83)
  }

  if (data.changePct !== null) {
    ctx.textAlign = 'right'
    ctx.fillStyle = data.changePct >= 0 ? '#2563EB' : '#047857'
    ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(fmtPct(data.changePct), right - 20, summaryY + 54)
    if (data.cagr !== null) {
      ctx.fillStyle = '#64748B'
      ctx.font = '600 12px system-ui, -apple-system, Segoe UI, sans-serif'
      ctx.fillText(`${fmtPct(data.cagr)} ${tCommon('common.perYear', undefined, loc)}`, right - 20, summaryY + 76)
    }
    ctx.textAlign = 'left'
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

export const generateCpiReceiptPng = async (
  snapshot: CpiBasketSnapshot,
  title?: string,
  loc: Locale = locale.value
): Promise<Blob | null> => {
  const effectiveTitle = title || tAdvanced('bar.defaultCustomCpi', undefined, loc)
  const res = calculateBasketResult({
    items: snapshot.items,
    inputMode: snapshot.inputMode,
    totalValue1: snapshot.totalValue1,
    granularity: snapshot.granularity,
    year1: snapshot.year1,
    month1: snapshot.month1,
    year2: snapshot.year2,
    month2: snapshot.month2,
    locale: loc,
  })
  if (!res.valid) return null

  const p1 =
    snapshot.granularity === 'm'
      ? formatMonthLabel(snapshot.year1, snapshot.month1, loc)
      : String(snapshot.year1)
  const p2 =
    snapshot.granularity === 'm'
      ? formatMonthLabel(snapshot.year2, snapshot.month2, loc)
      : String(snapshot.year2)

  const sortedRows = [...res.rows].sort(
    (a, b) => Math.abs(b.contributionPp) - Math.abs(a.contributionPp)
  )

  const modeLabel =
    snapshot.granularity === 'm'
      ? tCommon('common.monthly', undefined, loc)
      : tCommon('common.yearlyAvg', undefined, loc)

  return renderReceiptCardBlob(
    {
      title: effectiveTitle,
      subtitle: tAdvanced('receipt.cpiSubtitle', { n: res.rows.length, mode: modeLabel }, loc),
      period1: p1,
      period2: p2,
      value1Rm: res.totalValue1,
      value2Rm: res.totalValue2,
      changePct: res.totalChangePct,
      cagr: res.cagr,
      benchmarkLine:
        res.overallChangePct !== null && res.spreadVsOverallPp !== null
          ? tAdvanced(
              'receipt.cpiBenchmark',
              {
                pct: fmtPct(res.overallChangePct),
                spread: `${res.spreadVsOverallPp >= 0 ? '+' : ''}${res.spreadVsOverallPp.toFixed(2)}`,
              },
              loc
            )
          : undefined,
      shareUrl: buildCpiShareUrl(snapshot, effectiveTitle),
      lines: sortedRows.map((r) => ({
        label: `${r.category.code} · ${pickCategoryText(r.category, loc).primary}`,
        sublabel: tAdvanced(
          'receipt.cpiRowSub',
          {
            w: r.sharePct.toFixed(1),
            d: `${r.contributionPp >= 0 ? '+' : ''}${r.contributionPp.toFixed(1)}`,
          },
          loc
        ),
        v1: `RM ${fmtRm(r.value1)}`,
        v2: `RM ${fmtRm(r.value2)}`,
        pct: fmtPct(r.changePct),
      })),
    },
    loc
  )
}

export const generatePriceCatcherReceiptPng = async (
  snapshot: PriceCatcherSnapshot,
  title?: string,
  loc: Locale = locale.value
): Promise<Blob | null> => {
  const premise = getPriceCatcherPremiseByCode(snapshot.premiseCode)
  if (!premise) return null
  const shard = getCachedDistrictShard(premise.slug)
  if (!shard) return null

  const res = calculatePriceCatcherCart({
    premiseCode: snapshot.premiseCode,
    cart: snapshot.cart,
    ym1: snapshot.ym1,
    ym2: snapshot.ym2,
    allowFallback: snapshot.allowFallback,
    shard,
    locale: loc,
  })
  if (!res.ready || res.matchedCount === 0) return null

  const p1 = formatYearMonthLabel(snapshot.ym1, loc)
  const p2 = formatYearMonthLabel(snapshot.ym2, loc)

  return renderReceiptCardBlob(
    {
      title: title || premise.n,
      subtitle: tAdvanced(
        'receipt.pcSubtitle',
        {
          type: premise.t,
          district: premise.d,
          state: premise.s,
          m: res.matchedCount,
          t: res.totalCount,
        },
        loc
      ),
      period1: p1,
      period2: p2,
      value1Rm: res.total1Rm,
      value2Rm: res.total2Rm,
      changePct: res.changePct,
      cagr: res.cagr,
      benchmarkLine: tAdvanced(
        'receipt.pcBenchmark',
        {
          delta: `${res.deltaRm >= 0 ? '+' : '-'}RM ${fmtRm(Math.abs(res.deltaRm))}`,
        },
        loc
      ),
      shareUrl: buildPriceCatcherShareUrl(snapshot, title || premise.n),
      lines: res.rows
        .filter((r) => r.matched)
        .map((r) => ({
          label: `${r.qty}× ${r.item.n}`,
          sublabel: `${r.item.u} · ${r.item.k}`,
          v1: `RM ${fmtRm(r.subtotal1 ?? 0)}`,
          v2: `RM ${fmtRm(r.subtotal2 ?? 0)}`,
          pct: r.changePct !== null ? fmtPct(r.changePct) : '—',
        })),
    },
    loc
  )
}

export const suggestDefaultBasketName = (
  kind: 'cpi' | 'pricecatcher',
  premiseCode?: number | null,
  itemCount = 0,
  loc: Locale = locale.value
): string => {
  if (kind === 'pricecatcher' && premiseCode) {
    const p = getPriceCatcherPremiseByCode(premiseCode)
    if (p) {
      return tAdvanced('bar.defaultPcPremiseName', { premise: p.n, n: itemCount }, loc)
    }
  }
  const today = new Date().toISOString().slice(0, 10)
  return kind === 'pricecatcher'
    ? tAdvanced('bar.defaultPcName', { date: today }, loc)
    : tAdvanced('bar.defaultCpiName', { date: today }, loc)
}

export { getPriceCatcherItemByCode }
