import { useState } from 'react'
import { usePlaylists } from '../../data/db/hooks'
import { addSongToPlaylist, createPlaylist } from '../../data/db/playlistsRepository'
import './AddToPlaylistModal.css'

export function AddToPlaylistModal({ songId, onClose }: { songId: string; onClose: () => void }) {
  const playlists = usePlaylists()
  const [newName, setNewName] = useState('')

  return (
    <div className="add-to-playlist-overlay" onClick={onClose}>
      <div className="add-to-playlist-sheet" onClick={(e) => e.stopPropagation()}>
        <h2>Add to playlist</h2>
        <div className="add-to-playlist-list">
          {playlists.map((p) => (
            <button
              key={p.id}
              type="button"
              className="add-to-playlist-item"
              onClick={() => {
                addSongToPlaylist(p.id, songId)
                onClose()
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <form
          className="add-to-playlist-new"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!newName.trim()) return
            const playlist = await createPlaylist(newName.trim())
            await addSongToPlaylist(playlist.id, songId)
            onClose()
          }}
        >
          <input
            placeholder="New playlist name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit">Create</button>
        </form>
        <button type="button" className="add-to-playlist-cancel" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}
