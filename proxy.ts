import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session-token'

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    if (!['GET','HEAD','OPTIONS'].includes(request.method)) {
      const origin = request.headers.get('origin')
      const expected = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      if ((origin && origin !== expected && origin !== request.nextUrl.origin) || request.headers.get('sec-fetch-site') === 'cross-site') {
        return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 })
      }
    }
    return NextResponse.next()
  }
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/admin')) {
    if (!session) return NextResponse.redirect(new URL('/login', request.url))
    if (session.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  if (pathname.startsWith('/dashboard')) {
    if (!session) return NextResponse.redirect(new URL('/login', request.url))
    if (session.role !== 'client') return NextResponse.redirect(new URL('/admin', request.url))
  }

  return NextResponse.next()
}

export const config = { matcher: ['/admin/:path*', '/dashboard/:path*', '/login', '/api/:path*'] }
