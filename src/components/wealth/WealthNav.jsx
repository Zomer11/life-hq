import { NavLink } from 'react-router-dom'

const links = [
  { to: '/wealth', label: 'Dashboard', end: true },
  { to: '/wealth/transactions', label: 'Transactions' },
  { to: '/wealth/goals', label: 'Goals' },
  { to: '/wealth/budgets', label: 'Budgets' },
  { to: '/wealth/analytics', label: 'Analytics' },
]

export default function WealthNav() {
  return (
    <div className="flex flex-wrap gap-1 p-1 bg-dark-surface rounded-lg mb-4">
      {links.map(({ to, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `text-xs px-3 py-2 rounded-md transition-colors ${
              isActive ? 'bg-accent/10 text-accent' : 'text-text-muted hover:text-text-primary'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </div>
  )
}
