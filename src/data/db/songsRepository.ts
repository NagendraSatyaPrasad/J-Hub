import type { Song } from '../../domain/models'
import { getDb } from './database'
import { notifyChanged } from './dataEvents'

export async function getAllSongs(): Promise<Song[]> {
  const db = await getDb()
  return db.getAll('songs')
}

export async function getSong(id: string): Promise<Song | undefined> {
  const db = await getDb()
  return db.get('songs', id)
}

export async function getSongByDriveFileId(driveFileId: string): Promise<Song | undefined> {
  const db = await getDb()
  return db.getFromIndex('songs', 'by-driveFileId', driveFileId)
}

export async function upsertSong(song: Song): Promise<void> {
  const db = await getDb()
  await db.put('songs', song)
  notifyChanged('songs')
}

export async function upsertSongs(songs: Song[]): Promise<void> {
  const db = await getDb()
  const tx = db.transaction('songs', 'readwrite')
  await Promise.all(songs.map((song) => tx.store.put(song)))
  await tx.done
  notifyChanged('songs')
}

export async function deleteSong(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('songs', id)
  notifyChanged('songs')
}

export async function markSongsUnavailable(driveFileIdsPresent: Set<string>): Promise<void> {
  const db = await getDb()
  const all = await db.getAll('songs')
  const tx = db.transaction('songs', 'readwrite')
  await Promise.all(
    all.map((song) => {
      const available = driveFileIdsPresent.has(song.driveFileId)
      if (song.available !== available) {
        return tx.store.put({ ...song, available })
      }
      return Promise.resolve()
    }),
  )
  await tx.done
  notifyChanged('songs')
}

export async function incrementPlayCount(id: string): Promise<void> {
  const db = await getDb()
  const song = await db.get('songs', id)
  if (!song) return
  song.playCount += 1
  song.lastPlayed = Date.now()
  await db.put('songs', song)
  notifyChanged('songs')
}

export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  const db = await getDb()
  const song = await db.get('songs', id)
  if (!song) return
  song.favorite = favorite
  await db.put('songs', song)
  notifyChanged('songs')
}

export async function setCached(id: string, cached: boolean): Promise<void> {
  const db = await getDb()
  const song = await db.get('songs', id)
  if (!song) return
  song.cached = cached
  await db.put('songs', song)
  notifyChanged('songs')
}
