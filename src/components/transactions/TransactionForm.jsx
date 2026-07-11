import { useState } from 'react'
import { Plus, TrendingUp, TrendingDown } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { generateId, computeIncomeGoalAllocation, formatCurrency } from '../../utils/helpers'
import Modal from '../ui/Modal'

export default function TransactionForm({ open, onClose, editTx = null }) {
  const { state, dispatch } = useApp()
  const isEditing = !!editTx

  const [type, setType] = useState(editTx?.type || 'expense')
  const [amount, setAmount] = useState(editTx?.amount?.toString() || '')
  const [category, setCategory] = useState(editTx?.category || '')
  const [date, setDate] = useState(editTx?.date || new Date().toISOString().split('T')[0])
  const [note, setNote] = useState(editTx?.note || '')

  const expenseCategories = state.categories.filter((c) => c.id !== 'income')
  const incomeCategory = state.categories.find((c) => c.id === 'income')

  function handleSubmit(e) {
    e.preventDefault()
    const parsedAmount = parseFloat(amount)
    if (!parsedAmount || parsedAmount <= 0) return

    let goalAllocation = null
    if (type === 'income') {
      goalAllocation = computeIncomeGoalAllocation(state, parsedAmount)
    }

    const tx = {
      id: editTx?.id || generateId(),
      type,
      amount: parsedAmount,
      category: type === 'income' ? 'income' : category,
      date,
      note: note.trim(),
      ...(goalAllocation ? { goalAllocation } : {}),
    }

    dispatch({ type: isEditing ? 'EDIT_TRANSACTION' : 'ADD_TRANSACTION', payload: tx })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? 'Edit Transaction' : 'Add Transaction'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`neon-btn flex-1 justify-center ${
              type === 'expense'
                ? 'bg-expense/15 text-expense border-expense/30'
                : 'neon-btn-ghost'
            }`}
          >
            <TrendingDown size={16} /> Expense
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`neon-btn flex-1 justify-center ${
              type === 'income'
                ? 'bg-income/15 text-income border-income/30'
                : 'neon-btn-ghost'
            }`}
          >
            <TrendingUp size={16} /> Income
          </button>
        </div>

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
          {type === 'income' && (() => {
            const p = parseFloat(amount)
            if (!p || p <= 0) return null
            const ga = computeIncomeGoalAllocation(state, p)
            if (!ga) return null
            const g = state.goals.find((x) => x.id === ga.goalId)
            return (
              <p className="text-xs text-accent mt-2">
                {state.settings.incomeGoalAllocation.percent}% ({formatCurrency(ga.amount)}) →{' '}
                <span className="font-medium">{g?.name}</span>
              </p>
            )
          })()}
        </div>

        {type === 'expense' && (
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Category</label>
            <select
              className="neon-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="">Select category...</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Date</label>
          <input
            type="date"
            className="neon-input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Note (optional)</label>
          <input
            type="text"
            className="neon-input"
            placeholder="What was this for?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button type="submit" className="neon-btn neon-btn-primary w-full justify-center py-2.5">
          <Plus size={16} />
          {isEditing ? 'Save Changes' : 'Add Transaction'}
        </button>
      </form>
    </Modal>
  )
}
