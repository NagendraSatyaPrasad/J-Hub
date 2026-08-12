export interface Song {
  id: string
  driveFileId: string
  title: string
  artist: string
  album: string
  mimeType: string
  sizeBytes: number
  durationSec: number | null
  artworkUrl: string | null
  dateAdded: number
  playCount: number
  lastPlayed: number | null
  favorite: boolean
  cached: boolean
  available: boolean
}

export interface Playlist {
  id: string
  name: string
  songIds: string[]
  createdAt: number
  updatedAt: number
}

export type RepeatMode = 'off' | 'one' | 'all'

export interface PlaybackState {
  queue: string[]
  currentIndex: number
  isPlaying: boolean
  positionSec: number
  shuffle: boolean
  repeatMode: RepeatMode
}

export interface AppSettings {
  driveFolderLink: string | null
  driveFolderId: string | null
  theme: 'light' | 'dark' | 'system'
  sleepTimerMinutes: number | null
}

export interface HistoryEntry {
  songId: string
  playedAt: number
}
