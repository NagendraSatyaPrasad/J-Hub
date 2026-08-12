import { useNavigate } from 'react-router-dom'
import { usePlayback, usePlaybackEngine } from '../../playback/PlaybackContext'
import './MiniPlayer.css'

export function MiniPlayer() {
  const snapshot = usePlayback()
  const engine = usePlaybackEngine()
  const navigate = useNavigate()

  if (!snapshot.currentSong) return null

  const progress = snapshot.durationSec > 0 ? (snapshot.positionSec / snapshot.durationSec) * 100 : 0

  return (
    <div className="mini-player" onClick={() => navigate('/player')}>
      <div className="mini-player-progress" style={{ width: `${progress}%` }} />
      <div className="mini-player-content">
        <div className="mini-player-art" aria-hidden="true">
          {snapshot.currentSong.artworkUrl ? (
            <img src={snapshot.currentSong.artworkUrl} alt="" />
          ) : (
            <span>♪</span>
          )}
        </div>
        <div className="mini-player-info">
          <div className="mini-player-title">{snapshot.currentSong.title}</div>
          <div className="mini-player-artist">{snapshot.currentSong.artist}</div>
        </div>
        <button
          type="button"
          className="mini-player-toggle"
          aria-label={snapshot.isPlaying ? 'Pause' : 'Play'}
          onClick={(e) => {
            e.stopPropagation()
            engine.togglePlayPause()
          }}
        >
          {snapshot.isLoading ? '…' : snapshot.isPlaying ? '❚❚' : '►'}
        </button>
      </div>
    </div>
  )
}
