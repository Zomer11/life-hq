import { useState } from 'react'
import { useApp, todayStr } from '../context/AppContext'
import MonthGrid from '../components/calendar/MonthGrid'
import DayDetailPanel from '../components/calendar/DayDetailPanel'

export default function CalendarPage() {
  const { state, dispatch } = useApp()
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState(todayStr())

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function goToday() {
    const t = new Date()
    setViewYear(t.getFullYear())
    setViewMonth(t.getMonth())
    setSelectedDate(todayStr())
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Calendar</h1>
        <p className="text-sm text-text-muted mt-0.5">
          Your whole life in one view — tasks, exams, work, mood, sleep & money
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <MonthGrid
            year={viewYear}
            month={viewMonth}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={goPrevMonth}
            onNextMonth={goNextMonth}
            onToday={goToday}
            state={state}
          />
        </div>
        <div className="lg:col-span-2">
          <DayDetailPanel dateStr={selectedDate} state={state} dispatch={dispatch} />
        </div>
      </div>
    </div>
  )
}
