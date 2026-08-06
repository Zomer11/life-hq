import { Link } from 'react-router-dom'

export default function PersonalStatus({ board, goalsProgress, important }) {
  const b = board?.behavior || { energy: 50, focus: '—', state: '—', momentumScore: 0 }
  const avoiding = board?.avoiding || []

  return (
    <div className="card h-full space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-text-primary tracking-wide">PERSONAL STATUS</h2>
        <span className="text-[10px] uppercase text-text-muted font-mono">{b.state}</span>
      </div>

      <div>
        <p className="text-[11px] text-text-muted mb-1">TODAY</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-text-muted text-xs">Energy</p>
            <p className="font-mono text-text-primary text-lg">{b.energy ?? '—'}%</p>
            <div className="h-1.5 bg-dark-border rounded mt-1 overflow-hidden">
              <div className="h-full bg-accent-muted" style={{ width: `${b.energy || 0}%` }} />
            </div>
          </div>
          <div>
            <p className="text-text-muted text-xs">Focus</p>
            <p className="font-mono text-text-primary text-lg">{b.focus || '—'}</p>
            <p className="text-[10px] text-text-muted mt-1">momentum {b.momentumScore ?? 0}</p>
          </div>
        </div>
      </div>

      <div>
        <p className="text-text-muted text-xs mb-1">Goals</p>
        <div className="h-2 bg-dark-border rounded overflow-hidden">
          <div className="h-full bg-income" style={{ width: `${goalsProgress}%` }} />
        </div>
        <p className="text-xs text-text-secondary mt-1 font-mono">{goalsProgress}%</p>
      </div>

      <div>
        <p className="text-text-muted text-xs mb-2">Important</p>
        {important.length === 0 ? (
          <p className="text-sm text-text-muted">
            No open tasks — <Link to="/today" className="text-accent">plan today</Link>
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {important.map((t) => (
              <li key={t.id} className="text-text-primary">
                • {t.title}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel-divider">
        <p className="text-warning text-xs mb-2 font-medium">Avoiding</p>
        {avoiding.length === 0 ? (
          <p className="text-sm text-text-muted">Nothing chronically delayed.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {avoiding.slice(0, 4).map((a) => (
              <li key={a.title} className="text-warning/90">
                ⚠ {a.title} · ~{a.days}d
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
