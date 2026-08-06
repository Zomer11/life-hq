/**
 * Life HQ — single config source.
 * All secrets go in .env.local (never commit that file).
 */

const PLACEHOLDERS = new Set([
  '',
  'your-anon-key',
  'your-project',
  'https://your-project.supabase.co',
])

function clean(value) {
  if (value == null) return ''
  return String(value).trim()
}

function isPlaceholder(value) {
  const v = clean(value)
  if (!v) return true
  if (PLACEHOLDERS.has(v)) return true
  if (v.includes('your-project') || v.includes('your-anon-key')) return true
  if (v.includes('YOUR_PROJECT_REF') || v.includes('PASTE_YOUR')) return true
  return false
}

function validateSupabaseUrl(url) {
  if (isPlaceholder(url)) return { ok: false, error: 'VITE_SUPABASE_URL is missing or still a placeholder' }
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'VITE_SUPABASE_URL must start with https://' }
    }
    if (!parsed.hostname.endsWith('.supabase.co')) {
      return { ok: false, error: 'VITE_SUPABASE_URL must be your *.supabase.co project URL' }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'VITE_SUPABASE_URL is not a valid URL' }
  }
}

function validateAnonKey(key) {
  if (isPlaceholder(key)) return { ok: false, error: 'VITE_SUPABASE_ANON_KEY is missing or still a placeholder' }
  if (key.length < 100) {
    return { ok: false, error: 'VITE_SUPABASE_ANON_KEY looks too short — copy the full anon public key from Supabase' }
  }
  if (!key.startsWith('eyJ')) {
    return { ok: false, error: 'VITE_SUPABASE_ANON_KEY should start with eyJ (JWT format)' }
  }
  return { ok: true }
}

const supabaseUrl = clean(import.meta.env.VITE_SUPABASE_URL)
const supabaseAnonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)

const urlCheck = validateSupabaseUrl(supabaseUrl)
const keyCheck = validateAnonKey(supabaseAnonKey)

export const env = {
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: urlCheck.ok && keyCheck.ok,
  validationErrors: [urlCheck, keyCheck].filter((c) => !c.ok).map((c) => c.error),
  appName: clean(import.meta.env.VITE_APP_NAME) || 'Life HQ',
  appUrl: clean(import.meta.env.VITE_APP_URL) || '',
  tonyUrl: clean(import.meta.env.VITE_TONY_URL) || 'http://127.0.0.1:8787',
}

if (import.meta.env.DEV && env.validationErrors.length > 0 && !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey)) {
  console.warn('[Life HQ] Config issues:', env.validationErrors)
}

if (import.meta.env.DEV && isPlaceholder(supabaseUrl) && isPlaceholder(supabaseAnonKey)) {
  console.info('[Life HQ] Running offline — fill in .env.local to enable Supabase sync.')
}
