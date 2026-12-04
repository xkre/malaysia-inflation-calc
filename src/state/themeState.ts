import { ref } from 'vue'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

function getStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') {
      return stored
    }
  } catch {
    // Ignore storage access errors (e.g., restricted privacy mode)
  }
  return null
}

function getSystemTheme(): Theme {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

function applyThemeToDom(mode: Theme) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('dark', mode === 'dark')
}

export const theme = ref<Theme>(getStoredTheme() ?? getSystemTheme())

export function setTheme(mode: Theme) {
  theme.value = mode
  applyThemeToDom(mode)
  try {
    window.localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // Ignore storage access errors
  }
}

let mediaQueryInitialized = false

export function initTheme() {
  const resolved = getStoredTheme() ?? getSystemTheme()
  theme.value = resolved
  applyThemeToDom(resolved)

  if (!mediaQueryInitialized && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mediaQueryInitialized = true
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      if (getStoredTheme() === null) {
        const next: Theme = event.matches ? 'dark' : 'light'
        theme.value = next
        applyThemeToDom(next)
      }
    }

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange)
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(handleChange)
    }
  }
}
