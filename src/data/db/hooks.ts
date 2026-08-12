import { useEffect, useState } from 'react'
import type { HistoryEntry, Playlist, Song } from '../../domain/models'
import { getAllSongs } from './songsRepository'
import { getAllPlaylists } from './playlistsRepository'
import { getRecentHistory } from './historyRepository'
import { subscribeChanged } from './dataEvents'

export function useSongs(): Song[] {
  const [songs, setSongs] = useState<Song[]>([])

  useEffect(() => {
    let cancelled = false
    const load = () => {
      getAllSongs().then((s) => {
        if (!cancelled) setSongs(s)
      })
    }
    load()
    const unsubscribe = subscribeChanged('songs', load)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  return songs
}

export function usePlaylists(): Playlist[] {
  const [playlists, setPlaylists] = useState<Playlist[]>([])

  useEffect(() => {
    let cancelled = false
    const load = () => {
      getAllPlaylists().then((p) => {
        if (!cancelled) setPlaylists(p)
      })
    }
    load()
    const unsubscribe = subscribeChanged('playlists', load)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  return playlists
}

export function useHistory(limit = 50): HistoryEntry[] {
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    let cancelled = false
    const load = () => {
      getRecentHistory(limit).then((h) => {
        if (!cancelled) setHistory(h)
      })
    }
    load()
    const unsubscribe = subscribeChanged('history', load)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [limit])

  return history
}
