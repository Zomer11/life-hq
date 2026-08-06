const TONY_URL = (import.meta.env.VITE_TONY_URL || 'http://127.0.0.1:8787').replace(/\/$/, '')

async function tonyFetch(path, options = {}) {
  const res = await fetch(`${TONY_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `TONY ${res.status}`)
  }
  return data
}

export function getTonyUrl() {
  return TONY_URL
}

export async function pushSnapshot(state) {
  try {
    const { ui, ...rest } = state
    await tonyFetch('/snapshot', {
      method: 'POST',
      body: JSON.stringify(rest),
    })
    return true
  } catch {
    return false
  }
}

export async function fetchTonyHealth() {
  return tonyFetch('/health')
}

export async function fetchTonyBoard() {
  return tonyFetch('/board')
}

export async function fetchTonyNews(q) {
  const qs = q ? `?q=${encodeURIComponent(q)}` : ''
  return tonyFetch(`/news${qs}`)
}

export async function fetchTonyOutbox(limit = 20) {
  return tonyFetch(`/outbox?limit=${limit}`)
}

export async function chatTony(message) {
  return tonyFetch('/chat', {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}

export async function ackTonyTask() {
  return tonyFetch('/ack', { method: 'POST', body: '{}' })
}

export async function forceTonyTick() {
  return tonyFetch('/tick', { method: 'POST', body: JSON.stringify({ force: true }) })
}
