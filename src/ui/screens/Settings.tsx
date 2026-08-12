import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../theme/useTheme'
import { useSongs } from '../../data/db/hooks'
import { usePlaybackEngine } from '../../playback/PlaybackContext'
import { useLibrarySync } from '../../data/drive/useLibrarySync'
import { getCacheSizeBytes, clearAllCachedAudio } from '../../data/db/audioCacheRepository'
import { getSettings, updateSettings } from '../../data/db/settingsRepository'
import { exportBackup, downloadBackup, importBackup, type BackupPayload } from '../../data/backup/backupService'
import './Settings.css'

const DRIVE_API_KEY = import.meta.env.VITE_DRIVE_API_KEY as string
const SLEEP_OPTIONS = [15, 30, 45, 60]

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function Settings() {
  const { theme, setTheme } = useTheme()
  const songs = useSongs()
  const engine = usePlaybackEngine()
  const { status, error, lastResult, sync } = useLibrarySync(DRIVE_API_KEY, false)
  const [cacheSize, setCacheSize] = useState(0)
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null)
  const [driveFolderLink, setDriveFolderLink] = useState('')
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const sleepTimeoutRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getCacheSizeBytes().then(setCacheSize)
    getSettings().then((s) => {
      setSleepMinutes(s.sleepTimerMinutes)
      setDriveFolderLink(s.driveFolderLink ?? '')
    })
  }, [])

  const librarySizeBytes = songs.reduce((sum, s) => sum + s.sizeBytes, 0)

  const setSleepTimer = async (minutes: number | null) => {
    if (sleepTimeoutRef.current) {
      window.clearTimeout(sleepTimeoutRef.current)
      sleepTimeoutRef.current = null
    }
    setSleepMinutes(minutes)
    await updateSettings({ sleepTimerMinutes: minutes })
    if (minutes !== null) {
      sleepTimeoutRef.current = window.setTimeout(() => {
        engine.pause()
        setSleepMinutes(null)
      }, minutes * 60 * 1000)
    }
  }

  const handleClearCache = async () => {
    await clearAllCachedAudio()
    setCacheSize(0)
  }

  const handleExport = async () => {
    const payload = await exportBackup()
    downloadBackup(payload)
  }

  const handleImportFile = async (file: File) => {
    setImportMessage(null)
    try {
      const text = await file.text()
      const payload = JSON.parse(text) as BackupPayload
      await importBackup(payload)
      setImportMessage('Backup imported successfully.')
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Import failed.')
    }
  }

  return (
    <div className="settings">
      <h1>Settings</h1>

      <section>
        <h2>Theme</h2>
        <div className="settings-choice-row">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`settings-choice${theme === t ? ' active' : ''}`}
              onClick={() => setTheme(t)}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Sleep Timer</h2>
        <div className="settings-choice-row">
          <button
            type="button"
            className={`settings-choice${sleepMinutes === null ? ' active' : ''}`}
            onClick={() => setSleepTimer(null)}
          >
            Off
          </button>
          {SLEEP_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              className={`settings-choice${sleepMinutes === m ? ' active' : ''}`}
              onClick={() => setSleepTimer(m)}
            >
              {m}m
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Drive Folder</h2>
        <p className="settings-muted">{driveFolderLink || 'No folder connected.'}</p>
        <button type="button" className="settings-action" onClick={sync} disabled={status === 'syncing'}>
          {status === 'syncing' ? 'Rescanning…' : 'Rescan Library'}
        </button>
        {lastResult && (
          <p className="settings-muted">
            {lastResult.added} added · {lastResult.updated} updated · {lastResult.missing} missing
          </p>
        )}
        {error && <p className="settings-error">{error}</p>}
      </section>

      <section>
        <h2>Storage</h2>
        <p className="settings-muted">{songs.length} songs · library size {formatBytes(librarySizeBytes)}</p>
        <p className="settings-muted">Cached for offline playback: {formatBytes(cacheSize)}</p>
        <button type="button" className="settings-action" onClick={handleClearCache}>
          Clear Offline Cache
        </button>
      </section>

      <section>
        <h2>Backup</h2>
        <button type="button" className="settings-action" onClick={handleExport}>
          Export Backup
        </button>
        <button type="button" className="settings-action" onClick={() => fileInputRef.current?.click()}>
          Import Backup
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleImportFile(file)
            e.target.value = ''
          }}
        />
        {importMessage && <p className="settings-muted">{importMessage}</p>}
      </section>

      <section>
        <h2>About</h2>
        <p className="settings-muted">
          J-Hub — a privacy-first personal music player that streams from your own Drive folder and
          caches songs locally for offline playback. No accounts, no analytics, no ads.
        </p>
      </section>
    </div>
  )
}
