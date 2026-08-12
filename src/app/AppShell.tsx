import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '../ui/components/BottomNav'
import { MiniPlayer } from '../ui/components/MiniPlayer'
import { AppHeader } from '../ui/components/AppHeader'
import './AppShell.css'

export function AppShell() {
  const location = useLocation()
  const isPlayerScreen = location.pathname === '/player'
  const hideMiniPlayer = isPlayerScreen

  return (
    <div className="app-shell">
      <main className={`app-content${hideMiniPlayer ? ' no-mini-player' : ''}`}>
        {!isPlayerScreen && <AppHeader />}
        <Outlet />
      </main>
      {!hideMiniPlayer && <MiniPlayer />}
      <BottomNav />
    </div>
  )
}
