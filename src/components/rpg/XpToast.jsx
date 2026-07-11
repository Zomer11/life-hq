import { useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { STAT_LABELS } from '../../utils/rpg'

export default function XpToast() {
  const { state, dispatch } = useApp()
  const toast = state.ui.xpToast

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => dispatch({ type: 'DISMISS_XP_TOAST' }), 3500)
    return () => clearTimeout(t)
  }, [toast, dispatch])

  if (!toast) return null

  const positive = toast.amount > 0
  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
      <div className={`px-4 py-3 rounded-xl border shadow-lg ${
        positive
          ? 'bg-income/10 border-income/30 text-income'
          : 'bg-neon-red/10 border-neon-red/30 text-neon-red'
      }`}>
        <p className="text-sm font-semibold">
          {positive ? '+' : ''}{toast.amount} {STAT_LABELS[toast.stat]} XP
        </p>
        <p className="text-xs opacity-80">{toast.reason}</p>
      </div>
    </div>
  )
}
