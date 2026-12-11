'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Column, Feedback, Heading, Input, Row, Tag, Text, useToast } from '@once-ui-system/core';
import { REGISTRATION_STATUS_KEY, useRegistrationStatus } from '@/hooks/useRegistrationStatus';
import type { RegistrationStatus } from '@/lib/registration';
import { fromNewYorkInput, opensLabel, toNewYorkInput } from '@/lib/registrationFormat';

/** When public sign-ups open, for sessions and crawls. */
export function RegistrationOpensCard() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const status = useRegistrationStatus();
  const opensAt = status.data?.opensAt;
  const [value, setValue] = useState('');

  useEffect(() => {
    if (opensAt) setValue(toNewYorkInput(opensAt));
  }, [opensAt]);

  const save = useMutation({
    mutationFn: async (iso: string): Promise<RegistrationStatus> => {
      const response = await fetch('/api/admin/registration-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opensAt: iso }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Failed to save the opening time');
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(REGISTRATION_STATUS_KEY, data);
      addToast({
        tone: 'success',
        message: data.open ? 'Saved. Registration is open now.' : `Saved. Registration opens ${opensLabel(data.opensAt)}.`,
      });
    },
    onError: (error) => addToast({ tone: 'danger', message: error.message }),
  });

  const iso = fromNewYorkInput(value);
  const changed = Boolean(opensAt) && value !== toNewYorkInput(opensAt!);

  return (
    <Column as="section" background="surface" border radius="l" shadow="m" padding="24" s={{ padding: '16' }} gap="16">
      <Row gap="12" vertical="center" wrap>
        <Heading as="h2" textVariant="heading-strong-m">
          Registration opens
        </Heading>
        {status.data && (
          <Tag tone={status.data.open ? 'success' : 'neutral'} prefixIcon={status.data.open ? 'lockOpen' : 'lock'}>
            {status.data.open ? 'Open' : 'Closed'}
          </Tag>
        )}
        {opensAt && (
          <Text onBackground="neutral-weak">
            {status.data?.open ? 'Opened' : 'Opens'} {opensLabel(opensAt)}
          </Text>
        )}
      </Row>
      {status.isError && !status.data ? (
        <Feedback tone="danger" description="Couldn't load the opening time.">
          <Row marginTop="12">
            <Button variant="secondary" size="s" prefixIcon="refresh" onClick={() => status.refetch()}>
              Retry
            </Button>
          </Row>
        </Feedback>
      ) : (
        <Row gap="8" vertical="end" wrap>
          <Column maxWidth="20rem">
            <Input
              id="registration-opens"
              type="datetime-local"
              placeholder=" " // keeps the label above the browser's own date hint
              label="Date and time (New York)"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Column>
          <Button variant="secondary" loading={save.isPending} disabled={!changed || !iso} onClick={() => iso && save.mutate(iso)}>
            Save
          </Button>
        </Row>
      )}
      <Text textVariant="body-default-s" onBackground="neutral-weak">
        Applies to sessions and site crawls. Before this time people can browse but not register, and meeting links stay
        hidden. Sessions also need their 2027 dates applied. A time in the past opens registration right away.
      </Text>
    </Column>
  );
}
