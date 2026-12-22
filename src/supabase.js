import { createClient } from '@supabase/supabase-js'
import { createDemoClient } from './demo'
const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
export const demoMode = import.meta.env.VITE_DEMO_MODE === '1' && import.meta.env.DEV
export const configured = Boolean(demoMode || (url && key))
export const supabase = demoMode ? createDemoClient() : configured ? createClient(url, key) : null
