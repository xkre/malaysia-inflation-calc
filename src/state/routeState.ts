import { calculatorState } from "@/state/calculatorState"
import { showInfo } from "@/state/infoState"
import { supportsMonthlyMode } from "@/services/inflationService"
import { watch } from 'vue'
import { router } from "@/router"

import { RouteState } from "@/types/route"
import { RouteLocationRaw } from "vue-router"

const { year1, year2, month1, month2, granularity, value1, inflationType, part } = calculatorState

export const setupWatch = () => {
  watch([year1, year2, month1, month2, granularity, value1, inflationType, part, showInfo], () => {
    if (router.currentRoute.value.name !== 'simple') return

    const isMonthly =
      granularity.value === 'm' && supportsMonthlyMode(inflationType.value, part.value)

    const state: RouteState = {
      y1: year1.value,
      y2: year2.value,
      v1: value1.value,
      i: inflationType.value,
      p: part.value,
      s: showInfo.value ? 1 : 0,
      ...(isMonthly ? { g: 'm' as const, m1: month1.value, m2: month2.value } : {}),
    }

    const location: RouteLocationRaw = {
      name: 'simple',
      query: state
    }

    router.replace(location)
  })
}
