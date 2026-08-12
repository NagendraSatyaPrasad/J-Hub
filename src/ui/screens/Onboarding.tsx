import { useState } from 'react'
import { parseDriveFolderId, DriveApiError, listAudioFilesInFolder } from '../../data/drive/driveApi'
import { updateSettings } from '../../data/db/settingsRepository'
import './Onboarding.css'

const DRIVE_API_KEY = import.meta.env.VITE_DRIVE_API_KEY as string | undefined

export function Onboarding({ onConnected }: { onConnected: () => void }) {
  const [link, setLink] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConnect = async () => {
    setError(null)
    if (!DRIVE_API_KEY) {
      setError('No Drive API key configured. Add VITE_DRIVE_API_KEY to .env.local and restart the dev server.')
      return
    }
    const folderId = parseDriveFolderId(link)
    if (!folderId) {
      setError('Could not recognize a Drive folder link. Paste the full "Share" link for the folder.')
      return
    }

    setIsChecking(true)
    try {
      await listAudioFilesInFolder(folderId, DRIVE_API_KEY)
      await updateSettings({ driveFolderLink: link.trim(), driveFolderId: folderId })
      onConnected()
    } catch (err) {
      setError(err instanceof DriveApiError ? err.message : 'Could not connect to that Drive folder.')
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="onboarding">
      <img src="/favicon.svg" alt="" className="onboarding-logo" />
      <h1 className="onboarding-brand">J-Hub</h1>
      <h2 className="onboarding-tagline">Connect your music</h2>
      <p className="onboarding-subtitle">
        Paste a Google Drive folder link containing your music. The folder must be shared as
        "Anyone with the link can view."
      </p>
      <input
        className="onboarding-input"
        type="text"
        placeholder="https://drive.google.com/drive/folders/..."
        value={link}
        onChange={(e) => setLink(e.target.value)}
      />
      {error && <p className="onboarding-error">{error}</p>}
      <button type="button" className="onboarding-connect" onClick={handleConnect} disabled={isChecking}>
        {isChecking ? 'Connecting…' : 'Connect'}
      </button>
    </div>
  )
}
