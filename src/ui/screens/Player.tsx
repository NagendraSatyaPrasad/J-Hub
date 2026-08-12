import { useNavigate } from 'react-router-dom'
import { usePlayback, usePlaybackEngine } from '../../playback/PlaybackContext'
import type { RepeatMode } from '../../domain/models'
import './Player.css'

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' }
const REPEAT_ICON: Record<RepeatMode, string> = { off: '⟲', all: '⟲¹', one: '⟲' }

export function Player() {
  const snapshot = usePlayback()
  const engine = usePlaybackEngine()
  const navigate = useNavigate()

  if (!snapshot.currentSong) {
    return (
      <div className="player-empty">
        <p>Nothing is playing.</p>
        <button type="button" onClick={() => navigate('/library')}>
          Browse Library
        </button>
      </div>
    )
  }

  const { currentSong, isPlaying, positionSec, durationSec, shuffle, repeatMode, isLoading } = snapshot

  return (
    <div className="player">
      <div className="player-topbar">
        <button type="button" className="player-close" onClick={() => navigate(-1)}>
          ⌄
        </button>
        <button type="button" className="player-queue-btn" onClick={() => navigate('/queue')}>
          Queue
        </button>
      </div>

      <div className="player-art">
        {currentSong.artworkUrl ? <img src={currentSong.artworkUrl} alt="" /> : <span>♪</span>}
      </div>

      <div className="player-title">{currentSong.title}</div>
      <div className="player-artist">{currentSong.artist}</div>

      <div className="player-progress">
        <input
          type="range"
          min={0}
          max={durationSec || 0}
          value={Math.min(positionSec, durationSec || 0)}
          onChange={(e) => engine.seek(Number(e.target.value))}
        />
        <div className="player-times">
          <span>{formatTime(positionSec)}</span>
          <span>{formatTime(durationSec)}</span>
        </div>
      </div>

      <div className="player-controls">
        <button
          type="button"
          className={`player-toggle-btn${shuffle ? ' active' : ''}`}
          aria-label="Shuffle"
          onClick={() => engine.toggleShuffle()}
        >
          ⤨
        </button>
        <button type="button" className="player-nav-btn" aria-label="Previous" onClick={() => engine.previous()}>
          ⏮
        </button>
        <button type="button" className="player-play-btn" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={() => engine.togglePlayPause()}>
          {isLoading ? '…' : isPlaying ? '❚❚' : '►'}
        </button>
        <button type="button" className="player-nav-btn" aria-label="Next" onClick={() => engine.next()}>
          ⏭
        </button>
        <button
          type="button"
          className={`player-toggle-btn${repeatMode !== 'off' ? ' active' : ''}`}
          aria-label="Repeat"
          onClick={() => engine.setRepeatMode(NEXT_REPEAT[repeatMode])}
        >
          {REPEAT_ICON[repeatMode]}
        </button>
      </div>

      {snapshot.error && <p className="player-error">{snapshot.error}</p>}
    </div>
  )
}
