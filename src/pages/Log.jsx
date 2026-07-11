import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useApp, todayStr } from '../context/AppContext'
import { generateId } from '../utils/helpers'

const TABS = ['Mood', 'Eating', 'Gaming', 'Screen']
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

export default function Log() {
  const { state, dispatch } = useApp()
  const [tab, setTab] = useState('Mood')
  const today = todayStr()

  const [moodScore, setMoodScore] = useState(3)
  const [moodNote, setMoodNote] = useState('')
  const [mealType, setMealType] = useState('Lunch')
  const [mealQuality, setMealQuality] = useState('decent')
  const [gameName, setGameName] = useState('')
  const [gameMinutes, setGameMinutes] = useState(60)
  const [screenMinutes, setScreenMinutes] = useState(0)

  const todayScreen = state.screenLogs.find((s) => s.date === today)

  function logMood() {
    dispatch({
      type: 'ADD_MOOD',
      payload: { id: generateId(), date: today, score: moodScore, note: moodNote },
    })
    setMoodNote('')
  }

  function logMeal() {
    dispatch({
      type: 'ADD_MEAL',
      payload: { id: generateId(), date: today, mealType, quality: mealQuality, note: '' },
    })
  }

  function logGame() {
    if (!gameName.trim()) return
    dispatch({
      type: 'ADD_GAME_SESSION',
      payload: {
        id: generateId(),
        gameName: gameName.trim(),
        startedAt: new Date().toISOString(),
        durationMin: Number(gameMinutes) || 0,
        note: '',
      },
    })
    setGameName('')
  }

  function logScreen() {
    dispatch({
      type: 'SET_SCREEN_LOG',
      payload: { id: todayScreen?.id || generateId(), date: today, minutes: Number(screenMinutes) || 0, note: '' },
    })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Log</h1>
        <p className="text-sm text-text-muted mt-0.5">Quick life logging</p>
      </div>

      <div className="flex gap-1 p-1 bg-dark-surface rounded-lg">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-xs py-2 rounded-md transition-colors ${
              tab === t ? 'bg-accent/10 text-accent' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Mood' && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-3">How are you?</h2>
          <input
            type="range"
            min={1}
            max={5}
            value={moodScore}
            onChange={(e) => setMoodScore(Number(e.target.value))}
            className="w-full mb-2"
          />
          <p className="text-center text-2xl mb-3">{moodScore}/5</p>
          <input
            className="neon-input w-full mb-3"
            placeholder="Optional note"
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
          />
          <button onClick={logMood} className="neon-btn neon-btn-primary w-full justify-center">
            Log mood
          </button>
          <ul className="mt-4 space-y-1">
            {state.moodEntries.slice(0, 7).map((m) => (
              <li key={m.id} className="text-sm flex justify-between py-1">
                <span className="text-text-muted">{m.date}</span>
                <span className="text-text-primary">{m.score}/5</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Eating' && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-3">Log meal</h2>
          <select className="neon-input w-full mb-2" value={mealType} onChange={(e) => setMealType(e.target.value)}>
            {MEAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="flex gap-2 mb-3">
            {['decent', 'junk', 'skipped'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setMealQuality(q)}
                className={`flex-1 text-xs py-2 rounded-lg border capitalize ${
                  mealQuality === q ? 'border-accent text-accent bg-accent/10' : 'border-dark-border text-text-muted'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
          <button onClick={logMeal} className="neon-btn neon-btn-primary w-full justify-center">
            <Plus size={16} /> Log meal
          </button>
          <ul className="mt-4 space-y-1">
            {state.meals.slice(0, 10).map((m) => (
              <li key={m.id} className="text-sm flex justify-between py-1 group">
                <span className="text-text-secondary">{m.mealType} · {m.quality}</span>
                <button onClick={() => dispatch({ type: 'DELETE_MEAL', payload: m.id })} className="opacity-0 group-hover:opacity-100 text-neon-red"><Trash2 size={12} /></button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Gaming' && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-3">Gaming session</h2>
          <input className="neon-input w-full mb-2" placeholder="Game name" value={gameName} onChange={(e) => setGameName(e.target.value)} />
          <input type="number" className="neon-input w-full mb-3" placeholder="Minutes" value={gameMinutes} onChange={(e) => setGameMinutes(e.target.value)} />
          <button onClick={logGame} className="neon-btn neon-btn-primary w-full justify-center">
            Log session
          </button>
          <ul className="mt-4 space-y-1">
            {state.gameSessions.slice(0, 10).map((g) => (
              <li key={g.id} className="text-sm flex justify-between py-1 group">
                <span className="text-text-secondary">{g.gameName}</span>
                <span className="flex items-center gap-2">
                  <span className="text-text-primary">{g.durationMin}m</span>
                  <button onClick={() => dispatch({ type: 'DELETE_GAME_SESSION', payload: g.id })} className="opacity-0 group-hover:opacity-100 text-neon-red"><Trash2 size={12} /></button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Screen' && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-1">Screen time today</h2>
          <p className="text-xs text-text-muted mb-3">Daily cap: {state.profile.screenCapMinutes} min</p>
          <input
            type="number"
            className="neon-input w-full mb-3"
            value={todayScreen?.minutes ?? screenMinutes}
            onChange={(e) => setScreenMinutes(e.target.value)}
          />
          <button onClick={logScreen} className="neon-btn neon-btn-primary w-full justify-center">
            Save screen time
          </button>
          {todayScreen && (
            <p className={`text-sm mt-3 text-center ${todayScreen.minutes > state.profile.screenCapMinutes ? 'text-neon-red' : 'text-income'}`}>
              {todayScreen.minutes} / {state.profile.screenCapMinutes} min
            </p>
          )}
        </div>
      )}
    </div>
  )
}
