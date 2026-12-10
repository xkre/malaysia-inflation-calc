import { ref } from 'vue'
import type { LocationQuery } from 'vue-router'
import {
  buildPresetCartForPremise,
  getAllPriceCatcherPremises,
  getCachedDistrictShard,
  getPremiseMainCategory,
  getPriceCatcherDistricts,
  getPriceCatcherMeta,
  getPriceCatcherPremiseByCode,
  getPriceCatcherPremises,
  getPriceCatcherPremisesByCategory,
  getPriceCatcherStates,
  loadDistrictShard,
  loadPriceCatcherLookups,
} from '@/services/priceCatcherService'
import type {
  CartItemInput,
  PriceCatcherCartPresetId,
  PriceCatcherCategory,
  PriceCatcherPremise,
} from '@/types/priceCatcher'

const selectedCategory = ref<PriceCatcherCategory>('groceries')
const selectedState = ref<string>('')
const selectedDistrict = ref<string>('')
const selectedPremiseType = ref<string>('all')
const selectedPremiseCode = ref<number | null>(null)
const ym1 = ref<string>('2024-01')
const ym2 = ref<string>('2026-11')
const allowFallback = ref<boolean>(true)
const cart = ref<CartItemInput[]>([])
const activeCartPresetId = ref<PriceCatcherCartPresetId | null>('household-low')
const initialized = ref<boolean>(false)

const pickBestPremise = (list: PriceCatcherPremise[]): PriceCatcherPremise | undefined =>
  [...list].sort((a, b) => b.lm - a.lm || b.rc - a.rc || b.ic - a.ic)[0]

interface PendingQueryHydration {
  premiseCode?: number
  ym1?: string
  ym2?: string
  allowFallback?: boolean
  cart?: CartItemInput[]
}

let pendingQueryHydration: PendingQueryHydration | null = null

const readQueryStr = (val: unknown): string | null => {
  if (typeof val === 'string') return val
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0]
  return null
}

export const serializePriceCatcherCartParam = (list: CartItemInput[]): string =>
  list.map((it) => `${it.itemCode}:${it.qty}`).join(',')

export const parsePriceCatcherCartParam = (raw: string | null): CartItemInput[] | null => {
  if (!raw || !raw.trim()) return null
  const seen = new Set<number>()
  const out: CartItemInput[] = []
  for (const token of raw.split(',')) {
    const [codeStr, qtyStr] = token.split(':')
    const itemCode = Number(codeStr)
    const qty = Number(qtyStr)
    if (!Number.isInteger(itemCode) || itemCode <= 0 || seen.has(itemCode)) continue
    const safeQty = Number.isFinite(qty) ? Math.max(1, Math.min(99, Math.round(qty))) : 1
    seen.add(itemCode)
    out.push({ itemCode, qty: safeQty })
  }
  return out.length > 0 ? out : null
}

export const queuePriceCatcherQueryHydration = (
  query: LocationQuery | Record<string, unknown>
): void => {
  const ymRegex = /^\d{4}-\d{2}$/
  const pRaw = readQueryStr(query.p)
  const pNum = pRaw ? Number(pRaw) : NaN
  const pm1Raw = readQueryStr(query.pm1)
  const pm2Raw = readQueryStr(query.pm2)
  const fbRaw = readQueryStr(query.fb)
  const cartParsed = parsePriceCatcherCartParam(readQueryStr(query.c))

  if (
    !Number.isInteger(pNum) &&
    !pm1Raw &&
    !pm2Raw &&
    !fbRaw &&
    !cartParsed
  ) {
    return
  }

  pendingQueryHydration = {
    premiseCode: Number.isInteger(pNum) && pNum > 0 ? pNum : undefined,
    ym1: pm1Raw && ymRegex.test(pm1Raw) ? pm1Raw : undefined,
    ym2: pm2Raw && ymRegex.test(pm2Raw) ? pm2Raw : undefined,
    allowFallback: fbRaw === '0' ? false : fbRaw === '1' ? true : undefined,
    cart: cartParsed ?? undefined,
  }
}

