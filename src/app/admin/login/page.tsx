'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Column, Feedback, Heading, Icon, type IconName, Input, Row, Text } from '@once-ui-system/core';
import { BackLink, PageFrame } from '@/components/PageShell';

const FEATURES: Array<{ icon: IconName; title: string; description: string }> = [
  { icon: 'video', title: 'Sessions', description: 'Meeting links, dates and capacity for every info session.' },
  { icon: 'calendar', title: 'Session picks', description: "Principals' daytime and evening picks, deadline and invitations." },
  { icon: 'mapPin', title: 'Site crawls', description: 'Crawl events, spots left and who signed up.' },
  { icon: 'people', title: 'Registrations', description: 'Attendees, cancellations and confirmation emails.' },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      router.push('/admin');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageFrame maxWidth="xl">
      <BackLink />

      {/* Login first on small screens; the overview sits beside it on wide ones. */}
      <Row fillWidth gap="48" vertical="center" s={{ direction: 'column-reverse', gap: '32' }}>
        <Column flex={1} gap="32">
          <Column gap="8">
            <Heading as="h1" textVariant="display-strong-s">
              Admin Dashboard
            </Heading>
            <Text onBackground="neutral-weak" textVariant="body-default-l">
              Log in to manage the District 79 info sessions, principals&apos; session picks and site crawls.
            </Text>
          </Column>
          <Column as="ul" gap="20" padding="0" margin="0">
            {FEATURES.map((f) => (
              <Row as="li" key={f.title} gap="16" vertical="start">
                <Icon name={f.icon} box tone="brand" size="m" />
                <Column gap="4">
                  <Text textVariant="heading-strong-s">{f.title}</Text>
                  <Text textVariant="body-default-s" onBackground="neutral-weak">
                    {f.description}
                  </Text>
                </Column>
              </Row>
            ))}
          </Column>
        </Column>

        <Column
          flex={1}
          maxWidth="28rem"
          background="surface"
          border
          radius="l"
          shadow="m"
          padding="40"
          s={{ padding: '24', maxWidth: '100%' }}
          gap="32"
        >
          <Column gap="12">
            <Icon name="lock" box tone="brand" shape="circle" size="l" />
            <Heading as="h2" textVariant="heading-strong-l">
              Log in
            </Heading>
            <Text onBackground="neutral-weak">Use your District 79 admin email and password.</Text>
          </Column>

          <Column as="form" onSubmit={handleSubmit} gap="16">
            {error && (
              <Feedback tone="danger" title="Couldn't log in">
                {error}
              </Feedback>
            )}

            <Input
              id="email"
              type="email"
              label="Email address"
              placeholder="your.email@schools.nyc.gov"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              prefix={<Icon name="mail" size="xs" />}
            />

            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              prefix={<Icon name="lock" size="xs" />}
            />

            <Button type="submit" fillWidth size="l" loading={isLoading} prefixIcon="enter">
              {isLoading ? 'Logging in...' : 'Log in'}
            </Button>
          </Column>
        </Column>
      </Row>
    </PageFrame>
  );
}
