export default function BrainPanel({ board }) {
  const insights = board?.insights || []
  const top = insights[0]

  return (
    <div className="card h-full space-y-3">
      <h2 className="font-semibold text-text-primary tracking-wide">AI INSIGHTS</h2>
      <p className="text-xs text-text-muted">I noticed:</p>
      {insights.length === 0 ? (
        <p className="text-sm text-text-muted">
          Not enough pattern signal yet. Keep logging sleep, tasks, study, and money — TONY gets sharper with data.
        </p>
      ) : (
        <ul className="space-y-2 text-sm text-text-secondary">
          {insights.slice(0, 5).map((i) => (
            <li key={i.id}>
              <span className="text-text-primary">• {i.title}</span>
              <span className="text-text-muted"> · {i.importanceScore}/10</span>
            </li>
          ))}
        </ul>
      )}
      {top?.recommendation && (
        <div className="mt-3 p-3 rounded-lg bg-dark-surface border border-dark-border">
          <p className="text-[10px] uppercase tracking-wider text-accent-muted mb-1">Recommendation</p>
          <p className="text-sm text-text-primary">{top.recommendation}</p>
        </div>
      )}
    </div>
  )
}
