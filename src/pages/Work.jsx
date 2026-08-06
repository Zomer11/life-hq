import { useMemo, useState, useEffect } from 'react'
import { Plus, Check, Trash2, CalendarPlus, Briefcase, Clock, Edit3, Banknote } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatCurrency, formatDate, generateId } from '../utils/helpers'
import ShiftTimeCalculator from '../components/work/ShiftTimeCalculator'
import {
  calcShiftPay,
  filterShifts,
  sortShifts,
  jobShiftStats,
  JOB_COLORS,
  hoursFromParts,
  formatShiftDuration,
  formatHundredthsHours,
  getShiftPay,
  durationFromSegments,
  formatSegmentsNote,
  createTimeSegment,
  isHundredthsJob,
  hundredthsInputToStandard,
  formatJobHours,
  jobDurationLabel,
  formatTimesInText,
} from '../utils/workShifts'

function ShiftRow({ shift, job, onComplete, onDelete, onMarkPaid, isUpcoming }) {
  const pay = getShiftPay(shift, job)
  const estimated = calcShiftPay(job, shift.hours)
  const isPredicted = !isUpcoming && !shift.paid

  return (
    <li className="flex items-center gap-3 py-3 border-b border-dark-border last:border-0">
      <div
        className="w-1 h-10 rounded-full shrink-0"
        style={{ backgroundColor: JOB_COLORS[job?.id] || '#8888a0' }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary">{job?.name || 'Work'}</p>
        <p className="text-xs text-text-muted">
          {formatDate(shift.date)} · {formatJobHours(shift.hours, job)}
          {shift.note ? ` · ${formatTimesInText(shift.note)}` : ''}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p
          className={`text-sm font-mono font-medium ${
            isUpcoming || isPredicted ? 'text-text-muted' : 'text-income'
          }`}
        >
          {isUpcoming || isPredicted ? `~${formatCurrency(pay)}` : formatCurrency(pay)}
        </p>
        {isUpcoming ? (
          <p className="text-[10px] text-text-muted">upcoming</p>
        ) : isPredicted ? (
          <p className="text-[10px] text-text-muted">predicted · unpaid</p>
        ) : (
          <p className="text-[10px] text-income">paid</p>
        )}
        {!isUpcoming && shift.actualPay != null && Math.abs(pay - estimated) > 0.01 && (
          <p className="text-[10px] text-text-muted">est. {formatCurrency(estimated)}</p>
        )}
      </div>
      <div className="flex gap-1 shrink-0">
        {isUpcoming && (
          <button
            type="button"
            onClick={() => onComplete(shift.id)}
            className="p-2 rounded-lg bg-income/10 text-income hover:bg-income/20 border border-income/30"
            title="Mark complete"
          >
            <Check size={14} />
          </button>
        )}
        {isPredicted && (
          <button
            type="button"
            onClick={() => onMarkPaid(shift.id)}
            className="p-2 rounded-lg bg-dark-surface text-text-muted hover:text-income border border-dark-border hover:border-income/40"
            title="Mark as paid (moves to actual money)"
          >
            <Banknote size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={() => onDelete(shift.id)}
          className="p-2 rounded-lg hover:bg-dark-surface text-text-muted hover:text-neon-red"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </li>
  )
}

export default function Work() {
  const { state, dispatch } = useApp()
  const jobs = state.settings.incomeJobs

  const [jobFilter, setJobFilter] = useState('all')
  const [mode, setMode] = useState('schedule')
  const [jobId, setJobId] = useState(jobs[0]?.id || '')
  const [date, setDate] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const [hoursPart, setHoursPart] = useState('')
  const [minutesPart, setMinutesPart] = useState('')
  const [actualPay, setActualPay] = useState('')
  const [note, setNote] = useState('')
  const [durationMode, setDurationMode] = useState('clock')
  const [grilledHoursInput, setGrilledHoursInput] = useState('')
  const [timeSegments, setTimeSegments] = useState(() => [createTimeSegment('Job 1')])

  const selectedJob = jobs.find((j) => j.id === jobId)
  const isGrilled = isHundredthsJob(selectedJob)

  const previewHours = useMemo(() => {
    if (durationMode === 'manual' && isGrilled) {
      return hundredthsInputToStandard(grilledHoursInput)
    }
    return hoursFromParts(hoursPart, minutesPart)
  }, [durationMode, isGrilled, grilledHoursInput, hoursPart, minutesPart])

  const previewPay = previewHours != null && selectedJob
    ? calcShiftPay(selectedJob, previewHours)
    : null

  function updateJobRate(rate) {
    const next = Number(rate)
    if (!Number.isFinite(next) || next < 0) return
    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        incomeJobs: jobs.map((j) => (j.id === jobId ? { ...j, rate: next } : j)),
      },
    })
  }

  useEffect(() => {
    if (durationMode !== 'clock') return
    const result = durationFromSegments(timeSegments)
    if (!result) return
    setHoursPart(String(result.hours))
    setMinutesPart(String(result.minutes))
    if (isGrilled) {
      setGrilledHoursInput(formatHundredthsHours(result.totalHours))
    }
  }, [timeSegments, durationMode, isGrilled])

  useEffect(() => {
    if (durationMode !== 'manual' || !isGrilled) return
    const std = hundredthsInputToStandard(grilledHoursInput)
    if (std == null) return
    const whole = Math.floor(std)
    const mins = Math.round((std - whole) * 60)
    setHoursPart(String(whole))
    setMinutesPart(String(mins))
  }, [grilledHoursInput, durationMode, isGrilled])

  const upcoming = useMemo(
    () => sortShifts(filterShifts(state.workShifts, { jobId: jobFilter, status: 'upcoming' }), 'upcoming'),
    [state.workShifts, jobFilter]
  )

  const completed = useMemo(
    () => sortShifts(filterShifts(state.workShifts, { jobId: jobFilter, status: 'done' }), 'done'),
    [state.workShifts, jobFilter]
  )

  function submit(e) {
    e.preventDefault()
    const job = jobs.find((j) => j.id === jobId)
    let h
    if (durationMode === 'manual' && isHundredthsJob(job)) {
      h = hundredthsInputToStandard(grilledHoursInput)
    } else {
      h = hoursFromParts(hoursPart, minutesPart)
    }
    if (!job || h == null) return

    const payAmount = calcShiftPay(job, h)
    const durationLabel = jobDurationLabel(h, job)
    const parsedActual = actualPay.trim() ? Number(actualPay) : null
    const finalPay = parsedActual != null && parsedActual > 0 ? parsedActual : payAmount
    const segmentsNote = durationMode === 'clock' ? formatSegmentsNote(timeSegments) : ''
    const finalNote = [segmentsNote, note.trim()].filter(Boolean).join(' · ')
    const base = {
      id: generateId(),
      jobId: job.id,
      date,
      hours: h,
      payAmount: finalPay,
      actualPay: parsedActual != null && parsedActual > 0 ? parsedActual : null,
      note: finalNote,
      paid: false,
    }

    if (mode === 'schedule') {
      dispatch({ type: 'ADD_PLANNED_SHIFT', payload: base })
    } else {
      const txId = generateId()
      dispatch({
        type: 'ADD_WORK_SHIFT',
        payload: {
          ...base,
          transaction: {
            id: txId,
            type: 'income',
            amount: finalPay,
            category: 'income',
            date,
            note: `${job.name} shift — ${durationLabel}`,
            predicted: true,
          },
        },
      })
    }

    setHoursPart('')
    setMinutesPart('')
    setActualPay('')
    setGrilledHoursInput('')
    setTimeSegments([createTimeSegment('Job 1')])
    setNote('')
  }

  function applyCalculatedTime(h, m) {
    setHoursPart(String(h))
    setMinutesPart(String(m))
  }

  function completeShift(id) {
    dispatch({ type: 'COMPLETE_WORK_SHIFT', payload: { id } })
  }

  function markPaid(id) {
    dispatch({ type: 'MARK_SHIFT_PAID', payload: id })
  }

  function deleteShift(id) {
    if (confirm('Delete this shift?')) {
      dispatch({ type: 'DELETE_WORK_SHIFT', payload: id })
    }
  }

  const filters = [{ id: 'all', name: 'All jobs' }, ...jobs]

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Work</h1>
        <p className="text-sm text-text-muted mt-0.5">
          Schedule upcoming shifts & track completed ones for Cleaning & Grilled
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {jobs.map((job) => {
          const stats = jobShiftStats(state.workShifts, job.id, jobs)
          return (
            <div key={job.id} className="card">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: JOB_COLORS[job.id] }}
                />
                <h2 className="font-semibold text-text-primary">{job.name}</h2>
                <span className="text-xs text-text-muted ml-auto">${job.rate}/hr</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-[10px] text-text-muted uppercase">Upcoming</p>
                  <p className="text-warning font-medium">{stats.upcomingCount} shifts</p>
                  <p className="text-xs text-text-muted">{formatShiftDuration(stats.upcomingHours)} · ~{formatCurrency(stats.upcomingPay)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-muted uppercase">Completed</p>
                  <p className="text-text-muted font-medium">{stats.doneCount} shifts</p>
                  <p className="text-xs text-text-muted">{formatShiftDuration(stats.doneHours)}</p>
                  <p className="text-xs text-text-muted mt-0.5">~{formatCurrency(stats.donePay)} predicted</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <div className="flex gap-1 p-1 bg-dark-surface rounded-lg mb-4 w-fit">
          <button
            type="button"
            onClick={() => setMode('schedule')}
            className={`text-xs px-3 py-2 rounded-md flex items-center gap-1.5 ${
              mode === 'schedule' ? 'bg-accent/10 text-accent' : 'text-text-muted'
            }`}
          >
            <CalendarPlus size={14} /> Schedule upcoming
          </button>
          <button
            type="button"
            onClick={() => setMode('log')}
            className={`text-xs px-3 py-2 rounded-md flex items-center gap-1.5 ${
              mode === 'log' ? 'bg-accent/10 text-accent' : 'text-text-muted'
            }`}
          >
            <Briefcase size={14} /> Log completed
          </button>
        </div>

        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-2">
          <select className="neon-input" value={jobId} onChange={(e) => setJobId(e.target.value)}>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.name} (${j.rate}/hr)</option>
            ))}
          </select>
          <div>
            <input
              type="number"
              className="neon-input font-mono"
              value={selectedJob?.rate ?? ''}
              onChange={(e) => updateJobRate(e.target.value)}
              step="0.01"
              min="0"
              title="Hourly rate"
            />
            <p className="text-[10px] text-text-muted mt-1">Hourly rate (AUD)</p>
          </div>
          <input type="date" className="neon-input sm:col-span-2" value={date} onChange={(e) => setDate(e.target.value)} />

          {isGrilled && (
            <div className="sm:col-span-2 text-xs rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-text-secondary">
              <p className="font-medium text-warning mb-0.5">Grilled / Chips Basic hours</p>
              <p>
                Payslip uses decimals like <span className="font-mono text-text-primary">4.50</span> ={' '}
                <span className="text-text-primary">4h 30m</span> (not 4h 50m).
                Rate is <span className="font-mono text-text-primary">${selectedJob?.rate}/hr</span>
                {' '}→ 4.50 × {selectedJob?.rate} ={' '}
                <span className="font-mono text-income">${(4.5 * (selectedJob?.rate || 0)).toFixed(2)}</span>
              </p>
            </div>
          )}

          <div className="flex gap-1 p-1 bg-dark-surface rounded-lg sm:col-span-2 w-fit">
            <button
              type="button"
              onClick={() => setDurationMode('clock')}
              className={`text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5 ${
                durationMode === 'clock' ? 'bg-accent/10 text-accent' : 'text-text-muted'
              }`}
            >
              <Clock size={12} /> Calculate from times
            </button>
            <button
              type="button"
              onClick={() => setDurationMode('manual')}
              className={`text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5 ${
                durationMode === 'manual' ? 'bg-accent/10 text-accent' : 'text-text-muted'
              }`}
            >
              <Edit3 size={12} /> Enter manually
            </button>
          </div>

          {durationMode === 'clock' ? (
            <ShiftTimeCalculator
              segments={timeSegments}
              onSegmentsChange={setTimeSegments}
              onApply={applyCalculatedTime}
              job={selectedJob}
            />
          ) : null}

          {durationMode === 'manual' && isGrilled ? (
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-text-muted mb-1">
                Grilled hours (payroll format)
              </label>
              <input
                type="text"
                inputMode="decimal"
                className="neon-input font-mono"
                placeholder="e.g. 4.50"
                value={grilledHoursInput}
                onChange={(e) => setGrilledHoursInput(e.target.value)}
              />
              <p className="text-[11px] text-text-muted mt-1">
                4.50 = 4 hours + 50 hundredths of an hour (= 4h 30m). Not 50 minutes.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:col-span-2">
              <input
                type="number"
                className="neon-input"
                placeholder="Hours"
                value={hoursPart}
                onChange={(e) => setHoursPart(e.target.value)}
                min="0"
              />
              <input
                type="number"
                className="neon-input"
                placeholder="Minutes"
                value={minutesPart}
                onChange={(e) => setMinutesPart(e.target.value)}
                min="0"
                max="59"
              />
            </div>
          )}
          <p className="text-[11px] text-text-muted sm:col-span-2 -mt-1">
            {durationMode === 'clock'
              ? 'Add each job’s start/finish — gaps between jobs (transport) are ignored.'
              : isGrilled
                ? 'Enter hours like on your Grilled payslip, or use the clock calculator above.'
                : 'Any duration works — e.g. 0h 45m or 3h 20m'}
          </p>
          {mode === 'log' && (
            <input
              type="number"
              className="neon-input sm:col-span-2"
              placeholder="Actual pay received (optional — use if different from rate × time)"
              value={actualPay}
              onChange={(e) => setActualPay(e.target.value)}
              min="0"
              step="0.01"
            />
          )}

          {previewHours != null && previewPay != null && (
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-income/5 border border-income/25">
              <p className="text-sm text-text-secondary">
                {formatJobHours(previewHours, selectedJob)}
                <span className="text-text-muted mx-1.5">×</span>
                <span className="font-mono">${selectedJob.rate}/hr</span>
              </p>
              <p className="text-sm font-mono font-semibold text-income">
                = {formatCurrency(previewPay)}
                {actualPay.trim() && Number(actualPay) > 0 && Math.abs(Number(actualPay) - previewPay) > 0.01 && (
                  <span className="text-warning ml-2 text-xs font-normal">
                    (actual {formatCurrency(Number(actualPay))} will be used)
                  </span>
                )}
              </p>
            </div>
          )}

          <input
            className="neon-input"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit" className="neon-btn neon-btn-primary justify-center sm:col-span-2">
            <Plus size={16} />
            {mode === 'schedule' ? 'Add upcoming shift' : 'Log completed shift'}
          </button>
        </form>
        {mode === 'log' && (
          <p className="text-xs text-text-muted mt-2">
            Logged as <span className="text-text-secondary">predicted</span> until you mark the shift paid — then it counts as actual green money.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setJobFilter(f.id)}
            className={`text-xs px-3 py-1.5 rounded-lg border capitalize ${
              jobFilter === f.id
                ? 'border-accent text-accent bg-accent/10'
                : 'border-dark-border text-text-muted hover:text-text-primary'
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-1">Upcoming shifts</h2>
          <p className="text-xs text-text-muted mb-3">{upcoming.length} scheduled</p>
          {upcoming.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No upcoming shifts. Schedule one above.</p>
          ) : (
            <ul>
              {upcoming.map((s) => (
                <ShiftRow
                  key={s.id}
                  shift={s}
                  job={jobs.find((j) => j.id === s.jobId)}
                  isUpcoming
                  onComplete={completeShift}
                  onMarkPaid={markPaid}
                  onDelete={deleteShift}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-text-primary mb-1">Completed shifts</h2>
          <p className="text-xs text-text-muted mb-3">{completed.length} logged</p>
          {completed.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No completed shifts yet.</p>
          ) : (
            <ul>
              {completed.map((s) => (
                <ShiftRow
                  key={s.id}
                  shift={s}
                  job={jobs.find((j) => j.id === s.jobId)}
                  onComplete={completeShift}
                  onMarkPaid={markPaid}
                  onDelete={deleteShift}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
