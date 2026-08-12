import { getAllSongs, upsertSongs } from '../db/songsRepository'
import { getAllPlaylists } from '../db/playlistsRepository'
import { getDb } from '../db/database'
import { getSettings, saveSettings } from '../db/settingsRepository'
import { notifyChanged } from '../db/dataEvents'

const BACKUP_VERSION = 1

export interface BackupPayload {
  version: number
  exportedAt: number
  songs: Awaited<ReturnType<typeof getAllSongs>>
  playlists: Awaited<ReturnType<typeof getAllPlaylists>>
  settings: Awaited<ReturnType<typeof getSettings>>
}

export async function exportBackup(): Promise<BackupPayload> {
  const [songs, playlists, settings] = await Promise.all([getAllSongs(), getAllPlaylists(), getSettings()])
  return { version: BACKUP_VERSION, exportedAt: Date.now(), songs, playlists, settings }
}

export function downloadBackup(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const date = new Date(payload.exportedAt).toISOString().slice(0, 10)
  a.href = url
  a.download = `offline-music-player-backup-${date}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.songs)) {
    throw new Error('That file does not look like a valid backup.')
  }

  await upsertSongs(payload.songs)

  const db = await getDb()
  const tx = db.transaction('playlists', 'readwrite')
  await Promise.all(payload.playlists.map((p) => tx.store.put(p)))
  await tx.done
  notifyChanged('playlists')

  if (payload.settings) {
    await saveSettings(payload.settings)
  }
}
