import { useEffect, useState } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import { getSettings } from './data/db/settingsRepository'
import { PlaybackProvider } from './playback/PlaybackContext'
import { AppShell } from './app/AppShell'
import { Onboarding } from './ui/screens/Onboarding'
import { Home } from './ui/screens/Home'
import { Library } from './ui/screens/Library'
import { Search } from './ui/screens/Search'
import { Player } from './ui/screens/Player'
import { Queue } from './ui/screens/Queue'
import { PlaylistDetail } from './ui/screens/PlaylistDetail'
import { Settings } from './ui/screens/Settings'

const DRIVE_API_KEY = (import.meta.env.VITE_DRIVE_API_KEY as string | undefined) ?? ''

function App() {
  const [connected, setConnected] = useState<boolean | null>(null)

  useEffect(() => {
    getSettings().then((s) => setConnected(Boolean(s.driveFolderId)))
  }, [])

  if (connected === null) {
    return null
  }

  if (!connected) {
    return <Onboarding onConnected={() => setConnected(true)} />
  }

  return (
    <PlaybackProvider apiKey={DRIVE_API_KEY}>
      <HashRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Home />} />
            <Route path="/library" element={<Library />} />
            <Route path="/search" element={<Search />} />
            <Route path="/player" element={<Player />} />
            <Route path="/queue" element={<Queue />} />
            <Route path="/playlists/:id" element={<PlaylistDetail />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </HashRouter>
    </PlaybackProvider>
  )
}

export default App
