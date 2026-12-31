import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

function getAdminSecret() {
  const secret = process.env.ADMIN_SECRET_TOKEN;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('ADMIN_SECRET_TOKEN must be configured in production');
    }
    return new TextEncoder().encode('dev_only_local_secret');
  }
  return new TextEncoder().encode(secret);
}

export async function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') {
    return { valid: false, status: 401, error: 'Authentication required' };
  }

  try {
    const { payload } = await jwtVerify(token, getAdminSecret());
    const expectedUsername = process.env.ADMIN_USERNAME;
    if (!expectedUsername && process.env.NODE_ENV === 'production') {
      return { valid: false, status: 500, error: 'Admin auth misconfigured' };
    }

    if (!payload?.isAdmin || payload?.username !== (expectedUsername || 'shakibkumnale')) {
      return { valid: false, status: 403, error: 'Admin access required' };
    }

    return { valid: true, payload };
  } catch {
    return { valid: false, status: 401, error: 'Invalid or expired authentication token' };
  }
}

export async function getAdminSessionFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  return verifyAdminToken(token);
}

export async function requireAdminSession() {
  const session = await getAdminSessionFromCookies();
  if (!session.valid) {
    if (session.status === 403) {
      redirect('/unauthorized');
    }
    redirect('/login');
  }
  return session.payload;
}

export async function requireAdminApi(request) {
  const token =
    request?.cookies?.get?.('auth-token')?.value ||
    (await cookies()).get('auth-token')?.value;

  const result = await verifyAdminToken(token);
  if (!result.valid) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: result.error },
        { status: result.status }
      ),
    };
  }

  return { ok: true, admin: result.payload };
}
