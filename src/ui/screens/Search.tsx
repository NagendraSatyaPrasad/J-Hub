import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSongs, usePlaylists } from '../../data/db/hooks'
import { usePlaybackEngine, usePlayback } from '../../playback/PlaybackContext'
import { SongRow } from '../components/SongRow'
import './Search.css'

export function Search() {
  const [query, setQuery] = useState('')
  const songs = useSongs()
  const playlists = usePlaylists()
  const engine = usePlaybackEngine()
  const { currentSong } = usePlayback()

  const normalizedQuery = query.trim().toLowerCase()

  const matchedSongs = useMemo(() => {
    if (!normalizedQuery) return []
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.artist.toLowerCase().includes(normalizedQuery) ||
        s.album.toLowerCase().includes(normalizedQuery),
    )
  }, [songs, normalizedQuery])

  const matchedPlaylists = useMemo(() => {
    if (!normalizedQuery) return []
    return playlists.filter((p) => p.name.toLowerCase().includes(normalizedQuery))
  }, [playlists, normalizedQuery])

  return (
    <div className="search">
      <input
        className="search-input"
        type="text"
        placeholder="Search songs, artists, albums, playlists"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />

      {normalizedQuery && matchedSongs.length === 0 && matchedPlaylists.length === 0 && (
        <p className="search-empty">No results for "{query}".</p>
      )}

      {matchedPlaylists.length > 0 && (
        <section>
          <h2>Playlists</h2>
          {matchedPlaylists.map((p) => (
            <Link key={p.id} to={`/playlists/${p.id}`} className="search-playlist-row">
              {p.name} · {p.songIds.length} songs
            </Link>
          ))}
        </section>
      )}

      {matchedSongs.length > 0 && (
        <section>
          <h2>Songs</h2>
          {matchedSongs.map((song, i) => (
            <SongRow
              key={song.id}
              song={song}
              isActive={currentSong?.id === song.id}
              onPlay={() => engine.setQueue(matchedSongs, i)}
            />
          ))}
        </section>
      )}
    </div>
  )
}
