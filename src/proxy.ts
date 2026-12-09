import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicEnv } from '@/lib/env'
import { normalizePlate } from '@/lib/plate'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const match = pathname.match(/^\/plate\/([^/]+)$/)
  if (match) {
    let raw = match[1]
    try {
      raw = decodeURIComponent(raw)
    } catch {
      // keep raw
    }
    const plate = normalizePlate(raw)
    if (plate && plate !== match[1]) {
      const url = request.nextUrl.clone()
      url.pathname = '/plate/' + plate
      return NextResponse.redirect(url, 307)
    }
  }

  let response = NextResponse.next({ request })
  const { supabaseUrl, supabaseAnonKey } = publicEnv()
  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v))
        },
      },
    },
  )
  // Refreshes the session cookie when needed.
  await supabase.auth.getUser()
  return response
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
