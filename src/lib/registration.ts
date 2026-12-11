import connectDB from '@/lib/mongodb';
import { opensLabel } from '@/lib/registrationFormat';
import RegistrationSettings from '@/models/RegistrationSettings';

const SETTINGS_KEY = 'registration-2027';

/** Used until an admin saves another time: February 1, 2027 at 12:00 PM in New York (EST). */
const DEFAULT_OPENS_AT = new Date('2027-02-01T17:00:00Z');

export interface RegistrationStatus {
  /** ISO timestamp. */
  opensAt: string;
  open: boolean;
}

const statusFor = (opensAt: Date): RegistrationStatus => ({
  opensAt: opensAt.toISOString(),
  open: Date.now() >= opensAt.getTime(),
});

export async function getRegistrationStatus(): Promise<RegistrationStatus> {
  await connectDB();
  const settings = await RegistrationSettings.findOne({ key: SETTINGS_KEY }).lean();
  return statusFor(settings?.opensAt ?? DEFAULT_OPENS_AT);
}

export async function setRegistrationOpensAt(opensAt: Date): Promise<RegistrationStatus> {
  await connectDB();
  await RegistrationSettings.updateOne({ key: SETTINGS_KEY }, { $set: { opensAt } }, { upsert: true });
  return statusFor(opensAt);
}

/** Why sign-ups are refused right now, or null once registration is open. */
export async function registrationClosedMessage(): Promise<string | null> {
  const { open, opensAt } = await getRegistrationStatus();
  return open ? null : `Registration opens ${opensLabel(opensAt)}.`;
}
