import { useState } from 'react'
import { Pencil, Trash2, TrendingUp, TrendingDown, Search } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatCurrency, formatDate } from '../../utils/helpers'
import TransactionForm from './TransactionForm'

export default function TransactionList() {
  const { state, dispatch } = useApp()
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [editingTx, setEditingTx] = useState(null)

  const filtered = state.transactions.filter((t) => {
    if (filterType !== 'all' && t.type !== filterType) return false
    if (filterCat !== 'all' && t.category !== filterCat) return false
    if (search) {
      const s = search.toLowerCase()
      const cat = state.categories.find((c) => c.id === t.category)
      return (
        t.note?.toLowerCase().includes(s) ||
        cat?.name.toLowerCase().includes(s) ||
        t.amount.toString().includes(s)
      )
    }
    return true
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            className="neon-input pl-9"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="neon-select w-auto min-w-[130px]"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expenses</option>
        </select>
        <select
          className="neon-select w-auto min-w-[160px]"
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
        >
          <option value="all">All categories</option>
          {state.categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        {filtered.map((tx) => {
          const cat = state.categories.find((c) => c.id === tx.category)
          return (
            <div
              key={tx.id}
              className="card flex items-center gap-3 py-3 group animate-fade-in"
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${cat?.color || '#8888a0'}15`, border: `1px solid ${cat?.color || '#8888a0'}30` }}
              >
                {tx.type === 'income' ? (
                  <TrendingUp size={16} style={{ color: cat?.color }} />
                ) : (
                  <TrendingDown size={16} style={{ color: cat?.color }} />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium text-text-primary truncate">
                    {cat?.name || tx.category}
                  </span>
                  {tx.predicted && tx.type === 'income' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-dark-surface text-text-muted shrink-0">
                      predicted
                    </span>
                  )}
                  {tx.note && (
                    <span className="text-xs text-text-muted truncate">{tx.note}</span>
                  )}
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-text-muted">{formatDate(tx.date)}</span>
                  {tx.type === 'income' && tx.goalAllocation && (
                    <span className="text-[10px] text-accent">
                      {formatCurrency(tx.goalAllocation.amount)} →{' '}
                      {state.goals.find((g) => g.id === tx.goalAllocation.goalId)?.name ?? 'goal'}
                    </span>
                  )}
                </div>
              </div>

              <span
                className={`font-mono font-semibold text-sm ${
                  tx.type === 'income'
                    ? tx.predicted
                      ? 'text-text-muted'
                      : 'text-income'
                    : 'text-expense'
                }`}
              >
                {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
              </span>

              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setEditingTx(tx)}
                  className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-accent transition-colors"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => dispatch({ type: 'DELETE_TRANSACTION', payload: tx.id })}
                  className="p-1.5 rounded-md hover:bg-dark-card-hover text-text-muted hover:text-neon-red transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <p className="text-center text-text-muted py-8 text-sm">No transactions found</p>
        )}
      </div>

      {editingTx && (
        <TransactionForm
          open={!!editingTx}
          onClose={() => setEditingTx(null)}
          editTx={editingTx}
        />
      )}
    </>
  )
}
