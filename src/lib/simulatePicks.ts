import type { AdminSlot } from '@/types/sessionPick';

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * A pretend round: every program still missing a daytime or evening slot takes a
 * random free one, under the same rules as the real form. Saves nothing; returns
 * only the pretend picks.
 */
export function simulatePicks(slots: AdminSlot[], programs: string[]): AdminSlot[] {
  return (['daytime', 'evening'] as const).flatMap((type) => {
    const ofType = slots.filter((s) => s.type === type);
    const free = shuffled(ofType.filter((s) => s.programName === null));
    const waiting = programs.filter((p) => !ofType.some((s) => s.programName === p));
    return waiting.slice(0, free.length).map((programName, i) => ({ ...free[i], programName }));
  });
}
