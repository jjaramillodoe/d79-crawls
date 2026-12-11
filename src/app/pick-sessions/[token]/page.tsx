'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Column,
  Dialog,
  Feedback,
  Heading,
  Icon,
  Input,
  RadioGroup,
  Row,
  Tag,
  Text,
  type IconName,
} from '@once-ui-system/core';
import { LoadingState, PageFrame } from '@/components/PageShell';
import { StatusPage } from '@/components/StatusPage';
import { coordinationNote, deadlineLabel, slotLabel } from '@/lib/sessionPickFormat';
import type { PickFormState, ProgramPick, PublicSlot, SlotType } from '@/types/sessionPick';

class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new HttpError(data.message || 'Something went wrong. Try again.', response.status);
  return data as T;
}

const EMAIL = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

const TYPE_INFO: Record<SlotType, { title: string; icon: IconName }> = {
  daytime: { title: 'Daytime session', icon: 'light' },
  evening: { title: 'Evening session', icon: 'dark' },
};

export default function PickSessionsPage() {
  const { token } = useParams<{ token: string }>();
  const url = `/api/session-picks/${encodeURIComponent(token)}`;
  const state = useQuery<PickFormState, HttpError>({
    queryKey: ['session-picks', token],
    queryFn: () => call<PickFormState>(url),
    retry: (count, error) => error.status >= 500 && count < 1,
  });

  if (state.isLoading) return <LoadingState label="Loading your form..." />;

  if (state.error?.status === 404) {
    return (
      <StatusPage
        icon="link"
        title="This link doesn't work"
        description="Check that you opened the whole link from your email. If it still doesn't work, contact the District 79 team for a new one."
        action={
          <Button href="/" variant="secondary" prefixIcon="home">
            Go to the home page
          </Button>
        }
      />
    );
  }

  if (state.isError || !state.data) {
    return (
      <PageFrame maxWidth="40rem">
        <Feedback tone="danger" title="Couldn't load the form" description={state.error?.message}>
          <Row marginTop="12">
            <Button
              variant="secondary"
              size="s"
              prefixIcon="refresh"
              loading={state.isFetching}
              onClick={() => state.refetch()}
            >
              Retry
            </Button>
          </Row>
        </Feedback>
      </PageFrame>
    );
  }

  const data = state.data;
  const note = coordinationNote(data.programName);
  return (
    <PageFrame maxWidth="40rem">
      <Column gap="12">
        <Row gap="8" wrap>
          <Tag tone="brand" prefixIcon="calendar" label="Info sessions · February 2027" />
          {data.deadline && !data.closed && data.picks.length === 0 && (
            <Tag tone="warning" prefixIcon="hourglass" label={`Due ${deadlineLabel(data.deadline)}`} />
          )}
        </Row>
        <Heading as="h1" textVariant="display-strong-s">
          {data.programName}
        </Heading>
      </Column>

      {note && !data.closed && data.picks.length === 0 && (
        <Feedback tone="brand" title={note.title} description={note.description} />
      )}

      {data.picks.length > 0 ? (
        <Confirmed state={data} />
      ) : data.closed ? (
        <Feedback
          tone="neutral"
          title="Picks are closed"
          description="The deadline has passed. The District 79 team will confirm your session times."
        />
      ) : (
        <PickForm state={data} url={url} queryKey={['session-picks', token]} />
      )}
    </PageFrame>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <Column background="surface" border radius="l" shadow="m" padding="24" gap="24" s={{ padding: '16' }}>
      {children}
    </Column>
  );
}

function Confirmed({ state }: { state: PickFormState }) {
  const random = state.picks.some((p) => p.source === 'random');
  return (
    <Panel>
      <Row gap="12" vertical="center">
        <Icon name="lock" onBackground="success-medium" />
        <Heading as="h2" textVariant="heading-strong-m">
          Your sessions are locked in
        </Heading>
      </Row>
      <Column gap="12">
        {(['daytime', 'evening'] as const).map((type) => {
          const pick = state.picks.find((p) => p.type === type);
          return pick ? <PickRow key={type} pick={pick} /> : null;
        })}
      </Column>
      <Text onBackground="neutral-weak" textVariant="body-default-s">
        {random
          ? 'No picks arrived by the deadline, so these times were assigned at random from the open slots.'
          : state.submittedBy
            ? `Submitted by ${state.submittedBy.name} (${state.submittedBy.email}).`
            : null}{' '}
        To change a time, contact the District 79 team.
      </Text>
    </Panel>
  );
}

function PickRow({ pick }: { pick: Pick<ProgramPick, 'type' | 'date' | 'time'> }) {
  const info = TYPE_INFO[pick.type];
  return (
    <Row gap="12" vertical="center" padding="12" radius="m" border="neutral-alpha-medium">
      <Icon name={info.icon} onBackground="brand-medium" />
      <Column gap="2">
        <Text textVariant="label-strong-s" onBackground="neutral-weak">
          {info.title}
        </Text>
        <Text textVariant="body-strong-m">{slotLabel(pick)}</Text>
      </Column>
    </Row>
  );
}

