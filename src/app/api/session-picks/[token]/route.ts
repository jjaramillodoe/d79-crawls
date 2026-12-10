import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { getFormState, PickError, submitPicks } from '@/lib/sessionPicks';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ token: string }> };

const EMAIL = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

function failure(error: unknown, what: string) {
  if (error instanceof PickError) return NextResponse.json({ message: error.message }, { status: error.status });
  console.error(`Session picks: failed to ${what}:`, error);
  return NextResponse.json({ message: `Couldn't ${what}. Try again in a moment.` }, { status: 500 });
}

/** The principal form's view: the program, the deadline, its picks and which slots are free. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const { token } = await params;
    return NextResponse.json(await getFormState(token));
  } catch (error) {
    return failure(error, 'load the form');
  }
}

/** The principal's one answer: a daytime slot and an evening slot. */
export async function POST(request: Request, { params }: Context) {
  try {
    const { token } = await params;
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const daytimeSlotId = String(body?.daytimeSlotId ?? '');
    const eveningSlotId = String(body?.eveningSlotId ?? '');

    if (!name || name.length > 120) return NextResponse.json({ message: 'Enter your name.' }, { status: 400 });
    if (!EMAIL.test(email) || email.length > 200) {
      return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 });
    }
    if (!mongoose.isValidObjectId(daytimeSlotId) || !mongoose.isValidObjectId(eveningSlotId)) {
      return NextResponse.json({ message: 'Choose one daytime and one evening slot.' }, { status: 400 });
    }

    return NextResponse.json(await submitPicks(token, { name, email, daytimeSlotId, eveningSlotId }));
  } catch (error) {
    return failure(error, 'save your picks');
  }
}
