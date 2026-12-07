import { NavLink } from 'react-router-dom'
import { CalendarDays, BarChart3, Sun, User } from 'lucide-react'

const items = [
  { to: '/', label: 'Hoy', icon: Sun },
  { to: '/plan', label: 'Plan', icon: CalendarDays },
  { to: '/progreso', label: 'Progreso', icon: BarChart3 },
  { to: '/perfil', label: 'Perfil', icon: User },
]
export function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-line backdrop-blur-xl" style={{ background: 'rgb(var(--bg) / .82)' }}>
      <div className="flex max-w-md mx-auto pb-safe pt-2">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `flex-1 flex flex-col items-center gap-1 py-1.5 text-[11px] font-medium transition ${isActive ? 'text-tx' : 'text-mut'}`}>
            {({ isActive }) => (<>
              <Icon size={23} strokeWidth={isActive ? 1.9 : 1.5} className={isActive ? 'text-skyt' : ''} />
              <span>{label}</span>
            </>)}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
