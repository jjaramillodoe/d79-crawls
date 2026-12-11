import { randomBytes, randomInt } from 'crypto';
import connectDB from '@/lib/mongodb';
import { D79_PROGRAMS } from '@/lib/constants';
import Session from '@/models/Session';
import Registration from '@/models/Registration';
import { PickInvite, PickSettings, PickSlot, type IPickSlot } from '@/models/SessionPick';
import type { AdminPickState, PickFormState, ProgramPick, SlotType } from '@/types/sessionPick';

const SETTINGS_KEY = 'session-picks-2027';

/** The programs that get a link: every D79 program except the "Other" catch-all. */
export const PICK_PROGRAMS: string[] = D79_PROGRAMS.filter((p) => p !== 'Other');

const DAYS = ['2027-02-22', '2027-02-23', '2027-02-24', '2027-02-25', '2027-02-26'];
const TIMES: Record<SlotType, string[]> = {
  daytime: ['11:00', '12:00', '13:00'],
  evening: ['17:30', '18:30'],
};

/** Friday's site crawls run 10:00 AM to 12:00 PM, so that day's sessions start at 1:00 PM. */
const duringCrawls = (date: string, time: string) => date === '2027-02-26' && time < '13:00';

/**
 * The 2027 slot grid: every time on every day of the week except during the
 * crawls, 13 daytime and 10 evening. Each type needs at least as many slots as
 * there are PICK_PROGRAMS.
 */
const SLOT_GRID = DAYS.flatMap((date) =>
  (['daytime', 'evening'] as const).flatMap((type) =>
    TIMES[type].filter((time) => !duringCrawls(date, time)).map((time) => ({ date, time, type })),
  ),
);

export class PickError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

const sortSlots = <T extends { date: string; time: string }>(slots: T[]) =>
  [...slots].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

/** Referral Centers was first added under a short name; its link, picks and sessions move to the full one. */
async function renameReferralCenters() {
  const from = { programName: 'Referral Centers' };
  const to = { programName: 'Referral Centers for High School Alternatives' };
  if (await PickInvite.exists(to)) return;
  await PickSlot.updateMany(from, { $set: to });
  await Session.updateMany(from, { $set: to });
  await PickInvite.updateOne(from, { $set: to });
}

let setupDone: Promise<void> | null = null;

/**
 * Creates the slots, one invite per program and the settings document, if
 * missing, and drops free slots that are no longer in the grid. Safe to run any
 * number of times: it never touches a slot a program holds.
 */
export function ensureSetup(): Promise<void> {
  setupDone ??= (async () => {
    await connectDB();
    // Build the unique indexes before anything writes, so they guard every claim.
    await Promise.all([PickSlot.init(), PickInvite.init(), PickSettings.init()]);
    await PickSlot.bulkWrite(
      SLOT_GRID.map((slot) => ({
        updateOne: { filter: slot, update: { $setOnInsert: slot }, upsert: true },
      })),
    );
    await PickSlot.deleteMany({ programName: null, $nor: SLOT_GRID });
    await renameReferralCenters();
    await PickInvite.bulkWrite(
      PICK_PROGRAMS.map((programName) => ({
        updateOne: {
          filter: { programName },
          update: { $setOnInsert: { programName, token: randomBytes(18).toString('base64url') } },
          upsert: true,
        },
      })),
    );
    await PickSettings.updateOne({ key: SETTINGS_KEY }, { $setOnInsert: { key: SETTINGS_KEY } }, { upsert: true });
  })().catch((error) => {
    setupDone = null; // let the next request try again
    throw error;
  });
  return setupDone;
}

async function getSettings() {
  let settings = await PickSettings.findOne({ key: SETTINGS_KEY }).lean();
  if (!settings) {
    // The collections were dropped after this instance ran its setup: run it again.
    setupDone = null;
    await ensureSetup();
    settings = await PickSettings.findOne({ key: SETTINGS_KEY }).lean();
  }
  if (!settings) throw new Error('Pick settings missing');
  return settings;
}

const isClosed = (settings: { deadline: Date | null; closedAt: Date | null }, now = new Date()) =>
  Boolean(settings.closedAt) || (settings.deadline !== null && settings.deadline <= now);

/**
 * Gives every program still missing a daytime or evening slot a random free
 * one. Programs are served in random order, and each claim is atomic, so two
 * draws running at once can't double-book a slot or give a program two.
 */
