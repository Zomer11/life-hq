import { useState } from 'react'
import { Plus, ArrowLeftRight } from 'lucide-react'
import { useApp } from '../context/AppContext'
import TransactionForm from '../components/transactions/TransactionForm'
import TransactionList from '../components/transactions/TransactionList'
import EmptyState from '../components/ui/EmptyState'

export default function Transactions() {
  const { state } = useApp()
  const [showAdd, setShowAdd] = useState(false)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Transactions</h1>
          <p className="text-sm text-text-muted mt-0.5">
            {state.transactions.length} total transaction{state.transactions.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
          <Plus size={16} /> Add
        </button>
      </div>

      {state.transactions.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No transactions yet"
          description="Start tracking your money by adding your first transaction."
          action={
            <button onClick={() => setShowAdd(true)} className="neon-btn neon-btn-primary">
              <Plus size={16} /> Add Transaction
            </button>
          }
        />
      ) : (
        <TransactionList />
      )}

      <TransactionForm open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  )
}
