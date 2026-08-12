import type { Song } from '../../domain/models'
import { listAudioFilesInFolder, type DriveFile } from './driveApi'
import { getAllSongs, upsertSongs, markSongsUnavailable } from '../db/songsRepository'

function parseTitleAndArtist(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.[a-zA-Z0-9]+$/, '')
  const separatorMatch = withoutExt.match(/^(.+?)\s*-\s*(.+)$/)
  if (separatorMatch) {
    return { artist: separatorMatch[1].trim(), title: separatorMatch[2].trim() }
  }
  return { artist: 'Unknown Artist', title: withoutExt.trim() }
}

function driveFileToSong(file: DriveFile, existing: Song | undefined): Song {
  const { title, artist } = parseTitleAndArtist(file.name)
  return {
    id: existing?.id ?? crypto.randomUUID(),
    driveFileId: file.id,
    title: existing?.title ?? title,
    artist: existing?.artist ?? artist,
    album: existing?.album ?? 'Unknown Album',
    mimeType: file.mimeType,
    sizeBytes: file.size ? Number(file.size) : 0,
    durationSec: existing?.durationSec ?? null,
    artworkUrl: existing?.artworkUrl ?? null,
    dateAdded: existing?.dateAdded ?? Date.now(),
    playCount: existing?.playCount ?? 0,
    lastPlayed: existing?.lastPlayed ?? null,
    favorite: existing?.favorite ?? false,
    cached: existing?.cached ?? false,
    available: true,
  }
}

export interface SyncResult {
  added: number
  updated: number
  missing: number
  total: number
}

export async function syncLibraryFromDrive(folderId: string, apiKey: string): Promise<SyncResult> {
  const [driveFiles, existingSongs] = await Promise.all([
    listAudioFilesInFolder(folderId, apiKey),
    getAllSongs(),
  ])

  const existingByDriveId = new Map(existingSongs.map((song) => [song.driveFileId, song]))
  const driveIdsPresent = new Set(driveFiles.map((f) => f.id))

  let added = 0
  let updated = 0

  const songs = driveFiles.map((file) => {
    const existing = existingByDriveId.get(file.id)
    if (existing) updated += 1
    else added += 1
    return driveFileToSong(file, existing)
  })

  await upsertSongs(songs)
  await markSongsUnavailable(driveIdsPresent)

  const missing = existingSongs.filter((s) => !driveIdsPresent.has(s.driveFileId)).length

  return { added, updated, missing, total: driveFiles.length }
}
