import { Link } from 'react-router-dom'
import { Briefcase, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatCurrency, getPredictedIncome } from '../../utils/helpers'
import { filterShifts, jobShiftStats, formatShiftDuration, getShiftPay } from '../../utils/workShifts'

export default function WorkShiftsSummary() {
  const { state } = useApp()
  const jobs = state.settings.incomeJobs
  const upcoming = filterShifts(state.workShifts, { status: 'upcoming' })
  const predicted = getPredictedIncome(state.transactions)
  const paidFromShifts = state.workShifts
    .filter((s) => (s.status || 'done') === 'done' && s.paid)
    .reduce((sum, s) => {
      const job = jobs.find((j) => j.id === s.jobId)
      return sum + getShiftPay(s, job)
    }, 0)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Briefcase size={18} className="text-accent" />
          <h2 className="font-semibold text-text-primary">Work shifts</h2>
        </div>
        <Link to="/work" className="text-xs text-accent hover:underline flex items-center gap-1">
          Manage <ChevronRight size={12} />
        </Link>
      </div>

      <div className="flex flex-wrap gap-4 mb-3 text-sm">
        <div>
          <p className="text-[10px] text-text-muted uppercase">Paid</p>
          <p className="font-mono font-medium text-income">{formatCurrency(paidFromShifts)}</p>
        </div>
        <div>
          <p className="text-[10px] text-text-muted uppercase">Predicted (unpaid)</p>
          <p className="font-mono font-medium text-text-muted">~{formatCurrency(predicted)}</p>
        </div>
        <div>
          <p className="text-[10px] text-text-muted uppercase">Upcoming</p>
          <p className="text-text-secondary">{upcoming.length} shifts</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {jobs.map((job) => {
          const stats = jobShiftStats(state.workShifts, job.id, jobs)
          const unpaid = state.workShifts
            .filter((s) => s.jobId === job.id && (s.status || 'done') === 'done' && !s.paid)
            .reduce((sum, s) => sum + getShiftPay(s, job), 0)
          return (
            <div key={job.id} className="p-3 rounded-lg bg-dark-surface border border-dark-border">
              <p className="text-xs text-text-muted">{job.name}</p>
              <p className="text-sm font-medium text-text-muted mt-0.5">~{formatCurrency(unpaid)}</p>
              <p className="text-[10px] text-text-muted">predicted unpaid</p>
              <p className="text-[10px] text-text-muted mt-1">
                {formatShiftDuration(stats.doneHours)} done · {stats.upcomingCount} upcoming
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
