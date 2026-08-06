import { NavLink } from 'react-router-dom'
import {
  Home,
  CalendarDays,
  ListTodo,
  Briefcase,
  Wallet,
  GraduationCap,
  Moon,
  ClipboardList,
  BarChart3,
  Settings,
  Menu,
  X,
  LogOut,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { isSupabaseConfigured } from '../../lib/supabase'

const links = [
  { to: '/', label: 'TONY', icon: Home },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/today', label: 'Today', icon: ListTodo },
  { to: '/work', label: 'Work', icon: Briefcase },
  { to: '/wealth', label: 'Wealth', icon: Wallet },
  { to: '/school', label: 'School', icon: GraduationCap },
  { to: '/body', label: 'Body', icon: Moon },
  { to: '/log', label: 'Log', icon: ClipboardList },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { signOut, user } = useAuth()

  return (
    <>
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-dark-card border border-dark-border text-text-secondary hover:text-accent transition-colors"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-60 bg-dark-card border-r border-dark-border z-40 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="p-5 border-b border-dark-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center">
              <Home size={20} className="text-accent" />
            </div>
            <div>
              <h1 className="font-semibold text-sm text-text-primary tracking-tight">Life HQ</h1>
              <p className="text-[11px] text-text-muted">Daily Life Dashboard</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/' || to === '/wealth'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-accent/10 text-accent border border-accent/25'
                    : 'text-text-secondary hover:text-text-primary hover:bg-dark-card-hover border border-transparent'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-dark-border space-y-2">
          {isSupabaseConfigured && user && (
            <p className="text-[10px] text-text-muted truncate">{user.email}</p>
          )}
          {isSupabaseConfigured && (
            <button
              onClick={() => signOut()}
              className="neon-btn neon-btn-ghost w-full justify-center text-xs py-2"
            >
              <LogOut size={14} /> Sign out
            </button>
          )}
        </div>
      </aside>
    </>
  )
}
