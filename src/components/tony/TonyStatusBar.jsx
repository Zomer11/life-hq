function Dot({ ok, warn }) {
  const color = ok ? 'bg-income' : warn ? 'bg-warning' : 'bg-expense'
  return <span className={`inline-block w-2 h-2 rounded-full ${color}`} />
}

export default function TonyStatusBar({ health, online }) {
  const systems = health?.systems || {}
  const items = [
    { key: 'aiCore', label: 'AI Core', s: systems.aiCore },
    { key: 'memory', label: 'Memory', s: systems.memory },
    { key: 'newsFeed', label: 'News Feed', s: systems.newsFeed },
    { key: 'calendar', label: 'Calendar', s: systems.calendar },
    { key: 'server', label: 'Server', s: systems.server || { ok: online } },
  ]

  return (
    <div className="card py-3 px-4 flex flex-wrap items-center gap-4 justify-between border-accent/20 bg-accent/5">
      <div className="flex items-center gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-accent-muted">Operator</p>
          <p className="text-lg font-semibold text-text-primary font-mono">
            TONY {online ? <span className="text-income">ONLINE</span> : <span className="text-expense">OFFLINE</span>}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-text-secondary">
        {items.map(({ key, label, s }) => (
          <span key={key} className="flex items-center gap-1.5">
            <Dot ok={Boolean(s?.ok)} warn={s && !s.ok && s.configured} />
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
