import { useEffect, useState, useCallback } from 'react'
import { getSettings, updateSettings } from '../../data/db/settingsRepository'
import type { AppSettings } from '../../domain/models'

export function useTheme() {
  const [theme, setThemeState] = useState<AppSettings['theme']>('system')

  useEffect(() => {
    getSettings().then((s) => applyTheme(s.theme))
  }, [])

  const applyTheme = (value: AppSettings['theme']) => {
    setThemeState(value)
    if (value === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', value)
    }
  }

  const setTheme = useCallback(async (value: AppSettings['theme']) => {
    applyTheme(value)
    await updateSettings({ theme: value })
  }, [])

  return { theme, setTheme }
}
