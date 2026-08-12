import { useCallback, useEffect, useState } from 'react'
import { getSettings } from '../db/settingsRepository'
import { syncLibraryFromDrive, type SyncResult } from './librarySync'
import { DriveApiError } from './driveApi'

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'done'

export function useLibrarySync(apiKey: string, autoSyncOnMount = true) {
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<SyncResult | null>(null)

  const sync = useCallback(async () => {
    setStatus('syncing')
    setError(null)
    try {
      const settings = await getSettings()
      if (!settings.driveFolderId) {
        setStatus('idle')
        return
      }
      const result = await syncLibraryFromDrive(settings.driveFolderId, apiKey)
      setLastResult(result)
      setStatus('done')
    } catch (err) {
      setError(err instanceof DriveApiError ? err.message : 'Failed to sync library from Drive.')
      setStatus('error')
    }
  }, [apiKey])

  useEffect(() => {
    if (autoSyncOnMount) void sync()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { status, error, lastResult, sync }
}
