/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly SUPABASE_URL: string
  readonly SUPABASE_API_KEY: string
  readonly GOOGLE_GEN_AI_KEY: string
  // more env variables...
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}