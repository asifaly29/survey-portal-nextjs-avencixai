import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const isAuthRoute = path.startsWith('/login');
  const isAdminRoute = path.startsWith('/admin');
  const isAgentRoute = path.startsWith('/agent');

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET || 'avencix-fallback-secret-2026',
  });

  // Redirect unauthenticated users to login if accessing admin or agent paths
  if (!token && (isAdminRoute || isAgentRoute)) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('callbackUrl', path);
    return NextResponse.redirect(loginUrl);
  }

  // If logged in and account is disabled
  if (token && token.status === 'disabled') {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('error', 'Disabled');
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated user away from login page to their respective portal
  if (token && isAuthRoute) {
    if (token.role === 'admin') {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.redirect(new URL('/agent', req.url));
  }

  // Gate admin routes
  if (isAdminRoute && token?.role !== 'admin') {
    return NextResponse.redirect(new URL('/agent', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/agent/:path*', '/login'],
};
