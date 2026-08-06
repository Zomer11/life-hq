import { Moon, Sun } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { generateId } from '../utils/helpers'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function Body() {
  const { state, dispatch } = useApp()

  const activeSession = state.sleepSessions.find((s) => s.bedAt && !s.wakeAt)

  function goToBed() {
    if (activeSession) return
    dispatch({
      type: 'START_SLEEP',
      payload: { id: generateId(), bedAt: new Date().toISOString() },
    })
  }

  function wakeUp() {
    if (!activeSession) return
    const wakeAt = new Date().toISOString()
    const hours = (new Date(wakeAt) - new Date(activeSession.bedAt)) / 3600000
    dispatch({
      type: 'END_SLEEP',
      payload: { id: activeSession.id, wakeAt, durationHours: Math.round(hours * 10) / 10 },
    })
  }

  const completed = state.sleepSessions
    .filter((s) => s.durationHours)
    .slice(0, 7)
    .reverse()

  const chartData = completed.map((s) => ({
    date: new Date(s.wakeAt).toLocaleDateString('en-AU', { weekday: 'short' }),
    hours: s.durationHours,
  }))

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Body</h1>
        <p className="text-sm text-text-muted mt-0.5">Sleep tracking</p>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={goToBed}
            disabled={!!activeSession}
            className="neon-btn neon-btn-primary flex-1 justify-center py-4 disabled:opacity-40"
          >
            <Moon size={20} /> Going to bed
          </button>
          <button
            onClick={wakeUp}
            disabled={!activeSession}
            className="neon-btn neon-btn-ghost flex-1 justify-center py-4 disabled:opacity-40"
          >
            <Sun size={20} /> I'm up
          </button>
        </div>
        {activeSession && (
          <p className="text-sm text-text-muted mt-3 text-center">
            In bed since {new Date(activeSession.bedAt).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true })}
          </p>
        )}
        <p className="text-xs text-text-muted mt-2 text-center">
          Target bedtime: {state.profile.bedtimeTarget}
        </p>
      </div>

      {chartData.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-4">7-day sleep</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData}>
              <XAxis dataKey="date" tick={{ fill: '#9aa3b0', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9aa3b0', fontSize: 11 }} domain={[0, 12]} />
              <Tooltip
                contentStyle={{ background: '#171a1f', border: '1px solid #2a3038', borderRadius: 8 }}
              />
              <Bar dataKey="hours" fill="#8aaec4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-3">History</h2>
        {state.sleepSessions.filter((s) => s.wakeAt).length === 0 ? (
          <p className="text-sm text-text-muted">No sleep sessions yet.</p>
        ) : (
          <ul className="space-y-2">
            {state.sleepSessions.filter((s) => s.wakeAt).map((s) => (
              <li key={s.id} className="flex justify-between text-sm py-2 border-b border-dark-border last:border-0">
                <span className="text-text-secondary">
                  {new Date(s.bedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}
                </span>
                <span className="text-text-primary font-medium">{s.durationHours}h</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
