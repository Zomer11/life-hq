import { useState } from 'react'
import { chatTony } from '../../lib/tony'

export default function ChatDock({ online }) {
  const [input, setInput] = useState('')
  const [log, setLog] = useState([])
  const [busy, setBusy] = useState(false)

  async function send(e) {
    e.preventDefault()
    const message = input.trim()
    if (!message || busy) return
    setInput('')
    setLog((prev) => [...prev, { role: 'you', text: message }])
    if (!online) {
      setLog((prev) => [...prev, { role: 'tony', text: 'TONY offline — run `npm run tony` in the project.' }])
      return
    }
    setBusy(true)
    try {
      const { reply } = await chatTony(message)
      setLog((prev) => [...prev, { role: 'tony', text: reply }])
    } catch (err) {
      setLog((prev) => [...prev, { role: 'tony', text: err.message || 'Chat failed' }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold text-text-primary tracking-wide">CHAT WITH TONY</h2>
      <div className="min-h-[100px] max-h-48 overflow-y-auto space-y-2 text-sm">
        {log.length === 0 && (
          <p className="text-text-muted">Try “status”, “what am I avoiding”, or “insights”.</p>
        )}
        {log.map((m, i) => (
          <p key={i} className={m.role === 'you' ? 'text-accent-muted' : 'text-text-primary'}>
            <span className="text-[10px] uppercase text-text-muted mr-2">{m.role}</span>
            {m.text}
          </p>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Talk to TONY…"
          className="flex-1 bg-dark-surface border border-dark-border rounded-lg px-3 py-2 text-sm text-text-primary outline-none focus:border-accent/40"
        />
        <button type="submit" disabled={busy} className="neon-btn text-xs px-4">
          Send
        </button>
      </form>
    </div>
  )
}