function PickForm({ state, url, queryKey }: { state: PickFormState; url: string; queryKey: string[] }) {
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState<Record<SlotType, string>>({ daytime: '', evening: '' });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const submit = useMutation<PickFormState, HttpError>({
    mutationFn: () =>
      call<PickFormState>(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          daytimeSlotId: choice.daytime,
          eveningSlotId: choice.evening,
        }),
      }),
    onSuccess: (next) => {
      setConfirming(false);
      queryClient.setQueryData(queryKey, next);
    },
    onError: async (error) => {
      setConfirming(false);
      if (error.status === 409 || error.status === 403) {
        // Someone took a slot, or the round closed: show the current state and
        // drop any choice that's no longer free.
        const next = await queryClient.fetchQuery<PickFormState>({ queryKey });
        const free = (id: string) => next.slots.some((s) => s._id === id && !s.taken);
        setChoice((c) => ({ daytime: free(c.daytime) ? c.daytime : '', evening: free(c.evening) ? c.evening : '' }));
      }
    },
  });

  const errors = {
    daytime: choice.daytime ? undefined : 'Choose a daytime slot.',
    evening: choice.evening ? undefined : 'Choose an evening slot.',
    name: name.trim() ? undefined : 'Enter your name.',
    email: EMAIL.test(email.trim()) ? undefined : 'Enter a valid email address.',
  };
  const valid = Object.values(errors).every((e) => !e);
  const chosen = (type: SlotType) => state.slots.find((s) => s._id === choice[type]);

  return (
    <Panel>
      <Column gap="8">
        <Text>
          Choose one daytime and one evening time for your program&apos;s information session. Each time slot goes to
          one program only, first come, first served.
        </Text>
        <Text onBackground="neutral-weak" textVariant="body-default-s">
          You can answer once. Your picks lock as soon as you submit.
          {state.deadline
            ? ` Programs that haven't picked by ${deadlineLabel(state.deadline)} get times assigned at random.`
            : " Programs that don't pick by the deadline get times assigned at random."}
        </Text>
      </Column>

      {submit.error && (
        <Feedback tone="danger" title="Your picks weren't saved" description={submit.error.message} />
      )}

      {(['daytime', 'evening'] as const).map((type) => (
        <SlotGroup
          key={type}
          type={type}
          slots={state.slots.filter((s) => s.type === type)}
          value={choice[type]}
          onChange={(id) => setChoice((c) => ({ ...c, [type]: id }))}
          error={showErrors ? errors[type] : undefined}
        />
      ))}

      <Column gap="16">
        <Input
          id="pick-name"
          label="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          errorMessage={showErrors ? errors.name : undefined}
        />
        <Input
          id="pick-email"
          type="email"
          label="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          errorMessage={showErrors ? errors.email : undefined}
        />
      </Column>

      <Row horizontal="end">
        <Button
          prefixIcon="lock"
          onClick={() => {
            setShowErrors(true);
            if (valid) setConfirming(true);
          }}
        >
          Review and lock in
        </Button>
      </Row>

      <Dialog
        open={confirming}
        onClose={() => !submit.isPending && setConfirming(false)}
        title="Lock in these times?"
        description={`You can't change them after this. They become ${state.programName}'s sessions for 2027.`}
        footer={
          <Row fillWidth horizontal="end" gap="8">
            <Button variant="secondary" disabled={submit.isPending} onClick={() => setConfirming(false)}>
              Go back
            </Button>
            <Button prefixIcon="lock" loading={submit.isPending} onClick={() => submit.mutate()}>
              Lock in
            </Button>
          </Row>
        }
      >
        <Column gap="12">
          {(['daytime', 'evening'] as const).map((type) => {
            const slot = chosen(type);
            return slot ? <PickRow key={type} pick={slot} /> : null;
          })}
        </Column>
      </Dialog>
    </Panel>
  );
}

function SlotGroup({
  type,
  slots,
  value,
  onChange,
  error,
}: {
  type: SlotType;
  slots: PublicSlot[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const info = TYPE_INFO[type];
  const open = slots.filter((s) => !s.taken).length;
  return (
    <Column gap="12">
      <Row gap="8" vertical="center" horizontal="between" wrap>
        <Row gap="8" vertical="center">
          <Icon name={info.icon} onBackground="brand-medium" />
          <Heading as="h2" textVariant="heading-strong-s">
            {info.title}
          </Heading>
        </Row>
        <Text textVariant="label-default-s" onBackground="neutral-weak">
          {open} of {slots.length} open
        </Text>
      </Row>
      <RadioGroup
        aria-label={info.title}
        name={type}
        value={value}
        onValueChange={onChange}
        error={Boolean(error)}
        errorMessage={error}
        options={slots.map((s) => ({
          value: s._id,
          label: slotLabel(s),
          description: s.taken ? 'Taken by another program' : undefined,
          disabled: s.taken,
        }))}
      />
    </Column>
  );
}
