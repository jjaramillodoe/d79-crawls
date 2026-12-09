const PLACEHOLDER_SECRET = 'your-secret-key-change-in-production';

/**
 * The key admin login tokens are signed and verified with.
 *
 * Throws when JWT_SECRET is missing or still the old placeholder. There is
 * deliberately no fallback: a known default key would let anyone forge an
 * admin token. Callers treat the throw as "not authenticated" (or a 500 on
 * login), so a misconfigured deploy locks admins out instead of letting
 * everyone in.
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === PLACEHOLDER_SECRET) {
    throw new Error('JWT_SECRET is not set (or is the placeholder value)');
  }
  return new TextEncoder().encode(secret);
}
