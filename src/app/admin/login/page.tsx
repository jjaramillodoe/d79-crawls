'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Column, Feedback, Heading, Icon, Input, Text } from '@once-ui-system/core';
import { BackLink, PageFrame } from '@/components/PageShell';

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
    <PageFrame maxWidth="40rem">
      <BackLink />

      <Column
        background="surface"
        border="brand-alpha-medium"
        radius="xl"
        shadow="l"
        padding="40"
        s={{ padding: '24' }}
        gap="32"
      >
        <Column horizontal="center" gap="12">
          <Icon name="lock" box tone="brand" shape="circle" size="xl" />
          <Heading as="h1" textVariant="display-strong-xs" align="center">
            Admin Login
          </Heading>
          <Text onBackground="neutral-weak" align="center">
            Enter your credentials to access the admin dashboard
          </Text>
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
            {isLoading ? 'Logging in...' : 'Login'}
          </Button>
        </Column>
      </Column>
    </PageFrame>
  );
}
