import { useState } from 'react'
import { Plus, Wallet, Trash2, Pencil, AlertTriangle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatCurrency, generateId, getBudgetUsage } from '../utils/helpers'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'

function BudgetForm({ open, onClose, editBudget = null }) {
  const { state, dispatch } = useApp()
  const isEditing = !!editBudget

  const [category, setCategory] = useState(editBudget?.category || 'all')
  const [amount, setAmount] = useState(editBudget?.amount?.toString() || '')
  const [period, setPeriod] = useState(editBudget?.period || 'weekly')

  function handleSubmit(e) {
    e.preventDefault()
    const parsed = parseFloat(amount)
    if (!parsed || parsed <= 0) return

    const budget = {
      id: editBudget?.id || generateId(),
      category,
      amount: parsed,
      period,
    }

    dispatch({ type: isEditing ? 'EDIT_BUDGET' : 'ADD_BUDGET', payload: budget })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Edit Budget' : 'New Budget'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Category</label>
          <select
            className="neon-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">Overall (All Spending)</option>
            {state.categories
              .filter((c) => c.id !== 'income')
              .map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Budget Amount (AUD)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="neon-input font-mono"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Period</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPeriod('weekly')}
              className={`neon-btn flex-1 justify-center ${
                period === 'weekly'
                  ? 'bg-accent/15 text-accent border-accent/30'
                  : 'neon-btn-ghost'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className={`neon-btn flex-1 justify-center ${
                period === 'monthly'
                  ? 'bg-accent/15 text-accent border-accent/30'
                  : 'neon-btn-ghost'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
        <button type="submit" className="neon-btn neon-btn-primary w-full justify-center py-2.5">
          <Plus size={16} /> {isEditing ? 'Save Changes' : 'Create Budget'}
        </button>
      </form>
    </Modal>
  )
}

function BudgetMeter({ pct }) {
  let color = '#7cbf8a'
  if (pct > 100) color = '#d46a7a'
  else if (pct > 80) color = '#d4b85a'
  else if (pct > 60) color = '#c9b896'

  return (
    <div className="w-full h-4 bg-dark-surface rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${Math.min(100, pct)}%`,
          backgroundColor: color,
        }}
      />
    </div>
  )
}

export default function Budgets() {
  const { state, dispatch } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [editBudget, setEditBudget] = useState(null)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Budgets</h1>
          <p className="text-sm text-text-muted mt-0.5">Set spending limits and stay on track</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
          <Plus size={16} /> New Budget
        </button>
      </div>

      {state.budgets.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No budgets set"
          description="Create a budget to get warnings when you're spending too much."
          action={
            <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
              <Plus size={16} /> Create Budget
            </button>
          }
        />
      ) : (
        <>
          <h2 className="section-title">Active budgets</h2>
          <div className="space-y-3">
          {state.budgets.map((budget) => {
            const usage = getBudgetUsage(state.transactions, budget)
            const cat =
              budget.category === 'all'
                ? { name: 'Overall Spending', color: '#c9b896' }
                : state.categories.find((c) => c.id === budget.category) || {
                    name: budget.category,
                    color: '#8888a0',
                  }

            return (
              <div
                key={budget.id}
                className={`card ${usage.pct > 100 ? 'border-neon-red/30' : usage.pct > 80 ? 'border-warning/20' : ''}`}
              >
                {usage.pct > 80 && usage.pct <= 100 && (
                  <div className="flex items-center gap-2 mb-3 text-warning text-xs font-medium">
                    <AlertTriangle size={14} />
                    Approaching limit! ({usage.pct.toFixed(0)}% used)
                  </div>
                )}
                {usage.pct > 100 && (
                  <div className="flex items-center gap-2 mb-3 text-neon-red text-xs font-medium">
                    <AlertTriangle size={14} />
                    Over budget by {formatCurrency(usage.spent - budget.amount)}!
                  </div>
                )}

                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <h3 className="font-medium text-text-primary">{cat.name}</h3>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5 capitalize">{budget.period}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditBudget(budget)}
                      className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-accent transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => dispatch({ type: 'DELETE_BUDGET', payload: budget.id })}
                      className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-neon-red transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <BudgetMeter pct={usage.pct} />

                <div className="flex justify-between mt-2 text-xs">
                  <span className="font-mono text-text-secondary">
                    {formatCurrency(usage.spent)} spent
                  </span>
                  <span className="font-mono text-text-muted">
                    {formatCurrency(budget.amount)} limit
                  </span>
                </div>
              </div>
            )
          })}
          </div>
        </>
      )}

      <BudgetForm open={showAdd} onClose={() => setShowAdd(false)} />
      {editBudget && (
        <BudgetForm
          open={!!editBudget}
          onClose={() => setEditBudget(null)}
          editBudget={editBudget}
        />
      )}
    </div>
  )
}
