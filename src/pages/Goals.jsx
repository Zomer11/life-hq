import { useState } from 'react'
import { Plus, Target, Trash2, Pencil, TrendingUp, Calendar, Percent } from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  formatCurrency,
  generateId,
  calculateSavingsRate,
  predictGoalDate,
  formatDate,
} from '../utils/helpers'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'

function GoalForm({ open, onClose, editGoal = null }) {
  const { dispatch } = useApp()
  const isEditing = !!editGoal

  const [name, setName] = useState(editGoal?.name || '')
  const [targetAmount, setTargetAmount] = useState(editGoal?.targetAmount?.toString() || '')
  const [deadline, setDeadline] = useState(editGoal?.deadline || '')

  function handleSubmit(e) {
    e.preventDefault()
    const parsed = parseFloat(targetAmount)
    if (!name.trim() || !parsed || parsed <= 0) return

    const goal = {
      id: editGoal?.id || generateId(),
      name: name.trim(),
      targetAmount: parsed,
      currentAmount: editGoal?.currentAmount || 0,
      deadline: deadline || null,
      createdAt: editGoal?.createdAt || new Date().toISOString(),
    }

    dispatch({ type: isEditing ? 'EDIT_GOAL' : 'ADD_GOAL', payload: goal })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Edit Goal' : 'New Goal'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Goal Name</label>
          <input
            className="neon-input"
            placeholder="e.g., New PC, Trip to Japan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Target Amount (AUD)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="neon-input font-mono"
            placeholder="0.00"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Deadline (optional)</label>
          <input
            type="date"
            className="neon-input"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>
        <button type="submit" className="neon-btn neon-btn-primary w-full justify-center py-2.5">
          <Plus size={16} /> {isEditing ? 'Save Changes' : 'Create Goal'}
        </button>
      </form>
    </Modal>
  )
}

function ContributeForm({ open, onClose, goal }) {
  const { dispatch } = useApp()
  const [amount, setAmount] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const parsed = parseFloat(amount)
    if (!parsed || parsed <= 0) return
    dispatch({ type: 'CONTRIBUTE_TO_GOAL', payload: { goalId: goal.id, amount: parsed } })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={`Add to "${goal.name}"`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Amount (AUD)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="neon-input font-mono text-lg"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
            required
          />
        </div>
        <p className="text-xs text-text-muted">
          Current: {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}
        </p>
        <button type="submit" className="neon-btn neon-btn-primary w-full justify-center py-2.5">
          <Plus size={16} /> Add Funds
        </button>
      </form>
    </Modal>
  )
}

export default function Goals() {
  const { state, dispatch } = useApp()
  const [showAdd, setShowAdd] = useState(false)
  const [editGoal, setEditGoal] = useState(null)
  const [contributeGoal, setContributeGoal] = useState(null)

  const weeklyRate = calculateSavingsRate(state.transactions)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Savings Goals</h1>
          <p className="text-sm text-text-muted mt-0.5">
            Saving {formatCurrency(Math.max(0, weeklyRate))}/week on average
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
          <Plus size={16} /> New Goal
        </button>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 mb-2">
          <Percent size={18} className="text-accent" />
          <h2 className="font-semibold text-text-primary text-sm">Income → goal</h2>
        </div>
        <p className="text-xs text-text-muted mb-3">
          Choose one goal and a percentage. Every time you log income, that portion is added to the
          goal automatically (full income still counts toward your balance).
        </p>
        {state.goals.length === 0 ? (
          <p className="text-xs text-text-secondary">Create a goal first, then pick it here.</p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              className="neon-select flex-1"
              value={state.settings.incomeGoalAllocation.goalId || ''}
              onChange={(e) =>
                dispatch({
                  type: 'SET_SETTINGS',
                  payload: {
                    incomeGoalAllocation: {
                      ...state.settings.incomeGoalAllocation,
                      goalId: e.target.value || null,
                    },
                  },
                })
              }
            >
              <option value="">Off — no auto slice to goals</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2 sm:w-44 shrink-0">
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                className="neon-input font-mono text-center"
                value={state.settings.incomeGoalAllocation.percent ?? 0}
                onChange={(e) => {
                  const v = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0))
                  dispatch({
                    type: 'SET_SETTINGS',
                    payload: {
                      incomeGoalAllocation: {
                        ...state.settings.incomeGoalAllocation,
                        percent: v,
                      },
                    },
                  })
                }}
              />
              <span className="text-sm text-text-muted">% of income</span>
            </div>
          </div>
        )}
      </div>

      {state.goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals yet"
          description="Set a savings goal and track your progress toward it."
          action={
            <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
              <Plus size={16} /> Create Goal
            </button>
          }
        />
      ) : (
        <>
          <h2 className="section-title">Your goals</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.goals.map((goal) => {
              const pct = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount)
              const predictedDate = predictGoalDate(remaining, weeklyRate)
              const isComplete = goal.currentAmount >= goal.targetAmount

              let borderClass = ''
              if (isComplete) borderClass = 'border-income/30'
              else if (pct > 50) borderClass = 'border-accent/20'

              return (
                <div key={goal.id} className={`card ${borderClass}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-text-primary">{goal.name}</h3>
                      {state.settings.incomeGoalAllocation.goalId === goal.id &&
                        state.settings.incomeGoalAllocation.percent > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/15 text-accent border border-accent/25 font-medium">
                            {state.settings.incomeGoalAllocation.percent}% of income
                          </span>
                        )}
                    </div>
                    {goal.deadline && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-text-muted">
                        <Calendar size={12} />
                        Deadline: {formatDate(goal.deadline)}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditGoal(goal)}
                      className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-accent transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => dispatch({ type: 'DELETE_GOAL', payload: goal.id })}
                      className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-neon-red transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between text-xs mb-2">
                  <span className="text-text-muted">Progress</span>
                  <span className="font-mono text-text-secondary">{pct.toFixed(1)}%</span>
                </div>

                <div className="w-full h-3 bg-dark-surface rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isComplete ? '#7cbf8a' : pct > 60 ? '#c9b896' : '#c9879a',
                      boxShadow: 'none',
                    }}
                  />
                </div>

                <div className="flex justify-between items-baseline mb-3">
                  <span className="font-mono font-semibold text-accent">
                    {formatCurrency(goal.currentAmount)}
                  </span>
                  <span className="font-mono text-sm text-text-muted">
                    of {formatCurrency(goal.targetAmount)}
                  </span>
                </div>

                {!isComplete && (
                  <div className="space-y-2">
                    {weeklyRate > 0 && predictedDate && (
                      <div className="flex items-center gap-1.5 text-xs text-text-muted">
                        <TrendingUp size={12} className="text-income" />
                        Estimated: {formatDate(predictedDate.toISOString())}
                      </div>
                    )}
                    <button
                      onClick={() => setContributeGoal(goal)}
                      className="neon-btn neon-btn-primary w-full justify-center text-xs py-2"
                    >
                      <Plus size={14} /> Add Funds
                    </button>
                  </div>
                )}

                {isComplete && (
                  <p className="text-sm font-medium text-income text-center">
                    Goal Reached!
                  </p>
                )}
                </div>
              )
            })}
          </div>
        </>
      )}

      <GoalForm open={showAdd} onClose={() => setShowAdd(false)} />
      {editGoal && (
        <GoalForm open={!!editGoal} onClose={() => setEditGoal(null)} editGoal={editGoal} />
      )}
      {contributeGoal && (
        <ContributeForm
          open={!!contributeGoal}
          onClose={() => setContributeGoal(null)}
          goal={contributeGoal}
        />
      )}
    </div>
  )
}
