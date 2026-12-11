import { formatTime } from '@/lib/utils';

/** "Tuesday, February 23" from "2027-02-23", read as a calendar date so no time zone shifts it. */
export function slotDay(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** "Tuesday, February 23 · 12:00 PM" */
export const slotLabel = (slot: { date: string; time: string }) => `${slotDay(slot.date)} · ${formatTime(slot.time)}`;

/** The deadline in New York time, which is where every principal is. */
export function deadlineLabel(iso: string) {
  return `${new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/New_York',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })} ET`;
}

/** "Tue, Feb 23 · 12:00 PM", for narrow screens. */
export const slotShort = (slot: { date: string; time: string }) =>
  `${new Date(`${slot.date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })} · ${formatTime(slot.time)}`;

const CITYWIDE = ['Pathways to Graduation', 'YABC', 'Adult Education', 'ALC'];

/**
 * A note asking the principal to coordinate with others before picking, or
 * null when the program picks on its own.
 */
export function coordinationNote(programName: string): { title: string; description: string } | null {
  if (CITYWIDE.includes(programName)) {
    const others = CITYWIDE.filter((p) => p !== programName).join(', ').replace(/, ([^,]*)$/, ' and $1');
    return {
      title: 'Citywide programs will present as one',
      description: `Please coordinate with the other citywide principals (${others}) to decide who will present on behalf of everyone.`,
    };
  }
  const shared = programName.split(' & ');
  if (shared.length === 2) {
    return {
      title: `Your session is shared by ${shared[0]} and ${shared[1]}`,
      description: 'Please coordinate with each other when selecting the times.',
    };
  }
  return null;
}
