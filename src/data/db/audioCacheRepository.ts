import { getDb } from './database'
import { setCached } from './songsRepository'

export async function getCachedAudio(songId: string): Promise<Blob | undefined> {
  const db = await getDb()
  const entry = await db.get('audioCache', songId)
  return entry?.blob
}

export async function cacheAudio(songId: string, blob: Blob): Promise<void> {
  const db = await getDb()
  await db.put('audioCache', { songId, blob, cachedAt: Date.now() })
  await setCached(songId, true)
}

export async function isAudioCached(songId: string): Promise<boolean> {
  const db = await getDb()
  const entry = await db.get('audioCache', songId)
  return entry !== undefined
}

export async function removeCachedAudio(songId: string): Promise<void> {
  const db = await getDb()
  await db.delete('audioCache', songId)
  await setCached(songId, false)
}

export async function getCacheSizeBytes(): Promise<number> {
  const db = await getDb()
  const all = await db.getAll('audioCache')
  return all.reduce((sum, entry) => sum + entry.blob.size, 0)
}

export async function clearAllCachedAudio(): Promise<void> {
  const db = await getDb()
  const keys = await db.getAllKeys('audioCache')
  const tx = db.transaction('audioCache', 'readwrite')
  await Promise.all(keys.map((key) => tx.store.delete(key)))
  await tx.done
  const songsTx = (await getDb()).transaction('songs', 'readwrite')
  let cursor = await songsTx.store.openCursor()
  while (cursor) {
    if (cursor.value.cached) {
      await cursor.update({ ...cursor.value, cached: false })
    }
    cursor = await cursor.continue()
  }
  await songsTx.done
}
