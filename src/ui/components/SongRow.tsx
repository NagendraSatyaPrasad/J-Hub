import type { Song } from '../../domain/models'
import { setFavorite } from '../../data/db/songsRepository'
import './SongRow.css'

function formatDuration(sec: number | null): string {
  if (!sec || !Number.isFinite(sec)) return '--:--'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function SongRow({
  song,
  isActive,
  onPlay,
  onAddToPlaylist,
  trailing,
}: {
  song: Song
  isActive?: boolean
  onPlay: () => void
  onAddToPlaylist?: () => void
  trailing?: React.ReactNode
}) {
  return (
    <div className={`song-row${isActive ? ' active' : ''}${!song.available ? ' unavailable' : ''}`}>
      <button
        type="button"
        className="song-row-main"
        onClick={onPlay}
        disabled={!song.available}
        title={!song.available ? 'File no longer available in Drive folder' : undefined}
      >
        <div className="song-row-art">{song.artworkUrl ? <img src={song.artworkUrl} alt="" /> : <span>♪</span>}</div>
        <div className="song-row-info">
          <div className="song-row-title">{song.title}</div>
          <div className="song-row-artist">
            {song.artist}
            {!song.available && ' · unavailable'}
          </div>
        </div>
        <div className="song-row-duration">{formatDuration(song.durationSec)}</div>
      </button>
      <button
        type="button"
        className={`song-row-fav${song.favorite ? ' active' : ''}`}
        aria-label={song.favorite ? 'Unfavorite' : 'Favorite'}
        onClick={() => setFavorite(song.id, !song.favorite)}
      >
        {song.favorite ? '♥' : '♡'}
      </button>
      {onAddToPlaylist && (
        <button type="button" className="song-row-add" aria-label="Add to playlist" onClick={onAddToPlaylist}>
          +
        </button>
      )}
      {trailing}
    </div>
  )
}
