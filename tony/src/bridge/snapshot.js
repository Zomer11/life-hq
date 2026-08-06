import fs from 'node:fs'
import path from 'node:path'
import { config } from '../config.js'

const SNAPSHOT_PATH = path.join(config.dataDir, 'last-snapshot.json')

export function saveSnapshot(state) {
  fs.mkdirSync(config.dataDir, { recursive: true })
  const payload = {
    asOf: new Date().toISOString(),
    ...state,
  }
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(payload, null, 2), 'utf8')
  return payload
}

export function loadSnapshot() {
  try {
    const raw = fs.readFileSync(SNAPSHOT_PATH, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}
