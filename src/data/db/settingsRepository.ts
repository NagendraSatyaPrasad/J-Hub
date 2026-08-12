import type { AppSettings } from '../../domain/models'
import { getDb } from './database'

const SETTINGS_KEY = 'app-settings'

const DEFAULT_SETTINGS: AppSettings = {
  driveFolderLink: null,
  driveFolderId: null,
  theme: 'system',
  sleepTimerMinutes: null,
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb()
  const stored = await db.get('settings', SETTINGS_KEY)
  return stored ?? DEFAULT_SETTINGS
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb()
  await db.put('settings', settings, SETTINGS_KEY)
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings()
  const next = { ...current, ...patch }
  await saveSettings(next)
  return next
}