export const applyPriceCatcherSnapshot = async (snapshot: {
  premiseCode: number
  ym1: string
  ym2: string
  allowFallback: boolean
  cart: CartItemInput[]
}): Promise<boolean> => {
  await loadPriceCatcherLookups()
  const premise = getPriceCatcherPremiseByCode(snapshot.premiseCode)
  if (!premise) return false

  const meta = getPriceCatcherMeta()
  if (meta) {
    if (meta.dates.includes(snapshot.ym1)) ym1.value = snapshot.ym1
    if (meta.dates.includes(snapshot.ym2)) ym2.value = snapshot.ym2
  } else {
    ym1.value = snapshot.ym1
    ym2.value = snapshot.ym2
  }
  allowFallback.value = snapshot.allowFallback
  selectedCategory.value = getPremiseMainCategory(premise.t)
  selectedState.value = premise.s
  selectedDistrict.value = premise.d
  selectedPremiseType.value = 'all'
  selectedPremiseCode.value = premise.c

  await loadDistrictShard(premise.slug)
  cart.value = snapshot.cart.map((c) => ({ ...c }))
  activeCartPresetId.value = null
  initialized.value = true
  return true
}

export const initializePriceCatcherState = async (): Promise<void> => {
  await loadPriceCatcherLookups()

  // Apply queued shared-URL hydration if present
  if (pendingQueryHydration) {
    const q = pendingQueryHydration
    pendingQueryHydration = null
    const meta = getPriceCatcherMeta()

    if (q.ym1 && (!meta || meta.dates.includes(q.ym1))) ym1.value = q.ym1
    if (q.ym2 && (!meta || meta.dates.includes(q.ym2))) ym2.value = q.ym2
    if (q.allowFallback !== undefined) allowFallback.value = q.allowFallback

    if (q.premiseCode) {
      const premise = getPriceCatcherPremiseByCode(q.premiseCode)
      if (premise) {
        selectedCategory.value = getPremiseMainCategory(premise.t)
        selectedState.value = premise.s
        selectedDistrict.value = premise.d
        selectedPremiseType.value = 'all'
        selectedPremiseCode.value = premise.c
        const shard = await loadDistrictShard(premise.slug)
        if (q.cart && q.cart.length > 0) {
          cart.value = q.cart
          activeCartPresetId.value = null
        } else if (cart.value.length === 0) {
          const presetId = activeCartPresetId.value ?? 'household-low'
          cart.value = buildPresetCartForPremise(
            presetId,
            premise.c,
            shard,
            ym1.value,
            ym2.value,
            allowFallback.value
          )
        }
        initialized.value = true
        return
      }
    }
  }

  if (initialized.value) return

  const meta = getPriceCatcherMeta()
  if (meta && meta.dates.length > 0) {
    // Prefer latest completed month (e.g. Nov 2026 when Dec is partial) or maxMonth
    const latestIdx = meta.dates.length >= 2 ? meta.dates.length - 2 : meta.dates.length - 1
    const defaultYm2 = meta.dates[latestIdx]
    const defaultYm1 = meta.dates[Math.max(0, latestIdx - 24)]
    ym2.value = defaultYm2
    ym1.value = defaultYm1

    // Pick a rich, active supermarket in W.P. Kuala Lumpur (or highest-item active premise) as default
    const allPremises = getAllPriceCatcherPremises()
    const activeKlSupermarket = allPremises
      .filter(
        (p) =>
          p.s === 'W.P. Kuala Lumpur' &&
          p.t.toLowerCase().includes('supermarket') &&
          p.lm >= latestIdx - 1 &&
          p.fm <= Math.max(0, latestIdx - 24)
      )
      .sort((a, b) => b.rc - a.rc || b.ic - a.ic)[0]

    const fallbackPremise =
      activeKlSupermarket ??
      [...allPremises].sort((a, b) => b.lm - a.lm || b.rc - a.rc || b.ic - a.ic)[0]

    if (fallbackPremise) {
      selectedCategory.value = getPremiseMainCategory(fallbackPremise.t)
      selectedState.value = fallbackPremise.s
      selectedDistrict.value = fallbackPremise.d
      selectedPremiseType.value = 'all'
      selectedPremiseCode.value = fallbackPremise.c

      const shard = await loadDistrictShard(fallbackPremise.slug)
      if (cart.value.length === 0) {
        const presetId = activeCartPresetId.value ?? 'household-low'
        cart.value = buildPresetCartForPremise(
          presetId,
          fallbackPremise.c,
          shard,
          ym1.value,
          ym2.value,
          allowFallback.value
        )
        activeCartPresetId.value = presetId
      }
    }
  }

  initialized.value = true
}

