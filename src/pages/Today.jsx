import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useApp, todayStr } from '../context/AppContext'
import { generateId } from '../utils/helpers'

const PRESETS = ['Study', 'Work shift', 'Gym', 'Clean room', 'Gaming limit']

export default function Today() {
  const { state, dispatch } = useApp()
  const today = todayStr()
  const [title, setTitle] = useState('')

  const tasks = state.dailyTasks
    .filter((t) => t.date === today)
    .sort((a, b) => a.sortOrder - b.sortOrder)

  function addTask(taskTitle) {
    if (!taskTitle.trim()) return
    dispatch({
      type: 'ADD_TASK',
      payload: {
        id: generateId(),
        date: today,
        title: taskTitle.trim(),
        done: false,
        skipped: false,
        sortOrder: tasks.length,
      },
    })
    setTitle('')
  }

  function runEveningReview() {
    dispatch({ type: 'PENALIZE_UNDONE_TASKS', payload: today })
    dispatch({ type: 'CHECK_BUDGET_XP' })
    alert('Evening review complete. Undone tasks penalized.')
  }

  const mood = state.moodEntries.find((m) => m.date === today)
  const meals = state.meals.filter((m) => m.date === today)
  const studyMin = state.studySessions
    .filter((s) => s.startedAt?.startsWith(today) && s.durationMin)
    .reduce((s, x) => s + x.durationMin, 0)

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Today</h1>
        <p className="text-sm text-text-muted mt-0.5">Plan and track your day</p>
      </div>

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-3">Add task</h2>
        <form
          onSubmit={(e) => { e.preventDefault(); addTask(title) }}
          className="flex gap-2 mb-3"
        >
          <input
            className="neon-input flex-1"
            placeholder="What will you do today?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button type="submit" className="neon-btn neon-btn-primary">
            <Plus size={16} />
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => addTask(p)}
              className="text-xs px-2.5 py-1 rounded-lg bg-dark-surface text-text-secondary hover:text-accent border border-dark-border"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-3">Tasks</h2>
        {tasks.length === 0 ? (
          <p className="text-sm text-text-muted">No tasks for today.</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2 border-b border-dark-border last:border-0">
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_TASK', payload: t.id })}
                  className={`w-5 h-5 rounded border flex items-center justify-center text-xs ${
                    t.done ? 'bg-income/20 border-income text-income' : 'border-dark-border'
                  }`}
                >
                  {t.done ? '✓' : ''}
                </button>
                <span className={`flex-1 text-sm ${t.done ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                  {t.title}
                </span>
                {!t.done && (
                  <button
                    onClick={() => dispatch({ type: 'SKIP_TASK', payload: t.id })}
                    className="text-xs text-text-muted hover:text-warning"
                  >
                    Skip
                  </button>
                )}
                <button
                  onClick={() => dispatch({ type: 'DELETE_TASK', payload: t.id })}
                  className="text-xs text-text-muted hover:text-neon-red"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2 className="font-semibold text-text-primary mb-3">Evening Review</h2>
        <div className="text-sm text-text-secondary space-y-1 mb-4">
          <p>Mood: {mood ? `${mood.score}/5` : 'Not logged'}</p>
          <p>Meals: {meals.length}</p>
          <p>Study: {studyMin} min</p>
          <p>Tasks done: {tasks.filter((t) => t.done).length}/{tasks.length}</p>
        </div>
        <button onClick={runEveningReview} className="neon-btn neon-btn-ghost w-full justify-center">
          Run evening review
        </button>
      </div>
    </div>
  )
}
