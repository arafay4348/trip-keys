import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

const KEY = 'tripkeys_theme'
const LEGACY_THEME_KEY = 'car_rental_theme'

type Theme = 'light' | 'dark'

type ThemeContextValue = {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    let v = localStorage.getItem(KEY)
    if (v == null && localStorage.getItem(LEGACY_THEME_KEY) === 'dark') {
      v = 'dark'
      localStorage.setItem(KEY, v)
      localStorage.removeItem(LEGACY_THEME_KEY)
    }
    return v === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function applyThemeClass(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => readTheme())

  useLayoutEffect(() => {
    applyThemeClass(theme)
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* ignore quota / private mode */
    }
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
