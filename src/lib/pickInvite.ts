import { coordinationNote, deadlineLabel } from './sessionPickFormat';

/** The address principals can open without a Vercel login, unlike a single deployment's own address. */
const PUBLIC_SITE = 'https://d79week-district-79-dev.vercel.app';

/** A program's pick link, on the public site whichever address the admin has open. */
export function pickLink(token: string) {
  const { hostname, origin } = window.location;
  return `${hostname === 'localhost' ? origin : PUBLIC_SITE}/pick-sessions/${token}`;
}

/**
 * The invitation asking a program's principal to pick. The days and times
 * repeat SLOT_GRID in lib/sessionPicks.ts; change them together.
 */
export function inviteEmail(programName: string, link: string, deadline: string | null) {
  const note = coordinationNote(programName);
  const due = deadline ? deadlineLabel(deadline) : null;
  const body = [
    'Hello,',
    '',
    `District 79 Takeover Week is February 22-26, 2027. Each program hosts two online information sessions that week, one daytime and one evening. Please choose the times for ${programName}${due ? ` by ${due}` : ''}.`,
    '',
    'Choose your times here:',
    link,
    '',
    ...(note ? [`${note.title}. ${note.description}`, ''] : []),
    'Good to know:',
    '- Daytime sessions start at 11:00 AM, 12:00 PM or 1:00 PM. Evening sessions start at 5:30 or 6:30 PM.',
    '- On Friday, February 26, the only daytime slot is 1:00 PM because of the site crawls.',
    '- Each time goes to one program only, first come, first served.',
    '- Your choices lock when you submit them.',
    ...(due ? ['- After the deadline, programs that have not chosen get times at random.'] : []),
    '- This link is only for your program, so please do not share it with other programs.',
    '',
    'Questions, or need to change a time? Reply to this email.',
    '',
    'Thank you,',
    'The District 79 team',
  ].join('\n');
  return { subject: `Choose your Takeover Week session times: ${programName}`, body };
}

/** Opens a new message with the invitation filled in and the recipient left blank. */
export const mailtoLink = ({ subject, body }: { subject: string; body: string }) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
