import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth';
import {
  applyToSessions,
  closeAndAssign,
  getAdminState,
  PickError,
  releaseProgram,
  resetRound,
  setDeadline,
} from '@/lib/sessionPicks';

export const dynamic = 'force-dynamic';

function failure(error: unknown, what: string) {
  if (error instanceof PickError) return NextResponse.json({ message: error.message }, { status: error.status });
  console.error(`Session picks admin: failed to ${what}:`, error);
  return NextResponse.json({ message: `Failed to ${what}` }, { status: 500 });
}

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json(await getAdminState());
  } catch (error) {
    return failure(error, 'load session picks');
  }
}

/** { deadline: ISO string | null } */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const body = await request.json().catch(() => null);
    const raw = body?.deadline;
    const deadline = raw === null ? null : new Date(String(raw));
    if (deadline && Number.isNaN(deadline.getTime())) {
      return NextResponse.json({ message: 'Invalid deadline' }, { status: 400 });
    }
    await setDeadline(deadline);
    return NextResponse.json(await getAdminState());
  } catch (error) {
    return failure(error, 'save the deadline');
  }
}

/** { action: 'assign' } | { action: 'apply' } | { action: 'release', programName } | { action: 'reset' } */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const body = await request.json().catch(() => null);
    switch (body?.action) {
      case 'assign': {
        const assigned = await closeAndAssign();
        return NextResponse.json({ assigned, state: await getAdminState() });
      }
      case 'apply': {
        const result = await applyToSessions();
        return NextResponse.json({ ...result, state: await getAdminState() });
      }
      case 'release': {
        await releaseProgram(String(body.programName ?? ''));
        return NextResponse.json({ state: await getAdminState() });
      }
      case 'reset': {
        await resetRound();
        return NextResponse.json({ state: await getAdminState() });
      }
      default:
        return NextResponse.json({ message: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    return failure(error, 'update session picks');
  }
}
