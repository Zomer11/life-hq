function Bar({ label, value }) {
  return (
    <div className="mb-1.5">
      <div className="flex justify-between text-[10px] text-text-muted mb-0.5">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-1.5 bg-dark-border rounded overflow-hidden">
        <div className="h-full bg-accent" style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export default function NewsFeed({ news, loading, error, onRefresh }) {
  const articles = news?.articles || []
  const countries = news?.countries || []

  return (
    <div className="card h-full space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-text-primary tracking-wide">WORLD NEWS</h2>
        <button type="button" onClick={onRefresh} className="text-xs text-accent hover:underline">
          Refresh
        </button>
      </div>

      {countries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {countries.slice(0, 6).map((c) => (
            <span
              key={c.country}
              className="text-[10px] px-2 py-1 rounded border border-dark-border text-text-secondary font-mono"
            >
              {c.country} · {c.count}
            </span>
          ))}
        </div>
      )}

      {loading && <p className="text-sm text-text-muted">Pulling Webz feed…</p>}
      {error && <p className="text-sm text-expense">{error}</p>}

      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {articles.map((a) => (
          <article key={a.id} className="p-3 rounded-lg bg-dark-surface border border-dark-border">
            <p className="text-[10px] text-text-muted font-mono mb-1">
              {(a.site || 'source').replace(/^www\./, '')}
              {a.country ? ` · ${a.country}` : ''}
              {a.impact?.label ? ` · ${a.impact.label}` : ''}
            </p>
            <h3 className="text-sm font-medium text-text-primary leading-snug">
              {a.url ? (
                <a href={a.url} target="_blank" rel="noreferrer" className="hover:text-accent">
                  {a.title}
                </a>
              ) : (
                a.title
              )}
            </h3>
            {a.impact && (
              <div className="mt-2">
                <Bar label="Economy impact" value={a.impact.economy} />
                <Bar label="Markets impact" value={a.impact.markets} />
              </div>
            )}
            {a.whyItMatters && (
              <p className="text-xs text-text-secondary mt-2 leading-relaxed">{a.whyItMatters}</p>
            )}
          </article>
        ))}
        {!loading && !error && articles.length === 0 && (
          <p className="text-sm text-text-muted">
            No articles yet. Start TONY (`npm run tony`) with WEBZ_API_TOKEN set.
          </p>
        )}
      </div>
    </div>
  )
}
