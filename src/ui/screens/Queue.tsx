import { useState } from 'react'
import { usePlayback, usePlaybackEngine } from '../../playback/PlaybackContext'
import './Queue.css'

export function Queue() {
  const { queue, currentIndex } = usePlayback()
  const engine = usePlaybackEngine()
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  if (queue.length === 0) {
    return (
      <div className="queue-empty">
        <p>Queue is empty.</p>
      </div>
    )
  }

  return (
    <div className="queue">
      <h1>Queue</h1>
      <div className="queue-list">
        {queue.map((song, i) => (
          <div
            key={`${song.id}-${i}`}
            className={`queue-row${i === currentIndex ? ' active' : ''}${dragIndex === i ? ' dragging' : ''}`}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null && dragIndex !== i) {
                engine.reorderQueue(dragIndex, i)
              }
              setDragIndex(null)
            }}
            onDragEnd={() => setDragIndex(null)}
          >
            <span className="queue-handle" aria-hidden="true">
              ⠿
            </span>
            <button type="button" className="queue-row-main" onClick={() => engine.playIndexInQueue(i)}>
              <div className="queue-row-title">{song.title}</div>
              <div className="queue-row-artist">{song.artist}</div>
            </button>
            {i !== currentIndex && (
              <button
                type="button"
                className="queue-remove"
                aria-label="Remove from queue"
                onClick={() => engine.removeFromQueue(i)}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
