import { ref } from 'vue'

export type Locale = 'en' | 'ms'

const STORAGE_KEY = 'locale'

function getStoredLocale(): Locale | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'ms') {
      return stored
    }
  } catch {
    // Ignore storage access errors (e.g., restricted privacy mode)
  }
  return null
}

function getSystemLocale(): Locale {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    return navigator.language.toLowerCase().startsWith('ms') ? 'ms' : 'en'
  }
  return 'en'
}

function applyLocaleToDom(mode: Locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = mode
}

export const locale = ref<Locale>(getStoredLocale() ?? getSystemLocale())

export function setLocale(mode: Locale) {
  locale.value = mode
  applyLocaleToDom(mode)
  try {
    window.localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // Ignore storage access errors
  }
}

export function initLocale() {
  const resolved = getStoredLocale() ?? getSystemLocale()
  locale.value = resolved
  applyLocaleToDom(resolved)
}
