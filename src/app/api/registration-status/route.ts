import { NextResponse } from 'next/server';
import { getRegistrationStatus } from '@/lib/registration';

export const dynamic = 'force-dynamic';

/** Public: whether sign-ups are open, and when they open. */
export async function GET() {
  try {
    return NextResponse.json(await getRegistrationStatus());
  } catch (error) {
    console.error('Failed to load the registration status:', error);
    return NextResponse.json({ message: 'Failed to load the registration status' }, { status: 500 });
  }
}
