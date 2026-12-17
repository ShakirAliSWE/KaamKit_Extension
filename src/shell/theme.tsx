import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  applyTheme,
  resolveTheme,
  setThemeSetting,
  watchSystemTheme,
  type ThemeSetting,
} from '../lib/preferences'

interface ThemeValue {
  setting: ThemeSetting
  resolved: 'dark' | 'light'
  setSetting: (setting: ThemeSetting) => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

export function ThemeRoot({
  initial,
  children,
}: {
  initial: ThemeSetting
  children: ReactNode
}) {
  const [setting, setSettingState] = useState<ThemeSetting>(initial)
  const settingRef = useRef(setting)
  settingRef.current = setting

  const apply = useCallback((next: ThemeSetting) => {
    applyTheme(resolveTheme(next))
  }, [])

  useEffect(() => {
    apply(setting)
  }, [apply, setting])

  useEffect(() => {
    return watchSystemTheme(() => {
      if (settingRef.current === 'system') apply('system')
    })
  }, [apply])

  const setSetting = useCallback((next: ThemeSetting) => {
    setSettingState(next)
    void setThemeSetting(next)
  }, [])

  const value = useMemo<ThemeValue>(
    () => ({
      setting,
      resolved: resolveTheme(setting),
      setSetting,
    }),
    [setSetting, setting],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('ThemeRoot is missing')
  return value
}
