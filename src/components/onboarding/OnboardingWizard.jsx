import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

const STEPS = ['Welcome', 'Jobs', 'Sleep', 'Screen cap', 'Done']

export default function OnboardingWizard() {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [jobs, setJobs] = useState(state.settings.incomeJobs)
  const [bedtime, setBedtime] = useState(state.profile.bedtimeTarget)
  const [screenCap, setScreenCap] = useState(state.profile.screenCapMinutes)
  const [name, setName] = useState(state.profile.displayName)

  function finish() {
    dispatch({
      type: 'SET_PROFILE',
      payload: { displayName: name, bedtimeTarget: bedtime, screenCapMinutes: screenCap, onboardingComplete: true },
    })
    dispatch({ type: 'SET_SETTINGS', payload: { incomeJobs: jobs } })
    navigate('/')
  }

  if (state.profile.onboardingComplete) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <p className="text-xs text-text-muted mb-1">Step {step + 1} of {STEPS.length}</p>
        <h2 className="text-xl font-bold text-text-primary mb-4">{STEPS[step]}</h2>

        {step === 0 && (
          <div>
            <p className="text-sm text-text-secondary mb-3">Welcome to Life HQ. Let's set up your profile.</p>
            <input className="neon-input w-full" placeholder="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            {jobs.map((job, i) => (
              <div key={job.id} className="grid grid-cols-3 gap-2">
                <span className="text-sm text-text-primary col-span-3">{job.name}</span>
                <input type="number" className="neon-input" placeholder="Rate" value={job.rate} onChange={(e) => {
                  const next = [...jobs]; next[i] = { ...job, rate: Number(e.target.value) }; setJobs(next)
                }} />
                <input type="number" className="neon-input col-span-2" placeholder="Hours/week" value={job.hours} onChange={(e) => {
                  const next = [...jobs]; next[i] = { ...job, hours: Number(e.target.value) }; setJobs(next)
                }} />
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div>
            <label className="text-sm text-text-secondary">Target bedtime</label>
            <input type="time" className="neon-input w-full mt-1" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
          </div>
        )}

        {step === 3 && (
          <div>
            <label className="text-sm text-text-secondary">Daily screen cap (minutes)</label>
            <input type="number" className="neon-input w-full mt-1" value={screenCap} onChange={(e) => setScreenCap(Number(e.target.value))} />
          </div>
        )}

        {step === 4 && (
          <p className="text-sm text-text-secondary">You're all set. Start logging your life and earning XP!</p>
        )}

        <div className="flex gap-2 mt-6">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="neon-btn neon-btn-ghost flex-1 justify-center">Back</button>
          )}
          {step < STEPS.length - 1 ? (
            <button onClick={() => setStep(step + 1)} className="neon-btn neon-btn-primary flex-1 justify-center">Next</button>
          ) : (
            <button onClick={finish} className="neon-btn neon-btn-primary flex-1 justify-center">Start</button>
          )}
        </div>
      </div>
    </div>
  )
}
