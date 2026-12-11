'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Column,
  Dialog,
  Feedback,
  Input,
  Row,
  SegmentedControl,
  Table,
  Tag,
  Text,
  useToast,
  type TableColumn,
} from '@once-ui-system/core';
import { inviteEmail, mailtoLink, pickLink } from '@/lib/pickInvite';
import { deadlineLabel, slotLabel, slotShort } from '@/lib/sessionPickFormat';
import { simulatePicks } from '@/lib/simulatePicks';
import type { AdminPickState, AdminSlot, SlotType } from '@/types/sessionPick';
import { TwoLineCell } from './cells';
import { SessionsCalendar } from './SessionsCalendar';

const ENDPOINT = '/api/admin/session-picks';
const QUERY_KEY = ['admin-session-picks'];

async function send<T>(method: string, body?: unknown): Promise<T> {
  const response = await fetch(ENDPOINT, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data as T;
}

export const useSessionPicks = () =>
  useQuery<AdminPickState>({ queryKey: QUERY_KEY, queryFn: () => send<AdminPickState>('GET'), retry: 1 });

interface ProgramRow {
  programName: string;
  token: string;
  daytime?: AdminSlot;
  evening?: AdminSlot;
}

/** "2027-02-23T14:30" in the browser's time zone, for a datetime-local input. */
function toLocalInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Pending = { kind: 'assign' } | { kind: 'apply' } | { kind: 'reset' } | { kind: 'release'; programName: string } | null;

export function SessionPicksTab() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const picks = useSessionPicks();
  const [deadline, setDeadline] = useState('');
  const [pending, setPending] = useState<Pending>(null);
  const [emailFor, setEmailFor] = useState<string | null>(null);
  const [view, setView] = useState<'table' | 'calendar'>('table');
  // Pretend picks for the calendar only; they never leave this page.
  const [testPicks, setTestPicks] = useState<AdminSlot[]>([]);

  useEffect(() => {
    setDeadline(toLocalInput(picks.data?.deadline ?? null));
  }, [picks.data?.deadline]);

  const rows = useMemo<ProgramRow[]>(() => {
    const data = picks.data;
    if (!data) return [];
    return data.invites.map(({ programName, token }) => ({
      programName,
      token,
      daytime: data.slots.find((s) => s.programName === programName && s.type === 'daytime'),
      evening: data.slots.find((s) => s.programName === programName && s.type === 'evening'),
    }));
  }, [picks.data]);

  const onDone = (state: AdminPickState, message: string) => {
    setTestPicks([]);
    queryClient.setQueryData(QUERY_KEY, state);
    // Applying moves the Session records, so the Sessions tab needs a refresh too.
    queryClient.invalidateQueries({ queryKey: ['admin-sessions'] });
    addToast({ tone: 'success', message });
  };
  const onError = (error: Error) => addToast({ tone: 'danger', message: error.message });

  const saveDeadline = useMutation({
    mutationFn: (value: string | null) => send<AdminPickState>('PATCH', { deadline: value }),
    onSuccess: (state) => onDone(state, state.deadline ? 'Deadline saved.' : 'Deadline cleared.'),
    onError,
  });

  const act = useMutation({
    mutationFn: (p: NonNullable<Pending>) =>
      send<{ state: AdminPickState; assigned?: number; updated?: number; created?: number }>(
        'POST',
        p.kind === 'release' ? { action: 'release', programName: p.programName } : { action: p.kind },
      ),
    onSuccess: (result, p) => {
      const message =
        p.kind === 'assign'
          ? `Picks closed. Assigned ${result.assigned ?? 0} slot${result.assigned === 1 ? '' : 's'} at random.`
          : p.kind === 'apply'
            ? `Updated ${result.updated ?? 0} sessions${result.created ? `, created ${result.created}` : ''}.`
            : p.kind === 'reset'
              ? 'Round reset. Set a deadline before you email the principals.'
              : `Released ${p.programName}'s picks.`;
      onDone(result.state, message);
    },
    onError,
    onSettled: () => setPending(null),
  });

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast({ tone: 'success', message: `Copied ${what}.` });
    } catch {
      addToast({ tone: 'danger', message: "Couldn't copy. Copy it from the table instead." });
    }
  };

  if (picks.isError) {
    return (
      <Feedback tone="danger" title="Couldn't load session picks" description="Check your connection and try again.">
        <Row marginTop="12">
          <Button variant="secondary" size="s" prefixIcon="refresh" loading={picks.isFetching} onClick={() => picks.refetch()}>
            Retry
          </Button>
        </Row>
      </Feedback>
    );
  }

  const data = picks.data;
  const answered = rows.filter((r) => r.daytime?.source === 'principal').length;
  const complete = rows.length > 0 && rows.every((r) => r.daytime && r.evening);

  const held = (data?.slots ?? []).filter((s) => s.programName);
  // A refetch may bring real picks in: they win over a pretend pick for the same slot or program.
  const pretend = testPicks.filter(
    (t) => !held.some((s) => s._id === t._id || (s.programName === t.programName && s.type === t.type)),
  );
  const calendarSessions = [...held, ...pretend].map((s) => ({
    _id: s._id,
    programName: s.programName ?? '',
    sessionDate: s.date,
    sessionTime: s.time,
    sessionType: s.type,
    capacity: 0,
  }));
  const runTest = () => {
    if (!data) return;
    setTestPicks(simulatePicks(data.slots, data.programs));
    setView('calendar');
  };

  const emailIndex = rows.findIndex((r) => r.programName === emailFor);
  const emailRow = rows[emailIndex];
  const nextRow = rows[emailIndex + 1];
  const email = emailRow
    ? inviteEmail(emailRow.programName, pickLink(emailRow.token), data?.deadline ?? null)
    : null;

  const slotCell = (type: SlotType) => (r: ProgramRow) => {
    const slot = r[type];
    if (!slot) return <Text onBackground="neutral-weak">Not picked</Text>;
    return (
      <Column gap="4">
        <Text textVariant="body-default-s">{slotLabel(slot)}</Text>
        {slot.source === 'random' && (
          <Row>
            <Tag size="s" tone="warning" prefixIcon="refresh">
              Random
            </Tag>
          </Row>
        )}
      </Column>
    );
  };

  const columns: TableColumn<ProgramRow>[] = [
    {
      key: 'programName',
      header: 'Program',
      cell: (r) => (
        <Column gap="4">
          <Text textVariant="label-strong-s">{r.programName}</Text>
          {/* Stands in for the slot columns, which the table hides on a phone. */}
          <Column hide s={{ hide: false }} textVariant="body-default-s" onBackground="neutral-weak">
            {(['daytime', 'evening'] as const).map((type) => {
              const slot = r[type];
              return (
                <Text key={type}>
                  {type === 'daytime' ? 'Day: ' : 'Evening: '}
                  {slot ? `${slotShort(slot)}${slot.source === 'random' ? ' (random)' : ''}` : 'Not picked'}
                </Text>
              );
            })}
          </Column>
        </Column>
      ),
    },
    { key: 'daytime', header: 'Daytime', hide: { s: true }, cell: slotCell('daytime') },
    { key: 'evening', header: 'Evening', hide: { s: true }, cell: slotCell('evening') },
    {
      key: 'pickedBy',
      header: 'Picked by',
      hide: { m: true },
      cell: (r) =>
        r.daytime?.source === 'principal' ? (
          <TwoLineCell main={r.daytime.pickedByName ?? ''} detail={r.daytime.pickedByEmail ?? undefined} />
        ) : (
          <Text onBackground="neutral-weak">—</Text>
        ),
    },
  ];

  const pendingCopy = {
    assign: {
      title: 'Close picks and draw the rest?',
      description:
        'The form stops taking answers now, and every program without slots gets random ones from those still open.',
      label: 'Close and draw',
    },
    apply: {
      title: 'Apply picks to sessions?',
      description:
        "Each program's daytime and evening Session records move to the picked dates and times. Meeting links and registrations stay attached.",
      label: 'Apply to sessions',
    },
    release: {
      title: 'Release these picks?',
      description:
        "This frees the program's two slots so its principal can pick again while the form is open. Other programs can take those slots in the meantime.",
      label: 'Release',
    },
    reset: {
      title: 'Reset the whole round?',
      description: `This clears every program's picks and the deadline.${
        data?.appliedAt ? ' Sessions go back to the dates and times they had before the picks were applied.' : ''
      } Each program keeps the same link. Use it to start fresh after a test.`,
      label: 'Reset round',
    },
  };
  const confirm = pending ? pendingCopy[pending.kind] : null;

  return (
    <Column gap="24">
      <Column gap="16" padding="16" radius="l" border="neutral-alpha-medium">
        <Row gap="8" vertical="center" wrap>
          {data && (
            <Tag tone={data.closed ? 'neutral' : 'success'} prefixIcon={data.closed ? 'lock' : 'lockOpen'}>
              {data.closed ? 'Closed' : 'Open'}
            </Tag>
          )}
          <Text onBackground="neutral-weak">
            {answered} of {rows.length} principals have picked
            {data?.deadline ? ` · due ${deadlineLabel(data.deadline)}` : ' · no deadline set'}
            {data?.appliedAt ? ` · applied to sessions ${new Date(data.appliedAt).toLocaleDateString()}` : ''}
          </Text>
        </Row>
        <Row gap="8" vertical="end" wrap>
          <Column maxWidth="20rem">
            <Input
              id="pick-deadline"
              type="datetime-local"
              placeholder=" " // keeps the label above the browser's own date hint
              label="Deadline (your time zone)"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </Column>
          <Button
            variant="secondary"
            loading={saveDeadline.isPending}
            disabled={!deadline || deadline === toLocalInput(data?.deadline ?? null)}
            onClick={() => saveDeadline.mutate(new Date(deadline).toISOString())}
          >
            Save deadline
          </Button>
          {data?.deadline && (
            <Button variant="tertiary" disabled={saveDeadline.isPending} onClick={() => saveDeadline.mutate(null)}>
              Clear
            </Button>
          )}
        </Row>
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          After the deadline, programs that haven&apos;t picked get random slots the next time anyone opens the form or
          this tab.
        </Text>
        <Row gap="8" wrap>
          <Button
            variant="secondary"
            size="s"
            prefixIcon="copy"
            disabled={!rows.length}
            onClick={() => copy(rows.map((r) => `${r.programName}: ${pickLink(r.token)}`).join('\n'), 'all links')}
          >
            Copy all links
          </Button>
          <Button
            variant="secondary"
            size="s"
            prefixIcon="refresh"
            disabled={!data || complete}
            onClick={() => setPending({ kind: 'assign' })}
          >
            Close and draw the rest
          </Button>
          <Button size="s" prefixIcon="calendar" disabled={!complete} onClick={() => setPending({ kind: 'apply' })}>
            Apply to sessions
          </Button>
          <Button
            variant="tertiary"
            tone="danger"
            size="s"
            disabled={!data || !(data.deadline || data.closed || data.appliedAt || data.slots.some((s) => s.programName))}
            onClick={() => setPending({ kind: 'reset' })}
          >
            Reset round
          </Button>
        </Row>
      </Column>

      <Row horizontal="between" vertical="center" gap="12" wrap>
        <SegmentedControl
          aria-label="Session picks view"
          fillWidth={false}
          value={view}
          onValueChange={(value) => setView(value as 'table' | 'calendar')}
          buttons={[
            { value: 'table', label: 'Table', prefixIcon: 'list' },
            { value: 'calendar', label: 'Calendar preview', prefixIcon: 'calendar' },
          ]}
        />
        <Row gap="8" wrap>
          {pretend.length > 0 && (
            <Button variant="tertiary" size="s" onClick={() => setTestPicks([])}>
              Clear test
            </Button>
          )}
          <Button variant="secondary" size="s" prefixIcon="refresh" disabled={!data || complete} onClick={runTest}>
            {pretend.length > 0 ? 'Test again' : 'Test random picks'}
          </Button>
        </Row>
      </Row>

      {view === 'calendar' && (
        <Column gap="16">
          {pretend.length > 0 ? (
            <Feedback
              tone="warning"
              title="Test only: nothing is saved"
              description={`${held.length > 0 ? `${pretend.length} of these ${calendarSessions.length}` : `All ${pretend.length}`} times are random, as if the principals had picked them. The public and the principals can't see them.`}
            />
          ) : (
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              {held.length > 0
                ? 'These are the times picked so far. Use Test random picks to fill in the rest without saving.'
                : 'No program has picked yet. Use Test random picks to see how a full week could look, without saving.'}
            </Text>
          )}
          {calendarSessions.length > 0 && <SessionsCalendar sessions={calendarSessions} />}
        </Column>
      )}

      {view === 'table' && (
        <Table
          aria-label="Session picks by program"
          columns={columns}
          rows={rows}
          getRowId={(r) => r.programName}
          loading={picks.isLoading}
          actions={[
            {
              icon: 'mail',
              tooltip: 'Invitation email',
              onClick: (r) => setEmailFor(r.programName),
            },
            { icon: 'copy', tooltip: 'Copy form link', onClick: (r) => copy(pickLink(r.token), `${r.programName}'s link`) },
            {
              icon: 'lockOpen',
              tooltip: 'Release picks',
              tone: 'danger',
              onClick: (r) => {
                if (!(r.daytime || r.evening)) {
                  addToast({ tone: 'neutral', message: `${r.programName} hasn't picked yet.` });
                } else if (data?.closed) {
                  addToast({ tone: 'neutral', message: 'Picks are closed. Set a later deadline to reopen, then release.' });
                } else {
                  setPending({ kind: 'release', programName: r.programName });
                }
              },
            },
          ]}
        />
      )}

      <Dialog
        open={email !== null}
        onClose={() => setEmailFor(null)}
        title={`Email for ${emailRow?.programName ?? ''}`}
        description={`Email ${emailIndex + 1} of ${rows.length}. Add the principal's address and send it from your own email.`}
        footer={
          email && (
            <Row fillWidth horizontal="end" gap="8" wrap>
              {nextRow && (
                <Button variant="tertiary" suffixIcon="arrowRight" onClick={() => setEmailFor(nextRow.programName)}>
                  Next program
                </Button>
              )}
              <Button variant="secondary" prefixIcon="copy" onClick={() => copy(email.subject, 'the subject')}>
                Copy subject
              </Button>
              <Button variant="secondary" prefixIcon="copy" onClick={() => copy(email.body, 'the email')}>
                Copy email
              </Button>
              <Button href={mailtoLink(email)} prefixIcon="mail">
                Open in email app
              </Button>
            </Row>
          )
        }
      >
        {email && (
          <Column gap="16">
            {!data?.deadline && (
              <Feedback
                tone="warning"
                title="No deadline set"
                description="Save a deadline first so the email can tell the principal when to choose by."
              />
            )}
            <Column gap="4">
              <Text textVariant="label-default-s" onBackground="neutral-weak">
                Subject
              </Text>
              <Text textVariant="body-strong-m">{email.subject}</Text>
            </Column>
            <Column padding="16" radius="m" border="neutral-alpha-medium">
              <Text textVariant="body-default-s" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {email.body}
              </Text>
            </Column>
          </Column>
        )}
      </Dialog>

      <Dialog
        open={confirm !== null}
        onClose={() => !act.isPending && setPending(null)}
        title={confirm?.title ?? ''}
        description={
          pending?.kind === 'release' ? `${pending.programName}: ${confirm?.description}` : confirm?.description
        }
        footer={
          <Row fillWidth horizontal="end" gap="8">
            <Button variant="secondary" disabled={act.isPending} onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              tone={pending?.kind === 'release' || pending?.kind === 'reset' ? 'danger' : undefined}
              loading={act.isPending}
              onClick={() => pending && act.mutate(pending)}
            >
              {confirm?.label}
            </Button>
          </Row>
        }
      />
    </Column>
  );
}
