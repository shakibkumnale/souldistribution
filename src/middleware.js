import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const isAdminRoute = pathname.startsWith('/admin');
  const isProtectedMutation =
    (pathname === '/api/artists' ||
      pathname.startsWith('/api/artists/') ||
      pathname === '/api/releases' ||
      pathname.startsWith('/api/releases/')) &&
    request.method !== 'GET' &&
    request.method !== 'HEAD';
  const isAdminApiRoute =
    pathname.startsWith('/api/admin') ||
    pathname === '/api/dashboard/stats' ||
    pathname.startsWith('/api/spotify') ||
    pathname === '/api/analytics/upload' ||
    pathname === '/api/analytics/revenue/upload' ||
    pathname === '/api/analytics/revenue/import' ||
    pathname === '/api/analytics/streamdata' ||
    isProtectedMutation;
  const isAuthPage = pathname === '/login' || pathname === '/unauthorized';

  // Admin routes & admin APIs require a verified admin JWT cookie
  if (isAdminRoute || isAdminApiRoute) {
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      if (isAdminApiRoute) {
        const res = NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
        res.headers.set('X-Robots-Tag', 'noindex, nofollow');
        return res;
      }
      const res = NextResponse.redirect(new URL('/login', request.url));
      res.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return res;
    }

    try {
      const secret =
        process.env.ADMIN_SECRET_TOKEN ||
        (process.env.NODE_ENV === 'production' ? '' : 'dev_only_local_secret');
      if (!secret) {
        throw new Error('Missing ADMIN_SECRET_TOKEN');
      }
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(secret)
      );

      const adminUsername =
        process.env.ADMIN_USERNAME ||
        (process.env.NODE_ENV === 'production' ? '' : 'shakibkumnale');
      if (!adminUsername || !payload || !payload.isAdmin || payload.username !== adminUsername) {
        if (isAdminApiRoute) {
          const res = NextResponse.json(
            { error: 'Admin access required' },
            { status: 403 }
          );
          res.headers.set('X-Robots-Tag', 'noindex, nofollow');
          return res;
        }
        const res = NextResponse.redirect(new URL('/unauthorized', request.url));
        res.headers.set('X-Robots-Tag', 'noindex, nofollow');
        return res;
      }

      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    } catch {
      if (isAdminApiRoute) {
        const res = NextResponse.json(
          { error: 'Invalid or expired authentication token' },
          { status: 401 }
        );
        res.headers.set('X-Robots-Tag', 'noindex, nofollow');
        return res;
      }
      const res = NextResponse.redirect(new URL('/login', request.url));
      res.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return res;
    }
  }

  const response = NextResponse.next();

  if (isAuthPage) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  const isPublicCacheableGetApi =
    (request.method === 'GET' || request.method === 'HEAD') &&
    (pathname === '/api/analytics' ||
      pathname === '/api/artists' ||
      pathname.startsWith('/api/artists/') ||
      pathname === '/api/releases' ||
      pathname.startsWith('/api/releases/'));

  if (pathname.match(/\.(jpe?g|png|gif|svg|webp|avif|ico|woff2?|ttf|eot)$/i)) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (pathname.startsWith('/api/og')) {
    response.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
  } else if (isPublicCacheableGetApi) {
    // Allow route handler to set scoped public s-maxage / no-store headers (e.g. admin session bypass)
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (pathname.startsWith('/api')) {
    response.headers.set('Cache-Control', 'no-store, must-revalidate');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (
    pathname === '/' ||
    pathname === '/about' ||
    pathname === '/contact' ||
    pathname === '/services' ||
    pathname === '/calculator' ||
    pathname === '/compare' ||
    pathname.startsWith('/compare/') ||
    pathname === '/guides' ||
    pathname.startsWith('/guides/')
  ) {
    response.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
  } else if (pathname.startsWith('/artists') || pathname.startsWith('/releases')) {
    response.headers.set('Cache-Control', 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400');
  } else {
    response.headers.set('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=7200');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
