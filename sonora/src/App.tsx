import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav, Sidebar } from './components/Nav'
import PlayerBar from './components/PlayerBar'
import MiniPlayer from './components/MiniPlayer'
import NowPlaying from './components/NowPlaying'
import { NewPlaylistDialog, Toast, TrackMenu } from './components/Dialogs'
import Home from './screens/Home'
import Search from './screens/Search'
import Library from './screens/Library'
import Collection from './screens/Collection'
import { engine } from './lib/engine'
import { next, player, prev, seek, togglePlay } from './lib/player'

function Shortcuts() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input[type=search], input[type=text], textarea') || el.tagName === 'BUTTON' && e.code === 'Space') return
      if (e.code === 'Space') { e.preventDefault(); togglePlay() }
      else if (e.code === 'ArrowRight') e.shiftKey ? next() : seek(engine.position() + 5)
      else if (e.code === 'ArrowLeft') e.shiftKey ? prev() : seek(Math.max(0, engine.position() - 5))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return null
}

export default function App() {
  const loc = useLocation()
  const hasTrack = player.use().queue.length > 0
  useEffect(() => { document.getElementById('main')?.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="flex h-full flex-col bg-black">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main id="main" className="scroll-y safe-t min-w-0 flex-1 bg-bg md:m-2 md:ml-0 md:rounded-xl">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/library" element={<Library />} />
            <Route path="/c/:kind/:id" element={<Collection />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
      </div>
      <div className="bg-bg md:hidden">{hasTrack && <div className="pt-1"><MiniPlayer /></div>}<BottomNav /></div>
      <PlayerBar />
      <NowPlaying />
      <TrackMenu />
      <NewPlaylistDialog />
      <Toast />
      <Shortcuts />
    </div>
  )
}
