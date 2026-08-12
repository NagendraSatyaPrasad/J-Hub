import { useMemo, useState } from 'react'
import { useSongs } from '../../data/db/hooks'
import { usePlaybackEngine, usePlayback } from '../../playback/PlaybackContext'
import { SongRow } from '../components/SongRow'
import { AddToPlaylistModal } from '../components/AddToPlaylistModal'
import { useLibrarySync } from '../../data/drive/useLibrarySync'
import type { Song } from '../../domain/models'
import './Library.css'

const DRIVE_API_KEY = import.meta.env.VITE_DRIVE_API_KEY as string

type Tab = 'songs' | 'albums' | 'artists'

function groupBy(songs: Song[], key: 'album' | 'artist'): [string, Song[]][] {
  const map = new Map<string, Song[]>()
  for (const song of songs) {
    const groupKey = song[key] || 'Unknown'
    if (!map.has(groupKey)) map.set(groupKey, [])
    map.get(groupKey)!.push(song)
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
}

export function Library() {
  const songs = useSongs()
  const [tab, setTab] = useState<Tab>('songs')
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null)
  const [addToPlaylistSongId, setAddToPlaylistSongId] = useState<string | null>(null)
  const engine = usePlaybackEngine()
  const { currentSong } = usePlayback()
  const { status, sync } = useLibrarySync(DRIVE_API_KEY, false)

  const sortedSongs = useMemo(() => [...songs].sort((a, b) => a.title.localeCompare(b.title)), [songs])
  const albums = useMemo(() => groupBy(songs, 'album'), [songs])
  const artists = useMemo(() => groupBy(songs, 'artist'), [songs])

  const groups = tab === 'albums' ? albums : tab === 'artists' ? artists : null

  return (
    <div className="library">
      <div className="library-header">
        <div className="library-tabs">
          {(['songs', 'albums', 'artists'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`library-tab${tab === t ? ' active' : ''}`}
              onClick={() => {
                setTab(t)
                setExpandedGroup(null)
              }}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <button type="button" className="library-sync" onClick={sync} disabled={status === 'syncing'}>
          {status === 'syncing' ? 'Syncing…' : 'Refresh'}
        </button>
      </div>

      {tab === 'songs' && (
        <div className="library-list">
          {sortedSongs.map((song, i) => (
            <SongRow
              key={song.id}
              song={song}
              isActive={currentSong?.id === song.id}
              onPlay={() => engine.setQueue(sortedSongs, i)}
              onAddToPlaylist={() => setAddToPlaylistSongId(song.id)}
            />
          ))}
        </div>
      )}

      {addToPlaylistSongId && (
        <AddToPlaylistModal songId={addToPlaylistSongId} onClose={() => setAddToPlaylistSongId(null)} />
      )}

      {groups && !expandedGroup && (
        <div className="library-groups">
          {groups.map(([name, groupSongs]) => (
            <button key={name} type="button" className="library-group-card" onClick={() => setExpandedGroup(name)}>
              <div className="library-group-art">{tab === 'albums' ? '💿' : '🎤'}</div>
              <div className="library-group-name">{name}</div>
              <div className="library-group-count">{groupSongs.length} songs</div>
            </button>
          ))}
        </div>
      )}

      {groups && expandedGroup && (
        <div className="library-list">
          <button type="button" className="library-back" onClick={() => setExpandedGroup(null)}>
            ← Back
          </button>
          {(() => {
            const groupSongs = groups.find(([name]) => name === expandedGroup)?.[1] ?? []
            return groupSongs.map((song, i) => (
              <SongRow
                key={song.id}
                song={song}
                isActive={currentSong?.id === song.id}
                onPlay={() => engine.setQueue(groupSongs, i)}
              />
            ))
          })()}
        </div>
      )}
    </div>
  )
}
