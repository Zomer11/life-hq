import { useMemo, useState } from 'react'
import { Briefcase, DollarSign, Target, ChevronDown, ChevronUp } from 'lucide-react'
import { formatCurrency, getSpendingVelocity, computeWeeklyJobIncome } from '../../utils/helpers'
import { useApp } from '../../context/AppContext'

function JobRow({ job, index, onChange }) {
  const weekly = (Number(job.rate) || 0) * (Number(job.hours) || 0)

  return (
    <div className={index > 0 ? 'pt-4 mt-4 border-t border-dark-border' : ''}>
      <div className="flex items-center gap-2 mb-3">
        <Briefcase size={14} className="text-accent" />
        <input
          type="text"
          className="neon-input !py-1.5 text-sm font-medium flex-1"
          value={job.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Job name"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-text-muted mb-1">Pay per hour (AUD)</label>
          <input
            type="number"
            min={0}
            step={0.5}
            className="neon-input font-mono"
            value={job.rate}
            onChange={(e) => onChange({ rate: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="block text-xs text-text-muted mb-1">Hours per week</label>
          <input
            type="number"
            min={0}
            max={80}
            step={0.5}
            className="neon-input font-mono"
            value={job.hours}
            onChange={(e) => onChange({ hours: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>
      <p className="text-xs text-text-muted mt-2">
        This job:{' '}
        <span className="font-mono text-income font-medium">{formatCurrency(weekly)}/week</span>
      </p>
    </div>
  )
}

export default function IncomeEstimator() {
  const { state, dispatch } = useApp()
  const [open, setOpen] = useState(true)

  const jobs = state.settings.incomeJobs || []
  const dailySpend = getSpendingVelocity(state.transactions)
  const weeklySpend = dailySpend * 7

  function updateJob(id, patch) {
    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        incomeJobs: jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
      },
    })
  }

  const calc = useMemo(() => {
    const weeklyIncome = computeWeeklyJobIncome(jobs)
    const monthlyIncome = weeklyIncome * 4.33
    const yearlyIncome = weeklyIncome * 52
    const netWeekly = weeklyIncome - weeklySpend
    const totalHours = jobs.reduce((s, j) => s + (Number(j.hours) || 0), 0)

    const goalProjections = state.goals
      .filter((g) => g.currentAmount < g.targetAmount)
      .map((g) => {
        const remaining = g.targetAmount - g.currentAmount
        const allocation = state.settings.incomeGoalAllocation
        const allocPct =
          allocation?.goalId === g.id && allocation.percent > 0 ? allocation.percent : 0

        let weeks = null
        if (allocPct > 0) {
          const perWeek = (weeklyIncome * allocPct) / 100
          if (perWeek > 0) weeks = Math.ceil(remaining / perWeek)
        } else if (netWeekly > 0) {
          weeks = Math.ceil(remaining / netWeekly)
        }

        return { ...g, remaining, allocPct, weeks }
      })

    return { weeklyIncome, monthlyIncome, yearlyIncome, netWeekly, totalHours, goalProjections }
  }, [jobs, weeklySpend, state.goals, state.settings.incomeGoalAllocation])

  function weeksLabel(w) {
    if (w == null) return '—'
    if (w <= 1) return '< 1 week'
    if (w < 5) return `~${w} weeks`
    const months = Math.round(w / 4.33)
    if (months < 12) return `~${months} month${months !== 1 ? 's' : ''}`
    const yrs = (w / 52).toFixed(1)
    return `~${yrs} yr${yrs !== '1.0' ? 's' : ''}`
  }

  return (
    <section className="card">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-left"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-income/10 flex items-center justify-center">
            <Briefcase size={16} className="text-income" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Income Estimator</h2>
            <p className="text-xs text-text-muted">
              {formatCurrency(calc.weeklyIncome)}/week · {calc.totalHours}h total
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp size={16} className="text-text-muted" />
        ) : (
          <ChevronDown size={16} className="text-text-muted" />
        )}
      </button>

      {open && (
        <div className="mt-4 space-y-4 animate-fade-in">
          {jobs.map((job, i) => (
            <JobRow
              key={job.id}
              job={job}
              index={i}
              onChange={(patch) => updateJob(job.id, patch)}
            />
          ))}

          <div className="panel-divider grid grid-cols-3 gap-4">
            {[
              { label: 'Weekly', amount: calc.weeklyIncome },
              { label: 'Monthly', amount: calc.monthlyIncome },
              { label: 'Yearly', amount: calc.yearlyIncome },
            ].map((r) => (
              <div key={r.label} className="stat-cell">
                <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{r.label}</p>
                <p className="font-mono text-sm font-semibold text-income">
                  {formatCurrency(r.amount)}
                </p>
              </div>
            ))}
          </div>

          {weeklySpend > 0 && (
            <div className="panel-divider">
              <div className="flex items-center gap-1.5 mb-2">
                <DollarSign size={14} className="text-accent-muted" />
                <span className="text-xs font-medium text-text-secondary">
                  After current spending ({formatCurrency(weeklySpend)}/week)
                </span>
              </div>
              <p className={`font-mono text-lg font-semibold ${calc.netWeekly >= 0 ? 'text-income' : 'text-neon-red'}`}>
                {calc.netWeekly >= 0 ? '+' : ''}{formatCurrency(calc.netWeekly)}/week left
              </p>
            </div>
          )}

          {calc.goalProjections.length > 0 && (
            <div className="panel-divider">
              <div className="flex items-center gap-1.5 mb-2">
                <Target size={14} className="text-expense" />
                <span className="text-xs font-medium text-text-secondary">Time to reach goals</span>
              </div>
              <div>
                {calc.goalProjections.map((g) => (
                  <div key={g.id} className="stat-row">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="text-sm text-text-primary truncate">{g.name}</span>
                      <span className="text-[10px] text-text-muted font-mono shrink-0">
                        {formatCurrency(g.remaining)} left
                      </span>
                      {g.allocPct > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/25 shrink-0">
                          {g.allocPct}%
                        </span>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      {g.weeks != null ? (
                        <p className="font-mono text-sm font-medium text-accent">
                          {weeksLabel(g.weeks)}
                        </p>
                      ) : (
                        <p className="text-xs text-text-muted">needs + savings</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
