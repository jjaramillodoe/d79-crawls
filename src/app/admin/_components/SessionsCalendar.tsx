'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Column, EmptyState, Grid, Heading, IconButton, Row, Tag, Text } from '@once-ui-system/core';
import { formatTime } from '@/lib/utils';
import { CapacityCell } from './cells';
import { minutesOf } from './tableUtils';
import type { AdminSession } from './types';

const DAY_MS = 86_400_000;

/** Calendar dates as UTC noon, so no time zone shifts them. */
const toDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** The Monday of the week holding `iso`. */
function mondayOf(iso: string) {
  const d = toDate(iso);
  const weekday = (d.getUTCDay() + 6) % 7; // Monday = 0
  return toIso(new Date(d.getTime() - weekday * DAY_MS));
}

const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  toDate(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });

function weekLabel(days: string[]) {
  const first = days[0];
  const last = days[days.length - 1];
  const sameMonth = fmt(first, { month: 'short' }) === fmt(last, { month: 'short' });
  return `${fmt(first, { month: 'long', day: 'numeric' })} – ${fmt(last, sameMonth ? { day: 'numeric' } : { month: 'long', day: 'numeric' })}, ${fmt(last, { year: 'numeric' })}`;
}

export type CalendarSession = Pick<
  AdminSession,
  '_id' | 'programName' | 'sessionDate' | 'sessionTime' | 'sessionType' | 'capacity'
>;

/**
 * One week of sessions, Monday to Friday (weekend days appear only when a
 * session falls on one), with arrows to step between weeks that have sessions.
 * Without `countFor` it is a preview: cards show no capacity and don't open a session.
 */
export function SessionsCalendar({
  sessions,
  countFor,
}: {
  sessions: CalendarSession[];
  countFor?: (session: CalendarSession) => number;
}) {
  const router = useRouter();
  const weeks = useMemo(() => [...new Set(sessions.map((s) => mondayOf(s.sessionDate)))].sort(), [sessions]);
  const [weekIndex, setWeekIndex] = useState(0);
  const index = Math.min(weekIndex, Math.max(0, weeks.length - 1));

  if (weeks.length === 0) {
    return <EmptyState icon="calendar" title="No sessions to show" description="Sessions appear here once they're scheduled." />;
  }

  const monday = weeks[index];
  const allDays = Array.from({ length: 7 }, (_, i) => toIso(new Date(toDate(monday).getTime() + i * DAY_MS)));
  const byDay = new Map<string, CalendarSession[]>();
  for (const s of sessions) {
    if (allDays.includes(s.sessionDate)) byDay.set(s.sessionDate, [...(byDay.get(s.sessionDate) ?? []), s]);
  }
  // Monday to Friday always; Saturday and Sunday only when they have sessions.
  const days = allDays.filter((d, i) => i < 5 || byDay.has(d));
  const weekCount = days.reduce((n, d) => n + (byDay.get(d)?.length ?? 0), 0);

  return (
    <Column gap="16">
      <Row horizontal="between" vertical="center" gap="12" wrap>
        <Row gap="8" vertical="center">
          <IconButton
            icon="chevronLeft"
            variant="secondary"
            size="s"
            tooltip="Previous week with sessions"
            aria-label="Previous week with sessions"
            disabled={index === 0}
            onClick={() => setWeekIndex(index - 1)}
          />
          <IconButton
            icon="chevronRight"
            variant="secondary"
            size="s"
            tooltip="Next week with sessions"
            aria-label="Next week with sessions"
            disabled={index === weeks.length - 1}
            onClick={() => setWeekIndex(index + 1)}
          />
          <Heading as="h3" textVariant="heading-strong-m" aria-live="polite">
            {weekLabel(days)}
          </Heading>
        </Row>
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {weekCount} {weekCount === 1 ? 'session' : 'sessions'} this week
          {weeks.length > 1 ? ` · week ${index + 1} of ${weeks.length}` : ''}
        </Text>
      </Row>

      <Grid columns={String(days.length) as '5'} m={{ columns: '1' }} gap="12">
        {days.map((day) => {
          const daySessions = [...(byDay.get(day) ?? [])].sort(
            (a, b) => minutesOf(a.sessionTime) - minutesOf(b.sessionTime) || a.programName.localeCompare(b.programName),
          );
          return (
            <Column key={day} as="section" border radius="l" background="surface" overflow="hidden" minWidth={0}>
              <Row paddingX="16" paddingY="12" borderBottom horizontal="between" vertical="center" gap="8" background="neutral-alpha-weak">
                <Column gap="2">
                  <Text textVariant="label-default-s" onBackground="neutral-weak">
                    {fmt(day, { weekday: 'long' })}
                  </Text>
                  <Text textVariant="heading-strong-s">{fmt(day, { month: 'short', day: 'numeric' })}</Text>
                </Column>
                {daySessions.length > 0 && <Tag size="s" label={String(daySessions.length)} />}
              </Row>
              <Column padding="8" gap="8">
                {daySessions.length === 0 ? (
                  <Column paddingX="8" paddingY="12">
                    <Text textVariant="body-default-s" onBackground="neutral-weak">
                      No sessions
                    </Text>
                  </Column>
                ) : (
                  daySessions.map((s) => (
                    <Card
                      key={s._id}
                      {...(countFor && {
                        onClick: () => router.push(`/admin/sessions/${s._id}`),
                        'aria-label': `Edit ${s.programName}, ${formatTime(s.sessionTime)}`,
                      })}
                      direction="column"
                      fillWidth
                      border="neutral-alpha-medium"
                      radius="m"
                      padding="12"
                      gap="8"
                    >
                      <Row gap="8" vertical="center" horizontal="between" wrap>
                        <Text textVariant="label-strong-s" onBackground="brand-medium">
                          {formatTime(s.sessionTime)}
                        </Text>
                        <Tag
                          size="s"
                          tone={s.sessionType === 'daytime' ? 'warning' : 'accent'}
                          label={s.sessionType === 'daytime' ? 'Daytime' : 'Evening'}
                        />
                      </Row>
                      <Text textVariant="body-strong-s">{s.programName}</Text>
                      {countFor && <CapacityCell count={countFor(s)} capacity={s.capacity} />}
                    </Card>
                  ))
                )}
              </Column>
            </Column>
          );
        })}
      </Grid>
    </Column>
  );
}
