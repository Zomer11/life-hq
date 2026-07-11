import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { generateId, formatCurrency } from '../../utils/helpers'

export default function WorkShifts() {
  const { state, dispatch } = useApp()
  const jobs = state.settings.incomeJobs
  const [jobId, setJobId] = useState(jobs[0]?.id || '')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [hours, setHours] = useState('')

  function logShift() {
    const job = jobs.find((j) => j.id === jobId)
    const h = Number(hours)
    if (!job || !h || h <= 0) return

    const payAmount = Math.round(job.rate * h * 100) / 100
    const txId = generateId()
    const shiftId = generateId()

    const transaction = {
      id: txId,
      type: 'income',
      amount: payAmount,
      category: 'income',
      date,
      note: `${job.name} shift — ${h}h`,
    }

    dispatch({
      type: 'ADD_WORK_SHIFT',
      payload: {
        id: shiftId,
        jobId: job.id,
        date,
        hours: h,
        payAmount,
        transaction,
      },
    })

    setHours('')
  }

  return (
    <div className="card">
      <h2 className="font-semibold text-text-primary mb-3">Log work shift</h2>
      <p className="text-xs text-text-muted mb-3">Auto-creates income + Wealth XP</p>
      <div className="grid gap-2 mb-3">
        <select className="neon-input" value={jobId} onChange={(e) => setJobId(e.target.value)}>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.name} (${j.rate}/hr)</option>
          ))}
        </select>
        <input type="date" className="neon-input" value={date} onChange={(e) => setDate(e.target.value)} />
        <input type="number" className="neon-input" placeholder="Hours worked" value={hours} onChange={(e) => setHours(e.target.value)} step="0.5" min="0" />
      </div>
      <button onClick={logShift} className="neon-btn neon-btn-primary w-full justify-center">
        <Plus size={16} /> Log shift
      </button>

      {state.workShifts.length > 0 && (
        <ul className="mt-4 space-y-2">
          {state.workShifts.slice(0, 10).map((s) => {
            const job = jobs.find((j) => j.id === s.jobId)
            return (
              <li key={s.id} className="flex justify-between text-sm py-1 border-b border-dark-border">
                <span className="text-text-secondary">{job?.name} · {s.date}</span>
                <span className="text-income">{formatCurrency(s.payAmount)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
