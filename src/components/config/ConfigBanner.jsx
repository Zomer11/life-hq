import { env } from '../../lib/env'
import { isSupabaseConfigured } from '../../lib/supabase'

export default function ConfigBanner() {
  if (!import.meta.env.DEV || isSupabaseConfigured) return null

  const hasPartial = env.supabaseUrl || env.supabaseAnonKey
  const isEmpty = !env.supabaseUrl && !env.supabaseAnonKey

  return (
    <div className={`mb-4 px-4 py-3 rounded-lg border text-sm ${
      hasPartial && !isEmpty
        ? 'bg-warning/10 border-warning/30 text-warning'
        : 'bg-dark-surface border-dark-border text-text-muted'
    }`}>
      {isEmpty ? (
        <p>
          <span className="font-medium text-text-secondary">Offline mode</span>
          {' — '}Fill in <code className="text-accent">.env.local</code> (copy from{' '}
          <code className="text-accent">env.template</code>) to enable login & sync.
        </p>
      ) : (
        <div>
          <p className="font-medium text-warning mb-1">Config incomplete — check .env.local</p>
          <ul className="text-xs space-y-0.5 list-disc list-inside">
            {env.validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
