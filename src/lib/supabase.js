import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

let supabase = null
let supabaseConfigError = null

if (!supabaseUrl || !supabaseKey) {
  supabaseConfigError =
    'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.'
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseKey)
  } catch (error) {
    supabaseConfigError = `Supabase configuration is invalid: ${error.message}`
  }
}

export { supabase, supabaseConfigError }
export const isSupabaseConfigured = Boolean(supabase)