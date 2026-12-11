import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import Crawl from '@/models/Crawl';
import Session from '@/models/Session';
import '@/models/Registration';
import '@/models/CrawlRegistration';

/** `current` reads the live collections; a year reads that year's archive. */
export type AnalyticsSource = 'current' | '2026';
export const ANALYTICS_SOURCES: AnalyticsSource[] = ['current', '2026'];

export interface Count {
  label: string;
  count: number;
}

export interface SessionCount {
  programName: string;
  date: string;
  time: string;
  type: string;
  count: number;
  capacity: number;
}

export interface Analytics {
  source: AnalyticsSource;
  registrations: {
    confirmed: number;
    cancelled: number;
    nycpsStaff: number;
    agency: number;
    byProgram: Count[];
    byType: Count[];
    byLanguage: Count[];
    /** Confirmed signups per day (New York date), oldest first. */
    bySignupDay: Count[];
    bySession: SessionCount[];
  };
  crawls: {
    confirmed: number;
    cancelled: number;
    byCrawl: Array<Count & { capacity: number }>;
  };
}

// Archives keep each registration's session date, time and type, because the
// sessions themselves move to the next year's dates.
const COLLECTIONS: Record<AnalyticsSource, { registrations: string; crawlRegistrations: string }> = {
  current: { registrations: 'registrations', crawlRegistrations: 'crawlregistrations' },
  '2026': { registrations: 'registrations_2026', crawlRegistrations: 'crawlregistrations_2026' },
};

interface RegistrationDoc {
  programName: string;
  status: string;
  isNYCPSStaff?: boolean;
  language?: string;
  createdAt?: Date;
  sessionId?: mongoose.Types.ObjectId;
  sessionDate?: string;
  sessionTime?: string;
  sessionType?: string;
}

interface CrawlRegistrationDoc {
  status: string;
  crawlId?: mongoose.Types.ObjectId;
}

const nyDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' });

/** Tallies `key` over `items`, biggest first (ties alphabetical). */
function tally<T>(items: T[], key: (item: T) => string | undefined): Count[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const label = key(item);
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export async function getAnalytics(source: AnalyticsSource): Promise<Analytics> {
  await connectDB();
  const db = mongoose.connection.db!;
  const names = COLLECTIONS[source];

  const [registrations, crawlRegistrations, sessions, crawls] = await Promise.all([
    db.collection<RegistrationDoc>(names.registrations).find({}).toArray(),
    db.collection<CrawlRegistrationDoc>(names.crawlRegistrations).find({}).toArray(),
    Session.find({}).lean(),
    Crawl.find({}).lean(),
  ]);

  const sessionById = new Map(sessions.map((s) => [String(s._id), s]));
  const confirmed = registrations.filter((r) => r.status === 'CONFIRMED');

  // Where each registration's session was: from the archive's snapshot, else the live session.
  const slotOf = (r: RegistrationDoc) => {
    const live = r.sessionId ? sessionById.get(String(r.sessionId)) : undefined;
    return {
      date: r.sessionDate ?? live?.sessionDate ?? '',
      time: r.sessionTime ?? live?.sessionTime ?? '',
      type: r.sessionType ?? live?.sessionType ?? '',
      capacity: live?.capacity ?? 0,
    };
  };

  const sessionCounts = new Map<string, SessionCount>();
  for (const r of confirmed) {
    const slot = slotOf(r);
    const key = `${r.sessionId}`;
    const entry = sessionCounts.get(key) ?? { programName: r.programName, ...slot, count: 0 };
    entry.count += 1;
    sessionCounts.set(key, entry);
  }
  // Show this year's sessions even before anyone registers.
  if (source === 'current') {
    for (const s of sessions) {
      const key = String(s._id);
      if (!sessionCounts.has(key)) {
        sessionCounts.set(key, {
          programName: s.programName,
          date: s.sessionDate,
          time: s.sessionTime,
          type: s.sessionType,
          count: 0,
          capacity: s.capacity,
        });
      }
    }
  }

  const byType = tally(confirmed, (r) => slotOf(r).type).map((c) => ({
    ...c,
    label: c.label === 'daytime' ? 'Daytime' : c.label === 'evening' ? 'Evening' : c.label,
  }));

  // Every day from the first signup to the last, so quiet days show as zero.
  const signupCounts = new Map(
    tally(confirmed, (r) => (r.createdAt ? nyDay.format(r.createdAt) : undefined)).map((c) => [c.label, c.count]),
  );
  const signupDays = [...signupCounts.keys()].sort();
  const bySignupDay: Count[] = [];
  if (signupDays.length > 0) {
    const last = new Date(`${signupDays[signupDays.length - 1]}T12:00:00Z`);
    for (let d = new Date(`${signupDays[0]}T12:00:00Z`); d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
      const label = d.toISOString().slice(0, 10);
      bySignupDay.push({ label, count: signupCounts.get(label) ?? 0 });
    }
  }

  const crawlConfirmed = crawlRegistrations.filter((r) => r.status === 'CONFIRMED');
  const crawlCounts = new Map<string, number>();
  for (const r of crawlConfirmed) {
    const key = String(r.crawlId);
    crawlCounts.set(key, (crawlCounts.get(key) ?? 0) + 1);
  }

  return {
    source,
    registrations: {
      confirmed: confirmed.length,
      cancelled: registrations.length - confirmed.length,
      nycpsStaff: confirmed.filter((r) => r.isNYCPSStaff).length,
      agency: confirmed.filter((r) => !r.isNYCPSStaff).length,
      byProgram: tally(confirmed, (r) => r.programName),
      byType,
      byLanguage: tally(confirmed, (r) => r.language || 'Not given'),
      bySignupDay,
      bySession: [...sessionCounts.values()].sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.programName.localeCompare(b.programName),
      ),
    },
    crawls: {
      confirmed: crawlConfirmed.length,
      cancelled: crawlRegistrations.length - crawlConfirmed.length,
      byCrawl: crawls
        .map((c) => ({ label: c.name, count: crawlCounts.get(String(c._id)) ?? 0, capacity: c.capacity ?? 0 }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    },
  };
}
