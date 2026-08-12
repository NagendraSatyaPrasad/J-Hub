import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSongs, usePlaylists } from '../../data/db/hooks'
import { usePlaybackEngine, usePlayback } from '../../playback/PlaybackContext'
import { SongRow } from '../components/SongRow'
import {
  deletePlaylist,
  removeSongFromPlaylist,
  renamePlaylist,
  reorderPlaylist,
} from '../../data/db/playlistsRepository'
import './PlaylistDetail.css'

function shuffleCopy<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function PlaylistDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const playlists = usePlaylists()
  const songs = useSongs()
  const engine = usePlaybackEngine()
  const { currentSong } = usePlayback()
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [name, setName] = useState('')

  const playlist = playlists.find((p) => p.id === id)
  const songsById = new Map(songs.map((s) => [s.id, s]))
  const playlistSongs = (playlist?.songIds ?? []).map((sid) => songsById.get(sid)).filter(Boolean) as typeof songs

  useEffect(() => {
    if (playlist) setName(playlist.name)
  }, [playlist])

  if (!playlist) {
    return (
      <div className="playlist-detail-empty">
        <p>Playlist not found.</p>
      </div>
    )
  }

  return (
    <div className="playlist-detail">
      <button type="button" className="playlist-detail-back" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <input
        className="playlist-detail-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name.trim() && renamePlaylist(playlist.id, name.trim())}
      />

      <div className="playlist-detail-actions">
        <button
          type="button"
          disabled={playlistSongs.length === 0}
          onClick={() => engine.setQueue(playlistSongs, 0)}
        >
          ► Play
        </button>
        <button
          type="button"
          disabled={playlistSongs.length === 0}
          onClick={() => engine.setQueue(shuffleCopy(playlistSongs), 0)}
        >
          ⤨ Shuffle
        </button>
        <button
          type="button"
          className="playlist-detail-delete"
          onClick={() => {
            deletePlaylist(playlist.id)
            navigate('/library')
          }}
        >
          Delete
        </button>
      </div>

      {playlistSongs.length === 0 ? (
        <p className="playlist-detail-muted">No songs yet. Add songs from the Library.</p>
      ) : (
        <div className="playlist-detail-list">
          {playlistSongs.map((song, i) => (
            <div
              key={`${song.id}-${i}`}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== i) {
                  const next = [...playlist.songIds]
                  const [moved] = next.splice(dragIndex, 1)
                  next.splice(i, 0, moved)
                  reorderPlaylist(playlist.id, next)
                }
                setDragIndex(null)
              }}
            >
              <SongRow
                song={song}
                isActive={currentSong?.id === song.id}
                onPlay={() => engine.setQueue(playlistSongs, i)}
                trailing={
                  <button
                    type="button"
                    className="playlist-detail-remove"
                    aria-label="Remove from playlist"
                    onClick={() => removeSongFromPlaylist(playlist.id, song.id)}
                  >
                    ✕
                  </button>
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
