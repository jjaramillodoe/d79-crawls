'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar, Button, Column, Feedback, Heading, Row, Tab, TabList, TabPanel, Tabs, Text } from '@once-ui-system/core';
import { BackLink, LoadingState, PageFrame } from '@/components/PageShell';
import { ChangePasswordDialog } from './_components/ChangePasswordDialog';
import { Overview } from './_components/Overview';
import { CrawlRegistrationsTab } from './_components/CrawlRegistrationsTab';
import { CrawlsTab } from './_components/CrawlsTab';
import {
  useAdminCrawlRegistrations,
  useAdminCrawls,
  useAdminRegistrations,
  useAdminSessions,
} from './_components/queries';
import { RegistrationOpensCard } from './_components/RegistrationOpensCard';
import { RegistrationsTab } from './_components/RegistrationsTab';
import { SessionPicksTab } from './_components/SessionPicksTab';
import { SessionsTab } from './_components/SessionsTab';

type AdminUser = { name: string; email: string };

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState(false);

  const checkAuth = useCallback(async () => {
    setIsCheckingAuth(true);
    setAuthError(false);
    try {
      const response = await fetch('/api/auth/me');
      if (response.status === 401 || response.status === 404) {
        router.push('/admin/login');
        return;
      }
      if (!response.ok) throw new Error(`Auth check failed (${response.status})`);
      const data = await response.json();
      setUser(data.user);
    } catch {
      // 401 or 404 (user gone) mean signed out; anything else gets a retry.
      setAuthError(true);
    } finally {
      setIsCheckingAuth(false);
    }
  }, [router]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/admin/login');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (isCheckingAuth) return <LoadingState label="Checking authentication..." />;
  if (authError) {
    return (
      <PageFrame maxWidth="40rem">
        <Feedback tone="danger" title="Couldn't check your sign-in" description="Check your connection and try again.">
          <Row marginTop="12">
            <Button variant="secondary" size="s" prefixIcon="refresh" onClick={checkAuth}>
              Retry
            </Button>
          </Row>
        </Feedback>
      </PageFrame>
    );
  }
  if (!user) return null; // redirecting to the login page

  return <Dashboard user={user} onLogout={handleLogout} />;
}

/** "Javier Jaramillo" -> "JJ" */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

const countLabel = (label: string, count: number | undefined) =>
  count === undefined ? label : `${label} (${count})`;

// Separate from AdminPage so the data hooks only run once the user is signed in.
function Dashboard({ user, onLogout }: { user: AdminUser; onLogout: () => void }) {
  const [tab, setTab] = useState('sessions');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const sessions = useAdminSessions();
  const registrations = useAdminRegistrations();
  const crawls = useAdminCrawls();
  const crawlRegistrations = useAdminCrawlRegistrations();

  return (
    <PageFrame maxWidth="xl">
      <Row horizontal="between" vertical="center" gap="16" wrap>
        <BackLink />
        <Row gap="8" vertical="center" wrap>
          <Row gap="12" vertical="center" marginRight="8">
            <Avatar size="m" value={initials(user.name)} aria-hidden />
            <Column s={{ hide: true }}>
              <Text textVariant="label-strong-s">{user.name}</Text>
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                {user.email}
              </Text>
            </Column>
          </Row>
          <Button variant="secondary" size="s" prefixIcon="chart" href="/admin/analytics">
            Analytics
          </Button>
          <Button variant="secondary" size="s" prefixIcon="key" onClick={() => setPasswordOpen(true)}>
            Change password
          </Button>
          <Button variant="secondary" size="s" prefixIcon="logout" onClick={onLogout}>
            Log out
          </Button>
        </Row>
      </Row>
      <ChangePasswordDialog open={passwordOpen} email={user.email} onClose={() => setPasswordOpen(false)} />

      <Column gap="8">
        <Heading as="h1" textVariant="display-strong-s">
          Admin Dashboard
        </Heading>
        <Text onBackground="neutral-weak">
          Manage sessions, principals&apos; session picks, site crawls and their registrations
        </Text>
      </Column>

      <Overview />

      <RegistrationOpensCard />

      <Column background="surface" border radius="l" shadow="m" padding="24" s={{ padding: '16' }}>
        <Tabs value={tab} onValueChange={setTab}>
          <Column gap="24">
            <TabList aria-label="Dashboard sections">
              <Tab value="sessions" prefixIcon="video">
                {countLabel('Sessions', sessions.data?.length)}
              </Tab>
              <Tab value="registrations" prefixIcon="people">
                {countLabel('Registrations', registrations.data?.length)}
              </Tab>
              <Tab value="session-picks" prefixIcon="calendar">
                Session picks
              </Tab>
              <Tab value="crawls" prefixIcon="mapPin">
                {countLabel('Crawls', crawls.data?.length)}
              </Tab>
              <Tab value="crawl-registrations" prefixIcon="ticket">
                {countLabel('Crawl registrations', crawlRegistrations.data?.length)}
              </Tab>
            </TabList>
            <TabPanel value="sessions">
              <SessionsTab />
            </TabPanel>
            <TabPanel value="registrations">
              <RegistrationsTab />
            </TabPanel>
            <TabPanel value="session-picks">
              <SessionPicksTab />
            </TabPanel>
            <TabPanel value="crawls">
              <CrawlsTab />
            </TabPanel>
            <TabPanel value="crawl-registrations">
              <CrawlRegistrationsTab />
            </TabPanel>
          </Column>
        </Tabs>
      </Column>
    </PageFrame>
  );
}
