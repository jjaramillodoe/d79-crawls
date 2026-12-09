import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { getJwtSecret } from '@/lib/jwt';

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
}

/** The signed-in admin, or null. Any failure (no cookie, bad token, no secret) is null. */
export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin-token')?.value;

    if (!token) {
      return null;
    }

    const { payload } = await jwtVerify(token, getJwtSecret());

    return {
      userId: payload.userId as string,
      email: payload.email as string,
      role: payload.role as string,
    };
  } catch (error) {
    console.error('Auth error:', error);
    return null;
  }
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  return user;
}

/**
 * For API routes: returns a 401 response when no admin is signed in, else null.
 *
 *   const denied = await denyUnlessAdmin();
 *   if (denied) return denied;
 */
export async function denyUnlessAdmin(): Promise<NextResponse | null> {
  const user = await getAuthUser();
  return user ? null : NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
}
