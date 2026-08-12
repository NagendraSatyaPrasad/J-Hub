import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PlaybackEngine, type PlaybackSnapshot } from './PlaybackEngine'

const PlaybackEngineContext = createContext<PlaybackEngine | null>(null)

export function PlaybackProvider({ apiKey, children }: { apiKey: string; children: ReactNode }) {
  const engine = useMemo(() => new PlaybackEngine(apiKey), [apiKey])
  return <PlaybackEngineContext.Provider value={engine}>{children}</PlaybackEngineContext.Provider>
}

export function usePlaybackEngine(): PlaybackEngine {
  const engine = useContext(PlaybackEngineContext)
  if (!engine) throw new Error('usePlaybackEngine must be used within PlaybackProvider')
  return engine
}

export function usePlayback(): PlaybackSnapshot {
  const engine = usePlaybackEngine()
  const [snapshot, setSnapshot] = useState(() => engine.getSnapshot())

  useEffect(() => {
    return engine.subscribe(() => setSnapshot(engine.getSnapshot()))
  }, [engine])

  return snapshot
}
