'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Column,
  Feedback,
  Grid,
  Heading,
  Row,
  SegmentedControl,
  Skeleton,
  StatTile,
  StatTiles,
  Text,
} from '@once-ui-system/core';
import { BackLink, PageFrame } from '@/components/PageShell';
import { formatShortDate, formatTime } from '@/lib/utils';
import type { Analytics, AnalyticsSource } from '@/lib/analytics';
import { BarList, ColumnChart } from '../_components/charts';

const SOURCES: Array<{ value: AnalyticsSource; label: string }> = [
  { value: 'current', label: 'This year' },
  { value: '2026', label: '2026 (archived)' },
];

/** "Feb 3" from "2026-02-03", read as a calendar date. */
const shortDay = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–');

class HttpError extends Error {
  constructor(readonly status: number) {
    super('Failed to load analytics');
  }
}

function Panel({ title, description, children, span }: { title: string; description?: string; children: ReactNode; span?: boolean }) {
  return (
    <Column
      as="section"
      background="surface"
      border
      radius="l"
      shadow="m"
      padding="24"
      gap="20"
      style={span ? { gridColumn: '1 / -1' } : undefined}
    >
      <Column gap="4">
        <Heading as="h2" textVariant="heading-strong-m">
          {title}
        </Heading>
        {description && (
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            {description}
          </Text>
        )}
      </Column>
      {children}
    </Column>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [source, setSource] = useState<AnalyticsSource>('current');

  const query = useQuery<Analytics>({
    queryKey: ['admin-analytics', source],
    queryFn: async () => {
      const response = await fetch(`/api/admin/analytics?source=${source}`);
      if (!response.ok) throw new HttpError(response.status);
      return response.json();
    },
    retry: (count, error) => !(error instanceof HttpError && error.status === 401) && count < 1,
  });

  const signedOut = query.error instanceof HttpError && query.error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace('/admin/login');
  }, [signedOut, router]);

  const data = query.data;
  const regs = data?.registrations;
  const sessionsWithSignups = regs?.bySession.filter((s) => s.count > 0).length ?? 0;
  const archived = source !== 'current';

  return (
    <PageFrame maxWidth="xl">
      <BackLink href="/admin" label="Back to Admin Dashboard" />

      <Row horizontal="between" vertical="end" gap="16" wrap>
        <Column gap="8">
          <Heading as="h1" textVariant="display-strong-s">
            Analytics
          </Heading>
          <Text onBackground="neutral-weak" textVariant="body-default-l">
            Who registered for the info sessions and site crawls, and when.
          </Text>
        </Column>
        <SegmentedControl
          aria-label="Which year to show"
          fillWidth={false}
          value={source}
          onValueChange={(next) => setSource(next as AnalyticsSource)}
          buttons={SOURCES}
        />
      </Row>

      {query.isError && !signedOut ? (
        <Feedback tone="danger" title="Couldn't load analytics" description="Check your connection and try again.">
          <Row marginTop="12">
            <Button variant="secondary" size="s" prefixIcon="refresh" loading={query.isFetching} onClick={() => query.refetch()}>
              Retry
            </Button>
          </Row>
        </Feedback>
      ) : (
        <>
          <StatTiles columns={4}>
            <StatTile
              icon="people"
              label="Confirmed registrations"
              value={regs?.confirmed ?? 0}
              loading={!data}
              hint={regs ? `${regs.cancelled} cancelled` : undefined}
            />
            <StatTile
              icon="people"
              label="NYCPS staff"
              value={regs ? percent(regs.nycpsStaff, regs.confirmed) : '–'}
              loading={!data}
              hint={regs ? `${regs.nycpsStaff} staff · ${regs.agency} other agencies` : undefined}
            />
            <StatTile
              icon="video"
              label="Sessions with signups"
              value={sessionsWithSignups}
              loading={!data}
              hint={regs && sessionsWithSignups > 0 ? `${Math.round(regs.confirmed / sessionsWithSignups)} per session on average` : undefined}
            />
            <StatTile
              icon="mapPin"
              label="Confirmed crawl spots"
              value={data?.crawls.confirmed ?? 0}
              loading={!data}
              hint={data ? `${data.crawls.cancelled} cancelled` : undefined}
            />
          </StatTiles>

          {!data ? (
            <Grid columns="2" m={{ columns: '1' }} gap="24">
              {[0, 1, 2, 3].map((i) => (
                <Column key={i} background="surface" border radius="l" padding="24" gap="16" aria-busy="true">
                  <Skeleton shape="line" size="m" width="12rem" delay={i * 80} />
                  <Skeleton shape="block" height="160" delay={i * 80} />
                </Column>
              ))}
            </Grid>
          ) : (
            <Grid columns="2" m={{ columns: '1' }} gap="24">
              {regs!.confirmed === 0 && !archived && (
                <Column style={{ gridColumn: '1 / -1' }}>
                  <Feedback
                    tone="info"
                    title="No registrations yet this year"
                    description="Last year's registrations were archived. Switch to 2026 (archived) to see them."
                  />
                </Column>
              )}
              <Panel title="Registrations by program" description="Confirmed registrations for each program's sessions.">
                <BarList
                  ariaLabel="Registrations by program"
                  data={regs!.byProgram.map((c) => ({ label: c.label, value: c.count }))}
                />
              </Panel>
              <Panel title="Signups per day" description="When people registered (New York time).">
                <ColumnChart
                  ariaLabel="Signups per day"
                  data={regs!.bySignupDay.map((c) => ({ label: c.label, value: c.count }))}
                  formatLabel={shortDay}
                />
              </Panel>
              <Panel title="Daytime or evening" description="Confirmed registrations by session type.">
                <BarList ariaLabel="Registrations by session type" data={regs!.byType.map((c) => ({ label: c.label, value: c.count }))} />
              </Panel>
              <Panel title="Language" description="The language registrants chose.">
                <BarList ariaLabel="Registrations by language" data={regs!.byLanguage.map((c) => ({ label: c.label, value: c.count }))} />
              </Panel>
              <Panel
                span
                title="Registrations by session"
                description={archived ? 'Each session as it ran that year, against its capacity.' : 'Each session against its capacity.'}
              >
                <BarList
                  ariaLabel="Registrations by session"
                  labelWidth="24rem"
                  data={regs!.bySession.map((s) => ({
                    label: `${s.programName} · ${formatShortDate(s.date).replace(/, \d{4}$/, '')} · ${formatTime(s.time)}`,
                    value: s.count,
                    max: s.capacity || undefined,
                    detail: s.capacity ? `of ${s.capacity}` : undefined,
                  }))}
                />
              </Panel>
              <Panel span title="Site crawl spots" description="Confirmed spots on each crawl, against its capacity.">
                <BarList
                  ariaLabel="Crawl spots by crawl"
                  data={data.crawls.byCrawl.map((c) => ({
                    label: c.label,
                    value: c.count,
                    max: c.capacity || undefined,
                    detail: c.capacity ? `of ${c.capacity}` : undefined,
                  }))}
                />
              </Panel>
            </Grid>
          )}
        </>
      )}
    </PageFrame>
  );
}
