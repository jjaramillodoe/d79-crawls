import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import { passwordProblem } from '@/lib/password';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

/** The signed-in admin changes their own password: { currentPassword, newPassword }. */
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json().catch(() => null);
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword) {
      return NextResponse.json({ message: 'Enter your current password.', field: 'currentPassword' }, { status: 400 });
    }
    const problem = passwordProblem(newPassword);
    if (problem) return NextResponse.json({ message: problem, field: 'newPassword' }, { status: 400 });

    await connectDB();
    const user = await User.findById(auth.userId);
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    if (!(await user.comparePassword(currentPassword))) {
      return NextResponse.json(
        { message: 'Your current password is incorrect.', field: 'currentPassword' },
        { status: 400 },
      );
    }
    if (await user.comparePassword(newPassword)) {
      return NextResponse.json(
        { message: 'Choose a password different from your current one.', field: 'newPassword' },
        { status: 400 },
      );
    }

    user.password = newPassword; // hashed by the model's pre-save hook
    await user.save();
    return NextResponse.json({ message: 'Password changed' });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ message: "Couldn't change your password. Try again." }, { status: 500 });
  }
}
