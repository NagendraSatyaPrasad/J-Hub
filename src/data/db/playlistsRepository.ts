import type { Playlist } from '../../domain/models'
import { getDb } from './database'
import { notifyChanged } from './dataEvents'

export async function getAllPlaylists(): Promise<Playlist[]> {
  const db = await getDb()
  return db.getAll('playlists')
}

export async function getPlaylist(id: string): Promise<Playlist | undefined> {
  const db = await getDb()
  return db.get('playlists', id)
}

export async function createPlaylist(name: string): Promise<Playlist> {
  const db = await getDb()
  const now = Date.now()
  const playlist: Playlist = {
    id: crypto.randomUUID(),
    name,
    songIds: [],
    createdAt: now,
    updatedAt: now,
  }
  await db.put('playlists', playlist)
  notifyChanged('playlists')
  return playlist
}

export async function renamePlaylist(id: string, name: string): Promise<void> {
  const db = await getDb()
  const playlist = await db.get('playlists', id)
  if (!playlist) return
  playlist.name = name
  playlist.updatedAt = Date.now()
  await db.put('playlists', playlist)
  notifyChanged('playlists')
}

export async function deletePlaylist(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('playlists', id)
  notifyChanged('playlists')
}

export async function addSongToPlaylist(playlistId: string, songId: string): Promise<void> {
  const db = await getDb()
  const playlist = await db.get('playlists', playlistId)
  if (!playlist || playlist.songIds.includes(songId)) return
  playlist.songIds.push(songId)
  playlist.updatedAt = Date.now()
  await db.put('playlists', playlist)
  notifyChanged('playlists')
}

export async function removeSongFromPlaylist(playlistId: string, songId: string): Promise<void> {
  const db = await getDb()
  const playlist = await db.get('playlists', playlistId)
  if (!playlist) return
  playlist.songIds = playlist.songIds.filter((id) => id !== songId)
  playlist.updatedAt = Date.now()
  await db.put('playlists', playlist)
  notifyChanged('playlists')
}

export async function reorderPlaylist(playlistId: string, songIds: string[]): Promise<void> {
  const db = await getDb()
  const playlist = await db.get('playlists', playlistId)
  if (!playlist) return
  playlist.songIds = songIds
  playlist.updatedAt = Date.now()
  await db.put('playlists', playlist)
  notifyChanged('playlists')
}
