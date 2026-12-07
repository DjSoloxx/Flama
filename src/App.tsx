import type React from 'react'
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useStore } from './lib/store'
import { bootstrap } from './lib/actions'
import { BottomNav } from './components/BottomNav'
import Onboarding from './screens/Onboarding'
import Today from './screens/Today'
import Plan from './screens/Plan'
import Progress from './screens/Progress'
import Profile from './screens/Profile'
import SessionScreen from './screens/Session'
import Summary from './screens/Summary'
import TestScreen from './screens/TestScreen'

const MAIN = ['/', '/plan', '/progreso', '/perfil']

export default function App() {
  const s = useStore()
  const loc = useLocation()

  useEffect(() => {
    bootstrap()
    const f = () => document.visibilityState === 'visible' && bootstrap()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])

  useEffect(() => {
    const light = s.settings.theme === 'light'
    document.documentElement.classList.toggle('light', light)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#F4F6FA' : '#05070D')
  }, [s.settings.theme])

  if (!s.profile && loc.pathname !== '/bienvenida') return <Navigate to="/bienvenida" replace />

  const page = (el: React.ReactElement) => (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="max-w-md mx-auto px-5 pb-32">{el}</motion.div>
  )
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={loc} key={loc.pathname}>
          <Route path="/" element={page(<Today />)} />
          <Route path="/plan" element={page(<Plan />)} />
          <Route path="/progreso" element={page(<Progress />)} />
          <Route path="/perfil" element={page(<Profile />)} />
          <Route path="/bienvenida" element={<Onboarding />} />
          <Route path="/sesion" element={<SessionScreen />} />
          <Route path="/resumen/:id" element={<Summary />} />
          <Route path="/test" element={<TestScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
      {s.profile && MAIN.includes(loc.pathname) && <BottomNav />}
    </>
  )
}