export async function assignRemaining(): Promise<number> {
  let assigned = 0;
  for (const type of ['daytime', 'evening'] as const) {
    const held = await PickSlot.find({ type, programName: { $type: 'string' } }, { programName: 1 }).lean();
    const done = new Set(held.map((s) => s.programName));
    const waiting = PICK_PROGRAMS.filter((p) => !done.has(p));
    shuffle(waiting);

    for (const programName of waiting) {
      // A few attempts, in case another draw takes the slot we chose first.
      for (let attempt = 0; attempt < 5; attempt++) {
        const free = await PickSlot.find({ type, programName: null }, { _id: 1 }).lean();
        if (free.length === 0) break;
        const choice = free[randomInt(free.length)];
        try {
          const claimed = await PickSlot.findOneAndUpdate(
            { _id: choice._id, programName: null },
            { $set: { programName, source: 'random', pickedAt: new Date() } },
          );
          if (claimed) {
            assigned++;
            break;
          }
        } catch (error) {
          if (isDuplicateKey(error)) break; // another draw already served this program
          throw error;
        }
      }
    }
  }
  return assigned;
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
}

/** After the deadline, the first request to look at the round draws the leftovers. */
async function settleIfClosed() {
  const settings = await getSettings();
  if (isClosed(settings)) await assignRemaining();
  return settings;
}

type SlotFields = { _id: unknown; date: string; time: string; type: SlotType; source: IPickSlot['source'] };

const toPick = (slot: SlotFields): ProgramPick => ({
  _id: String(slot._id),
  date: slot.date,
  time: slot.time,
  type: slot.type,
  source: slot.source ?? 'principal',
});

async function programForToken(token: string): Promise<string> {
  // Tokens are base64url; anything else can't match, so skip the lookup.
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) throw new PickError('This link is not valid.', 404);
  const invite = await PickInvite.findOne({ token }).lean();
  if (!invite) throw new PickError('This link is not valid.', 404);
  return invite.programName;
}

export async function getFormState(token: string): Promise<PickFormState> {
  await ensureSetup();
  const programName = await programForToken(token);
  const settings = await settleIfClosed();
  const slots = sortSlots(await PickSlot.find().lean());
  const mine = slots.filter((s) => s.programName === programName);
  const byPrincipal = mine.find((s) => s.source === 'principal' && s.pickedByEmail);

  return {
    programName,
    deadline: settings.deadline?.toISOString() ?? null,
    closed: isClosed(settings),
    picks: mine.map(toPick),
    submittedBy: byPrincipal ? { name: byPrincipal.pickedByName ?? '', email: byPrincipal.pickedByEmail ?? '' } : null,
    slots: slots.map((s) => ({
      _id: String(s._id),
      date: s.date,
      time: s.time,
      type: s.type,
      taken: s.programName !== null,
    })),
  };
}

/**
 * Claims one daytime and one evening slot for the token's program, once.
 * If the second claim fails, the first is released, so a program never ends
 * up holding half an answer.
 */
export async function submitPicks(
  token: string,
  input: { name: string; email: string; daytimeSlotId: string; eveningSlotId: string },
): Promise<PickFormState> {
  await ensureSetup();
  const programName = await programForToken(token);
  const settings = await getSettings();
  if (isClosed(settings)) throw new PickError('The deadline has passed, so picks are closed.', 403);

  const already = await PickSlot.exists({ programName });
  if (already) throw new PickError(`${programName} has already picked its sessions.`, 409);

  const stamp = {
    programName,
    source: 'principal',
    pickedByName: input.name,
    pickedByEmail: input.email,
    pickedAt: new Date(),
  };

  const claim = async (slotId: string, type: SlotType) => {
    try {
      return await PickSlot.findOneAndUpdate({ _id: slotId, type, programName: null }, { $set: stamp });
    } catch (error) {
      if (isDuplicateKey(error)) throw new PickError(`${programName} has already picked its sessions.`, 409);
      throw error;
    }
  };

  const daytime = await claim(input.daytimeSlotId, 'daytime');
  if (!daytime) {
    throw new PickError('Someone just took that daytime slot. Choose another one.', 409);
  }

  let evening: IPickSlot | null = null;
  try {
    evening = await claim(input.eveningSlotId, 'evening');
  } finally {
    if (!evening) await release(daytime._id, programName);
  }
  if (!evening) throw new PickError('Someone just took that evening slot. Choose another one.', 409);

  return getFormState(token);
}

const CLEARED = { programName: null, source: null, pickedByName: null, pickedByEmail: null, pickedAt: null };

async function release(slotId: IPickSlot['_id'], programName: string) {
  await PickSlot.updateOne({ _id: slotId, programName }, { $set: CLEARED });
}

// ---- Admin -----------------------------------------------------------------

export async function getAdminState(): Promise<AdminPickState> {
  await ensureSetup();
  const settings = await settleIfClosed();
  const [slots, invites] = await Promise.all([PickSlot.find().lean(), PickInvite.find().lean()]);

  return {
    deadline: settings.deadline?.toISOString() ?? null,
    closed: isClosed(settings),
    appliedAt: settings.appliedAt?.toISOString() ?? null,
    programs: PICK_PROGRAMS,
    invites: PICK_PROGRAMS.map((programName) => ({
      programName,
      token: invites.find((i) => i.programName === programName)?.token ?? '',
    })),
    slots: sortSlots(slots).map((s) => ({
      _id: String(s._id),
      date: s.date,
      time: s.time,
      type: s.type,
      programName: s.programName,
      source: s.source,
      pickedByName: s.pickedByName,
      pickedByEmail: s.pickedByEmail,
      pickedAt: s.pickedAt?.toISOString() ?? null,
    })),
  };
}

