import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    define: {
      'import.meta.env.SUPABASE_URL': JSON.stringify(env.SUPABASE_URL),
      'import.meta.env.SUPABASE_API_KEY': JSON.stringify(env.SUPABASE_API_KEY),
      'import.meta.env.GOOGLE_GEN_AI_KEY': JSON.stringify(env.GOOGLE_GEN_AI_KEY),
      'import.meta.env.API_URL': JSON.stringify(env.API_URL),
    },
  }
})