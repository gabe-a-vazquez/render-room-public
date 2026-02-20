import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.SUPABASE_URL
const supabaseApiKey = import.meta.env.SUPABASE_API_KEY

if (!supabaseUrl || !supabaseApiKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseApiKey)