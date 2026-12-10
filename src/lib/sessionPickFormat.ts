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
