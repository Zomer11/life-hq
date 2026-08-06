import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  buildMonthGrid,
  getDaySummary,
  MARKER_COLORS,
  MONTH_NAMES,
  WEEKDAYS,
} from '../../utils/calendar'

export default function MonthGrid({ year, month, selectedDate, onSelectDate, onPrevMonth, onNextMonth, onToday, state }) {
  const cells = buildMonthGrid(year, month)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <button type="button" onClick={onPrevMonth} className="p-2 rounded-lg hover:bg-dark-surface text-text-muted hover:text-accent">
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h2 className="font-semibold text-text-primary">{MONTH_NAMES[month]} {year}</h2>
          <button type="button" onClick={onToday} className="text-xs text-accent hover:underline mt-0.5">
            Today
          </button>
        </div>
        <button type="button" onClick={onNextMonth} className="p-2 rounded-lg hover:bg-dark-surface text-text-muted hover:text-accent">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-[10px] font-medium text-text-muted py-1 uppercase tracking-wide">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const summary = getDaySummary(state, cell.dateStr)
          const selected = selectedDate === cell.dateStr
          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => onSelectDate(cell.dateStr)}
              className={`min-h-[52px] sm:min-h-[64px] p-1.5 rounded-lg border text-left transition-all ${
                selected
                  ? 'border-accent bg-accent/10 ring-1 ring-accent/30'
                  : cell.isToday
                    ? 'border-accent/40 bg-accent/5'
                    : 'border-dark-border hover:border-dark-border hover:bg-dark-card-hover'
              } ${!cell.isCurrentMonth ? 'opacity-40' : ''}`}
            >
              <span className={`text-xs font-medium block mb-1 ${
                cell.isToday ? 'text-accent' : 'text-text-primary'
              }`}>
                {cell.date.getDate()}
              </span>
              <div className="flex flex-wrap gap-0.5">
                {summary.markers.slice(0, 4).map((m) => (
                  <span
                    key={m}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: MARKER_COLORS[m] }}
                  />
                ))}
                {summary.markers.length > 4 && (
                  <span className="text-[8px] text-text-muted">+</span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-dark-border text-[10px] text-text-muted">
        {Object.entries(MARKER_COLORS).map(([key, color]) => (
          <span key={key} className="flex items-center gap-1 capitalize">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            {key}
          </span>
        ))}
      </div>
    </div>
  )
}
