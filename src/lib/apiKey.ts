import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';

/**
 * For the routes Power Automate calls: returns an error response unless the
 * request's `x-api-key` header matches POWER_AUTOMATE_API_KEY, else null.
 *
 * Fails closed: with no key configured on the server, every request is
 * refused (503) rather than allowed.
 *
 *   const denied = denyUnlessPowerAutomate(request);
 *   if (denied) return denied;
 */
export function denyUnlessPowerAutomate(request: Request): NextResponse | null {
  const expected = process.env.POWER_AUTOMATE_API_KEY;
  if (!expected) {
    console.error('POWER_AUTOMATE_API_KEY is not set; refusing request');
    return NextResponse.json({ error: 'Service not configured' }, { status: 503 });
  }

  const provided = request.headers.get('x-api-key') ?? '';
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  // timingSafeEqual needs equal lengths; the length check itself leaks only the length.
  const ok = a.length === b.length && timingSafeEqual(a, b);

  return ok ? null : NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
