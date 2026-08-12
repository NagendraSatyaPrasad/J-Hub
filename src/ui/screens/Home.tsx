import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSongs, usePlaylists, useHistory } from '../../data/db/hooks'
import { usePlaybackEngine, usePlayback } from '../../playback/PlaybackContext'
import { SongRow } from '../components/SongRow'
import type { Song } from '../../domain/models'
import './Home.css'

function useRecentlyPlayed(songs: Song[]): Song[] {
  const history = useHistory(20)
  return useMemo(() => {
    const byId = new Map(songs.map((s) => [s.id, s]))
    const seen = new Set<string>()
    const result: Song[] = []
    for (const entry of history) {
      if (seen.has(entry.songId)) continue
      const song = byId.get(entry.songId)
      if (song) {
        seen.add(entry.songId)
        result.push(song)
      }
      if (result.length >= 8) break
    }
    return result
  }, [songs, history])
}

export function Home() {
  const songs = useSongs()
  const playlists = usePlaylists()
  const engine = usePlaybackEngine()
  const { currentSong } = usePlayback()
  const recentlyPlayed = useRecentlyPlayed(songs)

  const recentlyAdded = useMemo(
    () => [...songs].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 8),
    [songs],
  )
  const favorites = useMemo(() => songs.filter((s) => s.favorite).slice(0, 8), [songs])

  if (songs.length === 0) {
    return (
      <div className="home-empty">
        <p>Your library is empty. Connect a Drive folder or wait for the first sync to finish.</p>
      </div>
    )
  }

  return (
    <div className="home">
      {recentlyPlayed.length > 0 && (
        <section>
          <h2>Recently Played</h2>
          {recentlyPlayed.map((song, i) => (
            <SongRow
              key={song.id}
              song={song}
              isActive={currentSong?.id === song.id}
              onPlay={() => engine.setQueue(recentlyPlayed, i)}
            />
          ))}
        </section>
      )}

      <section>
        <h2>Recently Added</h2>
        {recentlyAdded.map((song, i) => (
          <SongRow
            key={song.id}
            song={song}
            isActive={currentSong?.id === song.id}
            onPlay={() => engine.setQueue(recentlyAdded, i)}
          />
        ))}
      </section>

      {favorites.length > 0 && (
        <section>
          <h2>Favorites</h2>
          {favorites.map((song, i) => (
            <SongRow
              key={song.id}
              song={song}
              isActive={currentSong?.id === song.id}
              onPlay={() => engine.setQueue(favorites, i)}
            />
          ))}
        </section>
      )}

      <section>
        <h2>Playlists</h2>
        {playlists.length === 0 ? (
          <p className="home-muted">No playlists yet.</p>
        ) : (
          <div className="home-playlist-grid">
            {playlists.map((p) => (
              <Link key={p.id} to={`/playlists/${p.id}`} className="home-playlist-card">
                <div className="home-playlist-art">♫</div>
                <div className="home-playlist-name">{p.name}</div>
                <div className="home-playlist-count">{p.songIds.length} songs</div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
