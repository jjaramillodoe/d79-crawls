'use client';

import { Row, StatTile, StatTiles, Text } from '@once-ui-system/core';
import { deadlineLabel } from '@/lib/sessionPickFormat';
import {
  useAdminCrawlRegistrations,
  useAdminCrawls,
  useAdminRegistrations,
  useAdminSessions,
} from './queries';
import { useSessionPicks } from './SessionPicksTab';

const count = (n: number) => n.toLocaleString('en-US');
const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;

/** Today as YYYY-MM-DD in New York, to compare with the stored session dates. */
const todayInNewYork = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

/** A hint line that needs attention: amber text, spelled out, never colour alone. */
function Attention({ children }: { children: string }) {
  return (
    <Text textVariant="body-default-s" onBackground="warning-medium">
      {children}
    </Text>
  );
}

/** The key figures across every tab, above the tabs. */
export function Overview() {
  const sessions = useAdminSessions();
  const registrations = useAdminRegistrations();
  const crawls = useAdminCrawls();
  const crawlRegistrations = useAdminCrawlRegistrations();
  const picks = useSessionPicks();

  const regs = registrations.data ?? [];
  const confirmed = regs.filter((r) => r.status === 'CONFIRMED');
  const cancelled = regs.length - confirmed.length;
  const emailsPending = confirmed.filter((r) => !r.emailSent).length;

  const sessionList = sessions.data ?? [];
  const daytime = sessionList.filter((s) => s.sessionType === 'daytime').length;
  const today = todayInNewYork();
  const allPast = sessionList.length > 0 && sessionList.every((s) => s.sessionDate < today);

  const crawlRegs = crawlRegistrations.data ?? [];
  const crawlConfirmed = crawlRegs.filter((r) => r.status === 'CONFIRMED');
  const crawlEmailsPending = crawlConfirmed.filter((r) => !r.emailSent).length;

  const pickState = picks.data;
  const programs = pickState?.programs.length ?? 0;
  const withSlots = pickState
    ? pickState.programs.filter((p) => pickState.slots.some((s) => s.programName === p)).length
    : 0;
  const picksHint = !pickState ? null : pickState.closed ? (
    pickState.appliedAt ? (
      'Closed and applied to sessions'
    ) : (
      <Attention>Closed · not applied to sessions yet</Attention>
    )
  ) : pickState.deadline ? (
    `Due ${deadlineLabel(pickState.deadline)}`
  ) : (
    <Attention>No deadline set</Attention>
  );

  return (
    <StatTiles columns={4}>
      <StatTile
        icon="people"
        label="Confirmed registrations"
        value={count(confirmed.length)}
        loading={registrations.isLoading}
        hint={
          <Row gap="4" wrap>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {plural(cancelled, 'cancellation')}
              {emailsPending ? ' ·' : ''}
            </Text>
            {emailsPending > 0 && <Attention>{`${plural(emailsPending, 'email')} pending`}</Attention>}
          </Row>
        }
      />
      <StatTile
        icon="video"
        label="Sessions"
        value={count(sessionList.length)}
        loading={sessions.isLoading}
        hint={
          allPast ? (
            <Attention>Still last year&apos;s dates</Attention>
          ) : (
            `${count(daytime)} daytime · ${count(sessionList.length - daytime)} evening`
          )
        }
      />
      <StatTile
        icon="calendar"
        label="Programs with session times"
        value={`${withSlots} / ${programs}`}
        loading={picks.isLoading}
        hint={picksHint}
      />
      <StatTile
        icon="mapPin"
        label="Confirmed crawl spots"
        value={count(crawlConfirmed.length)}
        loading={crawlRegistrations.isLoading || crawls.isLoading}
        hint={
          <Row gap="4" wrap>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {`Across ${plural(crawls.data?.length ?? 0, 'crawl')}`}
              {crawlEmailsPending ? ' ·' : ''}
            </Text>
            {crawlEmailsPending > 0 && <Attention>{`${plural(crawlEmailsPending, 'email')} pending`}</Attention>}
          </Row>
        }
      />
    </StatTiles>
  );
}
