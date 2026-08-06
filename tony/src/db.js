import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from './config.js'

fs.mkdirSync(config.dataDir, { recursive: true })

const dbPath = path.join(config.dataDir, 'tony.db')
export const db = new DatabaseSync(dbPath)

db.exec(`
  CREATE TABLE IF NOT EXISTS memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    importance REAL DEFAULT 5,
    source TEXT DEFAULT 'system',
    created_at TEXT NOT NULL,
    last_reinforced TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel TEXT NOT NULL,
    direction TEXT NOT NULL,
    type TEXT,
    body TEXT NOT NULL,
    meta TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS session (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS insight_sent (
    dedupe_key TEXT PRIMARY KEY,
    sent_at TEXT NOT NULL
  );
`)

export function nowIso() {
  return new Date().toISOString()
}

export function getSession(key, fallback = null) {
  const row = db.prepare('SELECT value FROM session WHERE key = ?').get(key)
  if (!row) return fallback
  try {
    return JSON.parse(row.value)
  } catch {
    return row.value
  }
}

export function setSession(key, value) {
  db.prepare(
    'INSERT INTO session (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, JSON.stringify(value))
}

export function addMemory({ kind, text, importance = 5, source = 'system' }) {
  const t = nowIso()
  const existing = db
    .prepare('SELECT id FROM memories WHERE kind = ? AND text = ? LIMIT 1')
    .get(kind, text)
  if (existing) {
    const row = db.prepare('SELECT importance FROM memories WHERE id = ?').get(existing.id)
    const nextImp = Math.max(row?.importance ?? 0, importance)
    db.prepare('UPDATE memories SET last_reinforced = ?, importance = ? WHERE id = ?').run(
      t,
      nextImp,
      existing.id
    )
    return existing.id
  }
  const info = db
    .prepare(
      'INSERT INTO memories (kind, text, importance, source, created_at, last_reinforced) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(kind, text, importance, source, t, t)
  return Number(info.lastInsertRowid)
}

export function listMemories(limit = 40) {
  return db
    .prepare('SELECT * FROM memories ORDER BY importance DESC, last_reinforced DESC LIMIT ?')
    .all(limit)
}

export function addOutboxMessage({ channel = 'local', direction = 'out', type, body, meta = null }) {
  const t = nowIso()
  db.prepare(
    'INSERT INTO messages (channel, direction, type, body, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(channel, direction, type || null, body, meta ? JSON.stringify(meta) : null, t)
}

export function listOutbox(limit = 30) {
  return db
    .prepare('SELECT * FROM messages ORDER BY id DESC LIMIT ?')
    .all(limit)
    .map((m) => ({
      ...m,
      meta: m.meta ? JSON.parse(m.meta) : null,
    }))
}

export function wasInsightSent(dedupeKey) {
  return !!db.prepare('SELECT 1 FROM insight_sent WHERE dedupe_key = ?').get(dedupeKey)
}

export function markInsightSent(dedupeKey) {
  db.prepare(
    'INSERT INTO insight_sent (dedupe_key, sent_at) VALUES (?, ?) ON CONFLICT(dedupe_key) DO UPDATE SET sent_at = excluded.sent_at'
  ).run(dedupeKey, nowIso())
}

export function countProactiveToday() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const row = db
    .prepare(
      `SELECT COUNT(*) AS c FROM messages
       WHERE direction = 'out' AND created_at >= ? AND type IN ('insight','task','warning','brief')`
    )
    .get(start.toISOString())
  return row?.c || 0
}
