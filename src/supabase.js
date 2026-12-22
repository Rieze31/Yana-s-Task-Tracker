import { createClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
// Local browser tests never connect to the shared database.
export const demoMode = import.meta.env.VITE_DEMO_MODE === '1'
export const configured = Boolean(!demoMode && url && key)
export const supabase = configured ? createClient(url, key) : null
