import { useEffect, useState, useCallback } from 'react'
import CharacterCard from '../components/rpg/CharacterCard'
import TonyStatusBar from '../components/tony/TonyStatusBar'
import PersonalStatus from '../components/tony/PersonalStatus'
import BrainPanel from '../components/tony/BrainPanel'
import NewsFeed from '../components/tony/NewsFeed'
import ChatDock from '../components/tony/ChatDock'
import { useApp, todayStr } from '../context/AppContext'
import {
  fetchTonyHealth,
  fetchTonyBoard,
  fetchTonyNews,
  forceTonyTick,
  getTonyUrl,
} from '../lib/tony'

export default function CommandCenter() {
  const { state } = useApp()
  const [online, setOnline] = useState(false)
  const [health, setHealth] = useState(null)
  const [board, setBoard] = useState(null)
  const [news, setNews] = useState(null)
  const [newsLoading, setNewsLoading] = useState(false)
  const [newsError, setNewsError] = useState('')

  const today = todayStr()
  const important = state.dailyTasks.filter((t) => t.date === today && !t.done).slice(0, 5)
  const goals = state.goals || []
  const goalsProgress =
    goals.length === 0
      ? 0
      : Math.round(
          (goals.reduce((s, g) => s + Math.min(1, (g.currentAmount || 0) / (g.targetAmount || 1)), 0) /
            goals.length) *
            100
        )

  const refreshCore = useCallback(async () => {
    try {
      const h = await fetchTonyHealth()
      setHealth(h)
      setOnline(true)
      const b = await fetchTonyBoard()
      setBoard(b)
    } catch {
      setOnline(false)
      setHealth(null)
    }
  }, [])

  const refreshNews = useCallback(async () => {
    setNewsLoading(true)
    setNewsError('')
    try {
      const n = await fetchTonyNews()
      setNews(n)
    } catch (err) {
      setNewsError(err.message || 'News unavailable')
    } finally {
      setNewsLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshCore()
    const id = setInterval(refreshCore, 30000)
    return () => clearInterval(id)
  }, [refreshCore])

  useEffect(() => {
    if (online) refreshNews()
  }, [online, refreshNews])

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Command Center</h1>
          <p className="text-sm text-text-muted mt-0.5">
            TONY watches context · notices · suggests · helps execute
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <button type="button" className="neon-btn neon-btn-ghost" onClick={refreshCore}>
            Sync board
          </button>
          <button
            type="button"
            className="neon-btn neon-btn-ghost"
            onClick={() => forceTonyTick().then(refreshCore).catch(() => {})}
            disabled={!online}
          >
            Force tick
          </button>
        </div>
      </div>

      <TonyStatusBar health={health} online={online} />

      {!online && (
        <div className="card border-warning/30 bg-warning/5 text-sm text-text-secondary">
          TONY companion is offline. In a second terminal run{' '}
          <code className="text-accent font-mono">npm run tony</code> (listens on {getTonyUrl()}).
          Life HQ still works; the operator just isn&apos;t watching yet.
        </div>
      )}

      <CharacterCard profile={state.profile} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PersonalStatus board={board} goalsProgress={goalsProgress} important={important} />
        <BrainPanel board={board} />
        <NewsFeed news={news} loading={newsLoading} error={newsError} onRefresh={refreshNews} />
      </div>

      <ChatDock online={online} />
    </div>
  )
}
