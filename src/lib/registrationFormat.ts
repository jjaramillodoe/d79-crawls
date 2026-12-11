/** Date helpers for the registration opening time, always in New York time. Safe for client code. */
const ZONE = 'America/New_York';

/** "February 1, 2027 at 12:00 PM ET" */
export function opensLabel(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString('en-US', { timeZone: ZONE, month: 'long', day: 'numeric', year: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' });
  return `${day} at ${time} ET`;
}

/** "2027-02-01T12:00" in New York, for a datetime-local input. */
export function toNewYorkInput(iso: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: ZONE,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** The instant of a New York wall-clock time like "2027-02-01T12:00", or null if it isn't a date. */
export function fromNewYorkInput(local: string): string | null {
  const wall = Date.parse(`${local}Z`);
  if (Number.isNaN(wall)) return null;
  // Shift by New York's offset, then once more in case the first guess crossed a clock change.
  let time = wall;
  for (let i = 0; i < 2; i++) {
    time += wall - Date.parse(`${toNewYorkInput(new Date(time).toISOString())}Z`);
  }
  return new Date(time).toISOString();
}
