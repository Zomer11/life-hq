import { xpProgress, STAT_LABELS } from '../../utils/rpg'

const STAT_COLORS = {
  wealth: '#7cbf8a',
  mind: '#a88bc4',
  body: '#8aaec4',
  discipline: '#d4b85a',
}

export default function CharacterCard({ profile, compact = false }) {
  const stats = ['wealth', 'mind', 'body', 'discipline']

  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/30 flex items-center justify-center">
          <span className="text-lg font-bold text-accent">{profile.overallLevel}</span>
        </div>
        <div>
          <h2 className="font-semibold text-text-primary">
            {profile.displayName || 'Adventurer'}
          </h2>
          <p className="text-xs text-text-muted">Overall Level {profile.overallLevel}</p>
        </div>
      </div>

      <div className={compact ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>
        {stats.map((stat) => {
          const xp = profile[`${stat}Xp`] || 0
          const { level, current, needed, pct } = xpProgress(xp)
          const color = STAT_COLORS[stat]
          return (
            <div key={stat}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-text-secondary">{STAT_LABELS[stat]}</span>
                <span className="text-text-muted">Lv {level}</span>
              </div>
              <div className="h-2 rounded-full bg-dark-surface overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
              {!compact && (
                <p className="text-[10px] text-text-muted mt-0.5">{current}/{needed} XP</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
