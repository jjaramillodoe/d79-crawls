import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth';
import { setRegistrationOpensAt } from '@/lib/registration';

export const dynamic = 'force-dynamic';

/** { opensAt: ISO string } */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const body = await request.json().catch(() => null);
    const opensAt = typeof body?.opensAt === 'string' ? new Date(body.opensAt) : null;
    if (!opensAt || Number.isNaN(opensAt.getTime())) {
      return NextResponse.json({ message: 'Enter a valid date and time' }, { status: 400 });
    }
    return NextResponse.json(await setRegistrationOpensAt(opensAt));
  } catch (error) {
    console.error('Failed to save the registration opening time:', error);
    return NextResponse.json({ message: 'Failed to save the opening time' }, { status: 500 });
  }
}
