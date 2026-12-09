// Required environment variables, asserted when first read so a missing one fails loudly
// with its name instead of surfacing as `undefined` somewhere downstream.
// Each read is a literal `process.env.NAME` so Next.js can inline NEXT_PUBLIC_* vars in client code.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Set it in .env.local or in the Vercel project settings.`)
  }
  return value
}

/** Public values (safe in client code). Present at build time. */
export function publicEnv() {
  return {
    supabaseUrl: required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey: required('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    siteUrl: required('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL),
    turnstileSiteKey: required('NEXT_PUBLIC_TURNSTILE_SITE_KEY', process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
  }
}

/** Server-only secrets. Only call from server code; asserted at first use, not at build. */
export function serverEnv() {
  return {
    supabaseServiceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY),
    turnstileSecretKey: required('TURNSTILE_SECRET_KEY', process.env.TURNSTILE_SECRET_KEY),
  }
}