export const selectPriceCatcherCategory = async (category: PriceCatcherCategory) => {
  if (selectedCategory.value === category && selectedPremiseCode.value !== null) return
  selectedCategory.value = category
  selectedPremiseType.value = 'all'

  // Try to preserve current state & district first
  const sameDistrictPremises =
    selectedState.value && selectedDistrict.value
      ? getPriceCatcherPremises(selectedState.value, selectedDistrict.value, category)
      : []

  if (sameDistrictPremises.length > 0) {
    const best = pickBestPremise(sameDistrictPremises)
    if (best) {
      await selectPriceCatcherPremise(best.c, true)
      return
    }
  }

  // Otherwise pick the richest premise in the same state under the new category
  const stateDistricts = selectedState.value
    ? getPriceCatcherDistricts(selectedState.value, category)
    : []
  if (stateDistricts.length > 0) {
    const statePremises = stateDistricts.flatMap((d) =>
      getPriceCatcherPremises(selectedState.value, d, category)
    )
    const best = pickBestPremise(statePremises)
    if (best) {
      await selectPriceCatcherPremise(best.c, true)
      return
    }
  }

  // Fallback across all premises in the category
  const availableStates = getPriceCatcherStates(category)
  const fallbackPremise = pickBestPremise(getPriceCatcherPremisesByCategory(category))
  if (fallbackPremise) {
    await selectPriceCatcherPremise(fallbackPremise.c, true)
  } else {
    selectedState.value = availableStates[0] ?? ''
    selectedDistrict.value = ''
    selectedPremiseCode.value = null
  }
}

export const selectPriceCatcherState = async (state: string) => {
  selectedState.value = state
  const districts = getPriceCatcherDistricts(state, selectedCategory.value)
  const nextDistrict = districts[0] ?? ''
  await selectPriceCatcherDistrict(nextDistrict)
}

export const selectPriceCatcherDistrict = async (district: string) => {
  selectedDistrict.value = district
  selectedPremiseType.value = 'all'
  const premises = getPriceCatcherPremises(selectedState.value, district, selectedCategory.value)
  const best = pickBestPremise(premises)
  if (best) {
    await selectPriceCatcherPremise(best.c, true)
  } else {
    selectedPremiseCode.value = null
  }
}

export const selectPriceCatcherPremise = async (premiseCode: number, refreshStarter = false) => {
  const premise = getPriceCatcherPremiseByCode(premiseCode)
  if (!premise) return

  selectedCategory.value = getPremiseMainCategory(premise.t)
  selectedState.value = premise.s
  selectedDistrict.value = premise.d
  selectedPremiseCode.value = premise.c

  const shard = await loadDistrictShard(premise.slug)
  if (refreshStarter || cart.value.length === 0) {
    const presetId = activeCartPresetId.value ?? 'household-low'
    cart.value = buildPresetCartForPremise(
      presetId,
      premise.c,
      shard,
      ym1.value,
      ym2.value,
      allowFallback.value
    )
    activeCartPresetId.value = presetId
  }
}

export const applyPriceCatcherPreset = async (presetId: PriceCatcherCartPresetId) => {
  if (selectedPremiseCode.value === null) return
  const premise = getPriceCatcherPremiseByCode(selectedPremiseCode.value)
  if (!premise) return

  const shard = getCachedDistrictShard(premise.slug) ?? (await loadDistrictShard(premise.slug))
  cart.value = buildPresetCartForPremise(
    presetId,
    premise.c,
    shard,
    ym1.value,
    ym2.value,
    allowFallback.value
  )
  activeCartPresetId.value = presetId
}

export const addCartItem = (itemCode: number): 'added' | 'incremented' => {
  activeCartPresetId.value = null
  const existing = cart.value.find((c) => c.itemCode === itemCode)
  if (existing) {
    cart.value = cart.value.map((c) =>
      c.itemCode === itemCode ? { ...c, qty: Math.min(99, c.qty + 1) } : c
    )
    return 'incremented'
  }
  cart.value = [...cart.value, { itemCode, qty: 1 }]
  return 'added'
}

export const updateCartItemQty = (itemCode: number, qty: number) => {
  activeCartPresetId.value = null
  const safe = Number.isFinite(qty) ? Math.max(1, Math.min(99, Math.round(qty))) : 1
  cart.value = cart.value.map((c) => (c.itemCode === itemCode ? { ...c, qty: safe } : c))
}

export const removeCartItem = (itemCode: number) => {
  activeCartPresetId.value = null
  cart.value = cart.value.filter((c) => c.itemCode !== itemCode)
}

export const clearCart = () => {
  activeCartPresetId.value = null
  cart.value = []
}

export const priceCatcherState = {
  selectedCategory,
  selectedState,
  selectedDistrict,
  selectedPremiseType,
  selectedPremiseCode,
  ym1,
  ym2,
  allowFallback,
  cart,
  activeCartPresetId,
  initialized,
}
