import { createClient } from '@supabase/supabase-js'
import { env } from './env'

export const isSupabaseConfigured = env.isSupabaseConfigured

export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey)
  : null
