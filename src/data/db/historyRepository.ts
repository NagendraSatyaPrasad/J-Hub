import type { HistoryEntry } from '../../domain/models'
import { getDb } from './database'
import { notifyChanged } from './dataEvents'

const MAX_HISTORY_ENTRIES = 200

export async function recordPlay(songId: string): Promise<void> {
  const db = await getDb()
  await db.add('history', { songId, playedAt: Date.now() })

  const count = await db.count('history')
  if (count > MAX_HISTORY_ENTRIES) {
    const tx = db.transaction('history', 'readwrite')
    let toDelete = count - MAX_HISTORY_ENTRIES
    let cursor = await tx.store.index('by-playedAt').openCursor()
    while (cursor && toDelete > 0) {
      await cursor.delete()
      toDelete -= 1
      cursor = await cursor.continue()
    }
    await tx.done
  }
  notifyChanged('history')
}

export async function getRecentHistory(limit = 50): Promise<HistoryEntry[]> {
  const db = await getDb()
  const all = await db.getAllFromIndex('history', 'by-playedAt')
  return all.reverse().slice(0, limit)
}

export async function clearHistory(): Promise<void> {
  const db = await getDb()
  await db.clear('history')
  notifyChanged('history')
}
