import { useState } from 'react'
import { Plus, Trash2, Play, Square } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { generateId } from '../utils/helpers'
import { formatTime12h } from '../utils/workShifts'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const TABS = ['Timetable', 'Exams', 'Grades', 'Study']

export default function School() {
  const { state, dispatch } = useApp()
  const [tab, setTab] = useState('Timetable')
  const [studySubject, setStudySubject] = useState('')
  const activeStudy = state.studySessions.find((s) => s.startedAt && !s.endedAt)

  const [blockForm, setBlockForm] = useState({ dayOfWeek: 0, startTime: '09:00', endTime: '10:00', subject: '', location: '' })
  const [examForm, setExamForm] = useState({ subject: '', name: '', examDate: '' })
  const [gradeForm, setGradeForm] = useState({ subject: '', assessmentName: '', score: '', date: new Date().toISOString().split('T')[0] })

  function daysUntil(dateStr) {
    const diff = new Date(dateStr) - new Date()
    return Math.ceil(diff / 86400000)
  }

  function startStudy() {
    if (!studySubject.trim() || activeStudy) return
    dispatch({
      type: 'START_STUDY',
      payload: { id: generateId(), subject: studySubject.trim(), startedAt: new Date().toISOString(), endedAt: null, durationMin: null },
    })
  }

  function stopStudy() {
    if (!activeStudy) return
    const endedAt = new Date().toISOString()
    const durationMin = Math.round((new Date(endedAt) - new Date(activeStudy.startedAt)) / 60000)
    dispatch({ type: 'END_STUDY', payload: { id: activeStudy.id, endedAt, durationMin } })
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">School</h1>
        <p className="text-sm text-text-muted mt-0.5">Timetable, exams, grades & study</p>
      </div>

      <div className="flex gap-1 p-1 bg-dark-surface rounded-lg">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-xs py-2 rounded-md transition-colors ${
              tab === t ? 'bg-accent/10 text-accent' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Timetable' && (
        <div className="space-y-4">
          <div className="card">
            <h2 className="font-semibold text-text-primary mb-3">Add block</h2>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <select className="neon-input" value={blockForm.dayOfWeek} onChange={(e) => setBlockForm({ ...blockForm, dayOfWeek: Number(e.target.value) })}>
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
              <input className="neon-input" placeholder="Subject" value={blockForm.subject} onChange={(e) => setBlockForm({ ...blockForm, subject: e.target.value })} />
              <input type="time" className="neon-input" value={blockForm.startTime} onChange={(e) => setBlockForm({ ...blockForm, startTime: e.target.value })} />
              <input type="time" className="neon-input" value={blockForm.endTime} onChange={(e) => setBlockForm({ ...blockForm, endTime: e.target.value })} />
            </div>
            <button
              onClick={() => {
                if (!blockForm.subject) return
                dispatch({ type: 'ADD_TIMETABLE_BLOCK', payload: { id: generateId(), ...blockForm } })
                setBlockForm({ ...blockForm, subject: '' })
              }}
              className="neon-btn neon-btn-primary w-full justify-center"
            >
              <Plus size={16} /> Add
            </button>
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-muted text-left">
                  <th className="pb-2">Day</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.timetableBlocks.map((b) => (
                  <tr key={b.id} className="border-t border-dark-border">
                    <td className="py-2 text-text-secondary">{DAYS[b.dayOfWeek]}</td>
                    <td className="text-text-primary">
                      {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                    </td>
                    <td className="text-text-primary">{b.subject}</td>
                    <td>
                      <button onClick={() => dispatch({ type: 'DELETE_TIMETABLE_BLOCK', payload: b.id })} className="text-text-muted hover:text-neon-red">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Exams' && (
        <div className="space-y-4">
          <div className="card">
            <div className="grid gap-2 mb-3">
              <input className="neon-input" placeholder="Subject" value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} />
              <input className="neon-input" placeholder="Exam name" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} />
              <input type="date" className="neon-input" value={examForm.examDate} onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })} />
            </div>
            <button
              onClick={() => {
                if (!examForm.subject || !examForm.examDate) return
                dispatch({ type: 'ADD_EXAM', payload: { id: generateId(), ...examForm } })
                setExamForm({ subject: '', name: '', examDate: '' })
              }}
              className="neon-btn neon-btn-primary w-full justify-center"
            >
              <Plus size={16} /> Add exam
            </button>
          </div>
          <div className="space-y-2">
            {[...state.exams].sort((a, b) => new Date(a.examDate) - new Date(b.examDate)).map((e) => {
              const days = daysUntil(e.examDate)
              return (
                <div key={e.id} className="card flex justify-between items-center py-3">
                  <div>
                    <p className="font-medium text-text-primary">{e.name || e.subject}</p>
                    <p className="text-xs text-text-muted">{e.subject} · {e.examDate}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${days <= 7 ? 'text-warning' : 'text-accent'}`}>{days}d</p>
                    <button onClick={() => dispatch({ type: 'DELETE_EXAM', payload: e.id })} className="text-xs text-text-muted hover:text-neon-red">Remove</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'Grades' && (
        <div className="space-y-4">
          <div className="card">
            <div className="grid gap-2 mb-3">
              <input className="neon-input" placeholder="Subject" value={gradeForm.subject} onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })} />
              <input className="neon-input" placeholder="Assessment" value={gradeForm.assessmentName} onChange={(e) => setGradeForm({ ...gradeForm, assessmentName: e.target.value })} />
              <input className="neon-input" placeholder="Score (e.g. 85% or B)" value={gradeForm.score} onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })} />
            </div>
            <button
              onClick={() => {
                if (!gradeForm.subject || !gradeForm.score) return
                dispatch({ type: 'ADD_GRADE', payload: { id: generateId(), ...gradeForm } })
                setGradeForm({ subject: '', assessmentName: '', score: '', date: new Date().toISOString().split('T')[0] })
              }}
              className="neon-btn neon-btn-primary w-full justify-center"
            >
              <Plus size={16} /> Log grade
            </button>
          </div>
          <ul className="space-y-2">
            {state.grades.map((g) => (
              <li key={g.id} className="card flex justify-between py-3">
                <div>
                  <p className="text-text-primary font-medium">{g.assessmentName || g.subject}</p>
                  <p className="text-xs text-text-muted">{g.subject}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-accent">{g.score}</span>
                  <button onClick={() => dispatch({ type: 'DELETE_GRADE', payload: g.id })} className="text-text-muted hover:text-neon-red"><Trash2 size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Study' && (
        <div className="card">
          <h2 className="font-semibold text-text-primary mb-3">Study timer</h2>
          <input
            className="neon-input w-full mb-3"
            placeholder="Subject"
            value={studySubject}
            onChange={(e) => setStudySubject(e.target.value)}
            disabled={!!activeStudy}
          />
          {activeStudy ? (
            <div className="text-center">
              <p className="text-sm text-text-muted mb-2">Studying {activeStudy.subject}...</p>
              <button onClick={stopStudy} className="neon-btn neon-btn-danger w-full justify-center py-3">
                <Square size={18} /> Stop
              </button>
            </div>
          ) : (
            <button onClick={startStudy} className="neon-btn neon-btn-primary w-full justify-center py-3">
              <Play size={18} /> Start study
            </button>
          )}
          <div className="mt-4 space-y-2">
            {state.studySessions.filter((s) => s.durationMin).slice(0, 10).map((s) => (
              <div key={s.id} className="flex justify-between text-sm py-1 border-b border-dark-border">
                <span className="text-text-secondary">{s.subject}</span>
                <span className="text-text-primary">{s.durationMin} min</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
