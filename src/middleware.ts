import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { getJwtSecret } from '@/lib/jwt';

function redirectToLogin(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/admin/login', request.url));
  response.cookies.delete('admin-token');
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only protect admin pages (the login page itself stays open)
  if (!pathname.startsWith('/admin') || pathname.startsWith('/admin/login')) {
    return NextResponse.next();
  }

  const token = request.cookies.get('admin-token')?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  try {
    await jwtVerify(token, getJwtSecret());
    return NextResponse.next();
  } catch (error) {
    // Invalid or expired token, missing JWT_SECRET, or any other failure:
    // fail closed and send the visitor to the login page.
    console.error('Admin auth check failed:', error);
    return redirectToLogin(request);
  }
}

export const config = {
  matcher: ['/admin/:path*'],
};
