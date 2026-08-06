import { useMemo } from 'react'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Award,
  AlertOctagon,
  Calculator,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useApp } from '../context/AppContext'
import {
  formatCurrency,
  getWeeksData,
  getCategoryTotals,
  calculateSavingsRate,
  getTotalBalance,
} from '../utils/helpers'
import EmptyState from '../components/ui/EmptyState'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="card !py-2 !px-3 text-xs space-y-1">
      <p className="text-text-secondary font-medium">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="font-mono" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const { state } = useApp()
  const tx = state.transactions

  const weeksData = useMemo(() => getWeeksData(tx, 12), [tx])
  const categoryTotals = useMemo(() => getCategoryTotals(tx, state.categories), [tx, state.categories])
  const weeklyRate = calculateSavingsRate(tx)
  const balance = getTotalBalance(tx)

  const totalIncome = tx
    .filter((t) => t.type === 'income' && !t.predicted)
    .reduce((s, t) => s + t.amount, 0)
  const totalExpenses = tx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  const bestWeek = weeksData.reduce((best, w) => (w.net > (best?.net ?? -Infinity) ? w : best), null)
  const worstWeek = weeksData.reduce((worst, w) => (w.net < (worst?.net ?? Infinity) ? w : worst), null)

  const predictions = useMemo(() => {
    if (weeklyRate <= 0) return []
    return [4, 8, 12, 26, 52].map((weeks) => ({
      label: weeks <= 12 ? `${weeks}w` : weeks === 26 ? '6mo' : '1yr',
      projected: balance + weeklyRate * weeks,
    }))
  }, [weeklyRate, balance])

  if (tx.length === 0) {
    return (
      <div className="space-y-5 animate-fade-in">
        <h1 className="text-2xl font-bold text-text-primary">Analytics</h1>
        <EmptyState
          icon={BarChart3}
          title="No data to analyze"
          description="Add some transactions first, then come back for insights."
        />
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Analytics</h1>
        <p className="text-sm text-text-muted mt-0.5">Insights into your spending habits</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-income" />
            <span className="text-xs text-text-muted uppercase tracking-wider">Total Income</span>
          </div>
          <p className="font-mono font-bold text-lg text-income">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={16} className="text-expense" />
            <span className="text-xs text-text-muted uppercase tracking-wider">Total Expenses</span>
          </div>
          <p className="font-mono font-bold text-lg text-expense">{formatCurrency(totalExpenses)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <Award size={16} className="text-income" />
            <span className="text-xs text-text-muted uppercase tracking-wider">Best Week</span>
          </div>
          <p className="font-mono font-bold text-lg text-text-primary">{bestWeek?.label}</p>
          <p className="text-xs text-income font-mono">+{formatCurrency(bestWeek?.net || 0)}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <AlertOctagon size={16} className="text-neon-red" />
            <span className="text-xs text-text-muted uppercase tracking-wider">Worst Week</span>
          </div>
          <p className="font-mono font-bold text-lg text-text-primary">{worstWeek?.label}</p>
          <p className="text-xs text-neon-red font-mono">{formatCurrency(worstWeek?.net || 0)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="section-title">Income vs Expenses (12 Weeks)</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weeksData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3038" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#9aa3b0', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#9aa3b0', fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="income" name="Income" fill="#7cbf8a" radius={[3, 3, 0, 0]} fillOpacity={0.85} />
              <Bar dataKey="expenses" name="Expenses" fill="#c9879a" radius={[3, 3, 0, 0]} fillOpacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="section-title">Net Savings Trend</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={weeksData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3038" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#9aa3b0', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#9aa3b0', fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="net"
                name="Net"
                stroke="#c9b896"
                strokeWidth={2}
                dot={{ fill: '#c9b896', r: 3 }}
                activeDot={{ r: 5, fill: '#c9b896', stroke: '#0f1114', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="section-title">Spending by Category</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryTotals}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                dataKey="total"
                stroke="none"
              >
                {categoryTotals.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} fillOpacity={0.8} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0]
                  return (
                    <div className="card !py-2 !px-3 text-xs">
                      <p className="font-medium" style={{ color: d.payload.color }}>{d.payload.name}</p>
                      <p className="text-text-secondary font-mono">{formatCurrency(d.value)}</p>
                    </div>
                  )
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {categoryTotals.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-text-secondary">{c.name}</span>
                </div>
                <span className="font-mono text-text-primary">{formatCurrency(c.total)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Calculator size={16} className="text-accent" />
            <h2 className="section-title !mb-0">Prediction Engine</h2>
          </div>

          <div className="mb-4 pb-3 border-b border-dark-border">
            <p className="text-xs text-text-muted mb-1">Weekly savings rate</p>
            <p className={`font-mono font-bold text-lg ${weeklyRate >= 0 ? 'text-income' : 'text-neon-red'}`}>
              {weeklyRate >= 0 ? '+' : ''}{formatCurrency(weeklyRate)}
              <span className="text-xs text-text-muted">/week</span>
            </p>
          </div>

          {predictions.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-text-muted">At this rate, your balance will be:</p>
              {predictions.map((p) => (
                <div
                  key={p.label}
                  className="flex items-center justify-between py-2 border-b border-dark-border last:border-0"
                >
                  <span className="text-sm text-text-secondary">In {p.label}</span>
                  <span className={`font-mono font-semibold text-sm ${p.projected >= 0 ? 'text-accent' : 'text-neon-red'}`}>
                    {formatCurrency(p.projected)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              {weeklyRate <= 0
                ? "You're currently spending more than you earn. Predictions need a positive savings rate."
                : 'Add more transactions for accurate predictions.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