export async function setDeadline(deadline: Date | null) {
  await ensureSetup();
  // Setting a deadline reopens a round that was closed early.
  await PickSettings.updateOne({ key: SETTINGS_KEY }, { $set: { deadline, closedAt: null } });
}

/** Closes the round now and draws slots for everyone who hasn't picked. */
export async function closeAndAssign(): Promise<number> {
  await ensureSetup();
  await PickSettings.updateOne({ key: SETTINGS_KEY }, { $set: { closedAt: new Date() } });
  return assignRemaining();
}

/** Frees a program's slots so its principal can pick again. Only while the round is open. */
export async function releaseProgram(programName: string) {
  await ensureSetup();
  if (!PICK_PROGRAMS.includes(programName)) throw new PickError('Unknown program.', 400);
  // Once closed, a freed program would just be drawn again on the next load.
  if (isClosed(await getSettings())) {
    throw new PickError('Picks are closed. Set a later deadline to reopen the form, then release.', 409);
  }
  await PickSlot.updateMany({ programName }, { $set: CLEARED });
}

/**
 * Copies each program's two slots onto its Session records, keeping their ids,
 * meeting links and registrations. Creates a Session where a program has none.
 */
export async function applyToSessions(): Promise<{ updated: number; created: number }> {
  await ensureSetup();
  const slots = await PickSlot.find({ programName: { $type: 'string' } }).lean();
  const missing = PICK_PROGRAMS.flatMap((p) =>
    (['daytime', 'evening'] as const).filter((t) => !slots.some((s) => s.programName === p && s.type === t)).map(
      (t) => `${p} (${t})`,
    ),
  );
  if (missing.length) {
    throw new PickError(`Every program needs both slots first. Missing: ${missing.join(', ')}.`, 409);
  }

  // Remember the sessions as they were before the first apply, so a test round can be undone.
  const settings = await getSettings();
  if (!settings.beforeApply) {
    const sessions = await Session.find({ programName: { $in: PICK_PROGRAMS } }).lean();
    await PickSettings.updateOne(
      { key: SETTINGS_KEY },
      {
        $set: {
          beforeApply: {
            at: new Date(),
            sessions: sessions.map((s) => ({ id: s._id, date: s.sessionDate, time: s.sessionTime })),
            created: [],
          },
        },
      },
    );
  }

  let updated = 0;
  let created = 0;
  for (const slot of slots) {
    const result = await Session.updateOne(
      { programName: slot.programName, sessionType: slot.type },
      { $set: { sessionDate: slot.date, sessionTime: slot.time } },
    );
    if (result.matchedCount) {
      updated++;
    } else {
      const session = await Session.create({
        name: 'D79 Staff',
        email: 'd79@schools.nyc.gov',
        programName: slot.programName,
        sessionDate: slot.date,
        sessionTime: slot.time,
        sessionType: slot.type,
        capacity: 250,
      });
      await PickSettings.updateOne({ key: SETTINGS_KEY }, { $push: { 'beforeApply.created': session._id } });
      created++;
    }
  }
  await PickSettings.updateOne({ key: SETTINGS_KEY }, { $set: { appliedAt: new Date() } });
  return { updated, created };
}

/**
 * Starts the round over: frees every slot, clears the deadline and, if the picks
 * were applied, puts the Session records back as they were. Links stay the same.
 * Refused once anyone has registered for the applied sessions.
 */
export async function resetRound() {
  await ensureSetup();
  const { beforeApply } = await getSettings();

  if (beforeApply) {
    const sessionIds = [...beforeApply.sessions.map((s) => s.id), ...beforeApply.created];
    if (await Registration.exists({ sessionId: { $in: sessionIds }, createdAt: { $gte: beforeApply.at } })) {
      throw new PickError("People have registered since the picks were applied, so the round can't be reset.", 409);
    }
  }

  // Reopen before freeing the slots: a closed round would draw them again.
  await PickSettings.updateOne({ key: SETTINGS_KEY }, { $set: { deadline: null, closedAt: null } });
  await PickSlot.updateMany({}, { $set: CLEARED });
  await PickSlot.deleteMany({ $nor: SLOT_GRID });

  if (beforeApply) {
    for (const { id, date, time } of beforeApply.sessions) {
      await Session.updateOne({ _id: id }, { $set: { sessionDate: date, sessionTime: time } });
    }
    await Session.deleteMany({ _id: { $in: beforeApply.created } });
  }
  // Last, so a reset that fails partway can simply be run again.
  await PickSettings.updateOne({ key: SETTINGS_KEY }, { $set: { appliedAt: null, beforeApply: null } });
}
