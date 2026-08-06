import { useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { levelFromXp } from '../../utils/rpg'

const ACHIEVEMENTS = [
  { key: 'sleep_streak_7', title: '7-Day Sleep Streak', check: (s) => s.sleepSessions.filter((x) => x.durationHours).length >= 7 },
  { key: 'mind_level_5', title: 'Level 5 Mind', check: (s) => levelFromXp(s.profile.mindXp) >= 5 },
  { key: 'wealth_level_5', title: 'Level 5 Wealth', check: (s) => levelFromXp(s.profile.wealthXp) >= 5 },
  { key: 'body_level_5', title: 'Level 5 Body', check: (s) => levelFromXp(s.profile.bodyXp) >= 5 },
  { key: 'discipline_level_5', title: 'Level 5 Discipline', check: (s) => levelFromXp(s.profile.disciplineXp) >= 5 },
  { key: 'first_study', title: 'First Study Session', check: (s) => s.studySessions.some((x) => x.durationMin > 0) },
  { key: 'first_shift', title: 'First Work Shift', check: (s) => s.workShifts.some((x) => (x.status || 'done') === 'done') },
]

export function useAchievements() {
  const { state, dispatch } = useApp()

  useEffect(() => {
    for (const ach of ACHIEVEMENTS) {
      if (!state.achievements.some((a) => a.key === ach.key) && ach.check(state)) {
        dispatch({ type: 'UNLOCK_ACHIEVEMENT', payload: ach.key })
      }
    }
  }, [state, dispatch])
}

export function AchievementsList() {
  const { state } = useApp()

  return (
    <div className="card">
      <h2 className="font-semibold text-text-primary mb-3">Achievements</h2>
      <div className="grid grid-cols-2 gap-2">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = state.achievements.some((a) => a.key === ach.key)
          return (
            <div
              key={ach.key}
              className={`p-3 rounded-lg border text-sm ${
                unlocked ? 'border-accent/30 bg-accent/5 text-text-primary' : 'border-dark-border text-text-muted opacity-50'
              }`}
            >
              {unlocked ? '🏆' : '🔒'} {ach.title}
            </div>
          )
        })}
      </div>
    </div>
  )
}
