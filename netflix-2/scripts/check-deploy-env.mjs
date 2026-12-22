if (process.env.VERCEL) {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) {
    console.error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY na Vercel antes de publicar.')
    process.exit(1)
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) || !key.startsWith('sb_publishable_')) {
    console.error('Use a URL do projeto e a chave publicável do Supabase na Vercel.')
    process.exit(1)
  }
}
