import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AppSettings, HistoryEntry, Playlist, Song } from '../../domain/models'

interface MusicPlayerDB extends DBSchema {
  songs: {
    key: string
    value: Song
    indexes: { 'by-driveFileId': string; 'by-favorite': number }
  }
  playlists: {
    key: string
    value: Playlist
  }
  history: {
    key: number
    value: HistoryEntry
    indexes: { 'by-playedAt': number }
  }
  settings: {
    key: string
    value: AppSettings
  }
  audioCache: {
    key: string
    value: { songId: string; blob: Blob; cachedAt: number }
  }
}

const DB_NAME = 'offline-music-player'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<MusicPlayerDB>> | null = null

export function getDb(): Promise<IDBPDatabase<MusicPlayerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MusicPlayerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const songs = db.createObjectStore('songs', { keyPath: 'id' })
        songs.createIndex('by-driveFileId', 'driveFileId', { unique: true })
        songs.createIndex('by-favorite', 'favorite')

        db.createObjectStore('playlists', { keyPath: 'id' })

        const history = db.createObjectStore('history', { autoIncrement: true })
        history.createIndex('by-playedAt', 'playedAt')

        db.createObjectStore('settings')

        db.createObjectStore('audioCache', { keyPath: 'songId' })
      },
    })
  }
  return dbPromise
}

export type { MusicPlayerDB }
