import type { RepeatMode, Song } from '../domain/models'
import { getDriveFileDownloadUrl, fetchDriveFileBlob } from '../data/drive/driveApi'
import { getCachedAudio, cacheAudio } from '../data/db/audioCacheRepository'
import { incrementPlayCount } from '../data/db/songsRepository'
import { recordPlay } from '../data/db/historyRepository'

export interface PlaybackSnapshot {
  queue: Song[]
  currentIndex: number
  currentSong: Song | null
  isPlaying: boolean
  positionSec: number
  durationSec: number
  shuffle: boolean
  repeatMode: RepeatMode
  isLoading: boolean
  error: string | null
}

function shuffleArray(indices: number[]): number[] {
  const arr = [...indices]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export class PlaybackEngine {
  private audio: HTMLAudioElement
  private apiKey: string
  private queue: Song[] = []
  private playOrder: number[] = []
  private orderPosition = -1
  private shuffle = false
  private repeatMode: RepeatMode = 'off'
  private isLoading = false
  private error: string | null = null
  private currentObjectUrl: string | null = null
  private listeners = new Set<() => void>()

  constructor(apiKey: string) {
    this.apiKey = apiKey
    this.audio = new Audio()
    this.audio.preload = 'auto'
    this.audio.addEventListener('play', () => this.emit())
    this.audio.addEventListener('pause', () => this.emit())
    this.audio.addEventListener('timeupdate', () => {
      this.updateMediaSessionPosition()
      this.emit()
    })
    this.audio.addEventListener('durationchange', () => this.emit())
    this.audio.addEventListener('ended', () => this.handleEnded())
    this.audio.addEventListener('error', () => {
      this.error = 'Playback failed for this track. Skipping to next.'
      this.isLoading = false
      this.emit()
      window.setTimeout(() => this.next(), 800)
    })

    this.setupMediaSession()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit() {
    this.listeners.forEach((l) => l())
  }

  getSnapshot(): PlaybackSnapshot {
    const currentSong = this.currentSongIndex() >= 0 ? this.queue[this.currentSongIndex()] : null
    return {
      queue: this.queue,
      currentIndex: this.currentSongIndex(),
      currentSong,
      isPlaying: !this.audio.paused && !this.audio.ended,
      positionSec: this.audio.currentTime || 0,
      durationSec: this.audio.duration || currentSong?.durationSec || 0,
      shuffle: this.shuffle,
      repeatMode: this.repeatMode,
      isLoading: this.isLoading,
      error: this.error,
    }
  }

  private currentSongIndex(): number {
    if (this.orderPosition < 0 || this.orderPosition >= this.playOrder.length) return -1
    return this.playOrder[this.orderPosition]
  }

  async setQueue(songs: Song[], startIndex: number) {
    this.queue = songs
    this.rebuildOrder(startIndex)
    await this.loadAndPlayCurrent()
  }

  private rebuildOrder(preferredIndex: number) {
    const indices = this.queue.map((_, i) => i)
    this.playOrder = this.shuffle ? shuffleArray(indices) : indices
    const pos = this.playOrder.indexOf(preferredIndex)
    this.orderPosition = pos >= 0 ? pos : 0
  }

  toggleShuffle() {
    this.shuffle = !this.shuffle
    const currentIdx = this.currentSongIndex()
    this.rebuildOrder(currentIdx >= 0 ? currentIdx : 0)
    this.emit()
  }

  setRepeatMode(mode: RepeatMode) {
    this.repeatMode = mode
    this.emit()
  }

  private async handleEnded() {
    if (this.repeatMode === 'one') {
      this.audio.currentTime = 0
      await this.audio.play()
      return
    }
    await this.next()
  }

  async next() {
    if (this.playOrder.length === 0) return
    const atEnd = this.orderPosition >= this.playOrder.length - 1
    if (atEnd) {
      if (this.repeatMode === 'all') {
        this.orderPosition = 0
      } else {
        this.pause()
        return
      }
    } else {
      this.orderPosition += 1
    }
    await this.loadAndPlayCurrent()
  }

  async previous() {
    if (this.playOrder.length === 0) return
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0
      return
    }
    if (this.orderPosition <= 0) {
      this.orderPosition = this.repeatMode === 'all' ? this.playOrder.length - 1 : 0
    } else {
      this.orderPosition -= 1
    }
    await this.loadAndPlayCurrent()
  }

  async playIndexInQueue(queueIndex: number) {
    const pos = this.playOrder.indexOf(queueIndex)
    this.orderPosition = pos >= 0 ? pos : 0
    await this.loadAndPlayCurrent()
  }

  private async loadAndPlayCurrent() {
    const song = this.queue[this.currentSongIndex()]
    if (!song) return
    this.error = null
    this.isLoading = true
    this.emit()

    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl)
      this.currentObjectUrl = null
    }

    try {
      const cachedBlob = await getCachedAudio(song.id)
      if (cachedBlob) {
        this.currentObjectUrl = URL.createObjectURL(cachedBlob)
        this.audio.src = this.currentObjectUrl
      } else {
        this.audio.src = getDriveFileDownloadUrl(song.driveFileId, this.apiKey)
        this.cacheInBackground(song)
      }
      await this.audio.play()
      await incrementPlayCount(song.id)
      await recordPlay(song.id)
      this.updateMediaSessionMetadata(song)
    } catch {
      this.error = `Could not play "${song.title}".`
    } finally {
      this.isLoading = false
      this.emit()
    }
  }

  private async cacheInBackground(song: Song) {
    try {
      const blob = await fetchDriveFileBlob(song.driveFileId, this.apiKey)
      await cacheAudio(song.id, blob)
    } catch {
      // Caching is best-effort; playback already proceeds via direct stream.
    }
  }

  async play() {
    await this.audio.play()
  }

  pause() {
    this.audio.pause()
  }

  togglePlayPause() {
    if (this.audio.paused) void this.audio.play()
    else this.audio.pause()
  }

  seek(seconds: number) {
    this.audio.currentTime = seconds
  }

  removeFromQueue(queueIndex: number) {
    if (queueIndex === this.currentSongIndex()) return
    this.queue = this.queue.filter((_, i) => i !== queueIndex)
    const currentIdx = this.currentSongIndex()
    const adjustedCurrent = currentIdx > queueIndex ? currentIdx - 1 : currentIdx
    this.rebuildOrder(Math.max(adjustedCurrent, 0))
    this.emit()
  }

  reorderQueue(fromIndex: number, toIndex: number) {
    const currentIdx = this.currentSongIndex()
    const item = this.queue[fromIndex]
    const next = [...this.queue]
    next.splice(fromIndex, 1)
    next.splice(toIndex, 0, item)
    this.queue = next

    let newCurrent = currentIdx
    if (currentIdx === fromIndex) newCurrent = toIndex
    else if (fromIndex < currentIdx && toIndex >= currentIdx) newCurrent = currentIdx - 1
    else if (fromIndex > currentIdx && toIndex <= currentIdx) newCurrent = currentIdx + 1

    this.rebuildOrder(Math.max(newCurrent, 0))
    this.emit()
  }

  private setupMediaSession() {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.setActionHandler('play', () => void this.play())
    navigator.mediaSession.setActionHandler('pause', () => this.pause())
    navigator.mediaSession.setActionHandler('previoustrack', () => void this.previous())
    navigator.mediaSession.setActionHandler('nexttrack', () => void this.next())
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) this.seek(details.seekTime)
    })
  }

  private updateMediaSessionMetadata(song: Song) {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: song.album,
      artwork: song.artworkUrl ? [{ src: song.artworkUrl }] : [],
    })
    navigator.mediaSession.playbackState = 'playing'
  }

  private updateMediaSessionPosition() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return
    if (!Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return
    try {
      navigator.mediaSession.setPositionState({
        duration: this.audio.duration,
        position: this.audio.currentTime,
        playbackRate: this.audio.playbackRate,
      })
    } catch {
      // Some browsers throw if duration/position are momentarily inconsistent; safe to ignore.
    }
  }
}
