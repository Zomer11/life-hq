import { useState } from 'react'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Zap,
  Flame,
  Plus,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  formatCurrency,
  getTotalBalance,
  getActualIncome,
  getPredictedIncome,
  isThisWeek,
  getWeeksData,
  getCategoryTotals,
  getStreak,
  getSpendingVelocity,
} from '../utils/helpers'
import SpendingDonut from '../components/charts/SpendingDonut'
import WeeklyTrend from '../components/charts/WeeklyTrend'
import TransactionForm from '../components/transactions/TransactionForm'
import IncomeEstimator from '../components/dashboard/IncomeEstimator'
import WorkShiftsSummary from '../components/wealth/WorkShifts'

export default function Dashboard() {
  const { state } = useApp()
  const [showAdd, setShowAdd] = useState(false)

  const balance = getTotalBalance(state.transactions)
  const totalPredicted = getPredictedIncome(state.transactions)

  const weekIncome = getActualIncome(state.transactions, (t) => isThisWeek(t.date))
  const weekPredicted = getPredictedIncome(state.transactions, (t) => isThisWeek(t.date))

  const weekExpenses = state.transactions
    .filter((t) => t.type === 'expense' && isThisWeek(t.date))
    .reduce((s, t) => s + t.amount, 0)

  const weeksData = getWeeksData(state.transactions)
  const categoryTotals = getCategoryTotals(
    state.transactions.filter((t) => isThisWeek(t.date)),
    state.categories
  )
  const streak = getStreak(state.transactions)
  const velocity = getSpendingVelocity(state.transactions)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-sm text-text-muted mt-0.5">Your financial overview</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <DollarSign size={16} className="text-accent" />
            </div>
            <span className="text-xs text-text-muted uppercase tracking-wider">Actual Balance</span>
          </div>
          <p className={`font-mono font-bold text-xl ${balance >= 0 ? 'text-accent' : 'text-neon-red'}`}>
            {formatCurrency(balance)}
          </p>
          {totalPredicted > 0 && (
            <p className="text-xs font-mono text-text-muted mt-1">
              +{formatCurrency(totalPredicted)} <span className="normal-case">predicted</span>
            </p>
          )}
          {totalPredicted === 0 && (
            <p className="text-[10px] text-text-muted mt-1">Paid / logged money only</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-income/10 flex items-center justify-center">
              <TrendingUp size={16} className="text-income" />
            </div>
            <span className="text-xs text-text-muted uppercase tracking-wider">This Week In</span>
          </div>
          <p className="font-mono font-bold text-xl text-income">
            +{formatCurrency(weekIncome)}
          </p>
          {weekPredicted > 0 && (
            <p className="text-xs font-mono text-text-muted mt-1">
              +{formatCurrency(weekPredicted)} <span className="normal-case">predicted</span>
            </p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-expense/10 flex items-center justify-center">
              <TrendingDown size={16} className="text-expense" />
            </div>
            <span className="text-xs text-text-muted uppercase tracking-wider">This Week Out</span>
          </div>
          <p className="font-mono font-bold text-xl text-expense">
            -{formatCurrency(weekExpenses)}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center">
              <Zap size={16} className="text-warning" />
            </div>
            <span className="text-xs text-text-muted uppercase tracking-wider">Daily Avg Spend</span>
          </div>
          <p className="font-mono font-bold text-xl text-warning">
            {formatCurrency(velocity)}<span className="text-xs text-text-muted">/day</span>
          </p>
        </div>
      </div>

      {streak > 0 && (
        <div className="card flex items-center gap-3 !py-3 border-neon-orange/20">
          <Flame size={20} className="text-warning" />
          <span className="text-sm">
            <span className="font-semibold text-warning">{streak} day streak!</span>
            <span className="text-text-muted ml-1">Keep logging your transactions</span>
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="section-title">Spending by Category</h2>
          <SpendingDonut data={categoryTotals} />
          <div className="flex flex-wrap gap-3 mt-3 justify-center">
            {categoryTotals.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5 text-xs text-text-muted">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="section-title">Weekly Trend</h2>
          <WeeklyTrend data={weeksData} />
        </div>
      </div>

      <IncomeEstimator />

      <WorkShiftsSummary />

      <div className="card">
        <h2 className="section-title">Recent Transactions</h2>
        {state.transactions.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-6">
            No transactions yet. Hit "Add Transaction" to get started!
          </p>
        ) : (
          <div className="space-y-1.5">
            {state.transactions.slice(0, 5).map((tx) => {
              const cat = state.categories.find((c) => c.id === tx.category)
              const isPredicted = tx.predicted && tx.type === 'income'
              return (
                <div key={tx.id} className="flex items-center justify-between py-2 border-b border-dark-border last:border-0">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: isPredicted ? '#9aa3b0' : (cat?.color || '#8888a0') }}
                    />
                    <span className="text-sm text-text-primary">{cat?.name || tx.category}</span>
                    {isPredicted && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-dark-surface text-text-muted">predicted</span>
                    )}
                    {tx.note && <span className="text-xs text-text-muted">· {tx.note}</span>}
                  </div>
                  <span
                    className={`font-mono text-sm font-medium ${
                      tx.type === 'expense'
                        ? 'text-expense'
                        : isPredicted
                          ? 'text-text-muted'
                          : 'text-income'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <TransactionForm open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  )
}
