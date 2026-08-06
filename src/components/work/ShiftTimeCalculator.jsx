import { Clock, Plus, Trash2 } from 'lucide-react'
import {
  durationFromClockTimes,
  durationFromSegments,
  formatShiftDuration,
  formatClockRange,
  createTimeSegment,
  isHundredthsJob,
  formatHundredthsHours,
  formatJobHours,
} from '../../utils/workShifts'

export default function ShiftTimeCalculator({
  segments,
  onSegmentsChange,
  onApply,
  job,
}) {
  const jobRate = job?.rate
  const grilled = isHundredthsJob(job)
  const total = durationFromSegments(segments)
  const estimatedPay = total && jobRate
    ? Math.round(total.totalHours * jobRate * 100) / 100
    : null

  function formatDuration(hours) {
    return grilled ? formatJobHours(hours, job) : formatShiftDuration(hours)
  }

  function updateSegment(id, patch) {
    onSegmentsChange(segments.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function addSegment() {
    onSegmentsChange([...segments, createTimeSegment(`Job ${segments.length + 1}`)])
  }

  function removeSegment(id) {
    if (segments.length <= 1) return
    onSegmentsChange(segments.filter((s) => s.id !== id))
  }

  return (
    <div className="p-3 rounded-lg bg-dark-surface border border-dark-border sm:col-span-2">
      <div className="flex items-center gap-2 mb-1">
        <Clock size={14} className="text-accent" />
        <p className="text-sm font-medium text-text-primary">Time calculator</p>
      </div>
      <p className="text-[11px] text-text-muted mb-3">
        Add each job separately — travel between jobs is not counted
        {grilled && (
          <span className="block mt-1 text-warning">
            Grilled format: 4.50 = 4h 30m (decimal is hundredths of an hour, not minutes)
          </span>
        )}
      </p>

      <div className="space-y-3">
        {segments.map((seg, index) => {
          const single = durationFromClockTimes(seg.startTime, seg.endTime)
          return (
            <div key={seg.id} className="p-2.5 rounded-lg border border-dark-border bg-dark-card">
              <div className="flex items-center justify-between mb-2">
                <input
                  type="text"
                  className="neon-input !py-1 text-xs flex-1 mr-2"
                  placeholder={`Job ${index + 1} (optional label)`}
                  value={seg.label}
                  onChange={(e) => updateSegment(seg.id, { label: e.target.value })}
                />
                {segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSegment(seg.id)}
                    className="p-1.5 rounded-md text-text-muted hover:text-neon-red"
                    title="Remove job"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-text-muted mb-1">Started</label>
                  <input
                    type="time"
                    className="neon-input"
                    value={seg.startTime}
                    onChange={(e) => updateSegment(seg.id, { startTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-text-muted mb-1">Finished</label>
                  <input
                    type="time"
                    className="neon-input"
                    value={seg.endTime}
                    onChange={(e) => updateSegment(seg.id, { endTime: e.target.value })}
                  />
                </div>
              </div>
              {single && (
                <p className="text-[11px] text-text-muted mt-2">
                  {formatClockRange(seg.startTime, seg.endTime)} = {formatDuration(single.totalHours)}
                  {grilled && (
                    <span className="ml-1 text-warning">→ {formatHundredthsHours(single.totalHours)} on payslip</span>
                  )}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={addSegment}
        className="neon-btn neon-btn-ghost w-full justify-center text-xs mt-3 py-2"
      >
        <Plus size={14} /> Add another job
      </button>

      {total ? (
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-dark-border">
          <div className="text-sm">
            <span className="text-text-muted">Total worked</span>
            <span className="text-text-muted mx-2">=</span>
            <span className="font-semibold text-accent">{formatDuration(total.totalHours)}</span>
            {grilled && (
              <span className="text-warning ml-2 font-mono">{formatHundredthsHours(total.totalHours)} hrs</span>
            )}
            {estimatedPay != null && (
              <span className="text-text-muted ml-2">(~${estimatedPay.toFixed(2)})</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onApply(total.hours, total.minutes)}
            className="neon-btn neon-btn-ghost text-xs py-1.5"
          >
            Use this time
          </button>
        </div>
      ) : (
        <p className="text-xs text-text-muted mt-3">Enter times for at least one job.</p>
      )}
    </div>
  )
}
