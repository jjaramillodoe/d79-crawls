'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import {
  Button,
  Column,
  EmptyState,
  Feedback,
  Heading,
  Row,
  SegmentedControl,
  Skeleton,
  Text,
  useToast,
} from '@once-ui-system/core';
import { BackLink, PageFrame } from '@/components/PageShell';

class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function requestJson<T>(url: string, init: RequestInit | undefined, fallback: string): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new HttpError(data.message || fallback, response.status);
  }
  return response.json();
}

const statusOf = (error: unknown) => (error instanceof HttpError ? error.status : undefined);

/**
 * One admin record. Middleware already guards /admin, and the API checks the
 * cookie again: a 401 here means the session ended, so go to the login page.
 */
export function useAdminRecord<T>(queryKey: string[], url: string, noun: string) {
  const router = useRouter();
  const query = useQuery<T>({
    queryKey,
    queryFn: () => requestJson<T>(url, undefined, `Failed to load the ${noun}`),
    // A missing record or an ended session won't fix itself by retrying.
    retry: (count, error) => ![401, 404].includes(statusOf(error) ?? 0) && count < 1,
  });
  const unauthorized = statusOf(query.error) === 401;
  useEffect(() => {
    if (unauthorized) router.replace('/admin/login');
  }, [unauthorized, router]);
  return query;
}

/** PATCHes the record, refreshes the given lists, then returns to the dashboard. */
export function useSaveRecord<TBody>(url: string, invalidate: string[][], noun: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  return useMutation({
    mutationFn: (body: TBody) =>
      requestJson(
        url,
        { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
        `Failed to save the ${noun}`,
      ),
    onSuccess: async () => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      addToast({ tone: 'success', message: `Saved the ${noun}.` });
      router.push('/admin');
    },
  });
}

/**
 * Back link, title, and the record's loading / not-found / error states;
 * `children` renders once the record has loaded.
 */
export function DetailShell<T>({
  title,
  subtitle,
  noun,
  query,
  children,
}: {
  title: string;
  subtitle?: (record: T) => ReactNode;
  noun: string;
  query: UseQueryResult<T>;
  children: (record: T) => ReactNode;
}) {
  const status = statusOf(query.error);

  let body: ReactNode;
  if (query.isPending && !query.isError) {
    body = (
      <Column {...surface} gap="24" aria-busy="true" aria-label={`Loading the ${noun}`}>
        {[0, 1, 2, 3].map((i) => (
          <Column key={i} gap="8">
            <Skeleton shape="line" size="s" width="8rem" delay={i * 80} />
            <Skeleton shape="block" height="48" delay={i * 80} />
          </Column>
        ))}
      </Column>
    );
  } else if (status === 401) {
    body = null; // redirecting to the login page
  } else if (status === 404 || status === 400) {
    body = (
      <Column {...surface}>
        <EmptyState
          icon="search"
          title={`This ${noun} doesn't exist`}
          description="It may have been deleted. Go back to the dashboard to find it."
          action={
            <Button href="/admin" variant="secondary" prefixIcon="arrowLeft">
              Back to Admin Dashboard
            </Button>
          }
        />
      </Column>
    );
  } else if (query.isError) {
    body = (
      <Feedback tone="danger" title={`Couldn't load the ${noun}`} description={query.error.message}>
        <Row marginTop="12">
          <Button
            variant="secondary"
            size="s"
            prefixIcon="refresh"
            loading={query.isFetching}
            onClick={() => query.refetch()}
          >
            Retry
          </Button>
        </Row>
      </Feedback>
    );
  } else {
    // Details and form side by side on wide screens, stacked on small ones.
    body = (
      <Row fillWidth gap="24" vertical="start" s={{ direction: 'column' }}>
        {children(query.data as T)}
      </Row>
    );
  }

  return (
    <PageFrame maxWidth="xl">
      <BackLink href="/admin" label="Back to Admin Dashboard" />
      <Column gap="8">
        <Heading as="h1" textVariant="display-strong-s">
          {title}
        </Heading>
        {subtitle && query.data !== undefined && (
          <Text onBackground="neutral-weak">{subtitle(query.data)}</Text>
        )}
      </Column>
      {body}
    </PageFrame>
  );
}

/** The raised panel the detail pages put their form and facts on. */
export const surface = {
  background: 'surface',
  border: true,
  radius: 'l',
  shadow: 'm',
  padding: '32',
  s: { padding: '20' },
} as const;

/** Read-only facts as label / value rows. */
export function Facts({ title, items }: { title: string; items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <Column {...surface} flex={1} fillWidth gap="16">
      <Heading as="h2" textVariant="heading-strong-m">
        {title}
      </Heading>
      <Column as="dl" gap="12">
        {items.map(({ label, value }) => (
          <Row key={label} gap="16" s={{ direction: 'column', gap: '4' }}>
            <Column as="dt" width="8rem" s={{ width: '100%' }} textVariant="label-default-s" onBackground="neutral-weak">
              {label}
            </Column>
            <Column as="dd" flex={1} textVariant="body-default-m">
              {value || '-'}
            </Column>
          </Row>
        ))}
      </Column>
    </Column>
  );
}

/**
 * A label (and optional hint) over a control that has no label of its own, such
 * as a SegmentedControl or the rich text editor. The control gets `aria-labelledby={labelId}`.
 */
export function LabeledControl({
  labelId,
  label,
  description,
  children,
}: {
  labelId: string;
  label: string;
  description?: string;
  children: ReactNode;
  /** Read by a parent Form: how many of its columns this takes. */
  span?: number;
}) {
  return (
    <Column gap="8">
      <Text id={labelId} textVariant="label-default-s" onBackground="neutral-medium">
        {label}
      </Text>
      {children}
      {description && (
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {description}
        </Text>
      )}
    </Column>
  );
}

/** A grid cell for a Form child that has no `span` prop of its own, such as a Checkbox. */
export function FormCell({ children }: { children: ReactNode; /** Read by a parent Form. */ span?: number }) {
  return <Column vertical="center">{children}</Column>;
}

export type RegistrationStatusValue = 'CONFIRMED' | 'CANCELLED';

/** Confirmed / Cancelled, always both shown. */
export function StatusField({
  value,
  onChange,
}: {
  value: RegistrationStatusValue;
  onChange: (value: RegistrationStatusValue) => void;
  /** Read by a parent Form: how many of its columns this takes. */
  span?: number;
}) {
  return (
    <LabeledControl labelId="status-label" label="Status">
      <SegmentedControl
        aria-labelledby="status-label"
        value={value}
        onValueChange={(next) => onChange(next as RegistrationStatusValue)}
        buttons={[
          { value: 'CONFIRMED', label: 'Confirmed', prefixIcon: 'checkCircle' },
          { value: 'CANCELLED', label: 'Cancelled', prefixIcon: 'close' },
        ]}
      />
    </LabeledControl>
  );
}

/** Save, Cancel and (optionally) Delete, with the save or delete error above them. */
export function FormActions({
  saving,
  error,
  onDelete,
  deleting,
}: {
  saving: boolean;
  error?: Error | null;
  onDelete?: () => void;
  deleting?: boolean;
  /** Read by a parent Form: how many of its columns this takes. */
  span?: number;
}) {
  return (
    <Column gap="16">
      {error && <Feedback tone="danger" title="Couldn't save" description={error.message} />}
      <Row gap="8" horizontal="between" wrap>
        <Row gap="8">
          <Button type="submit" prefixIcon="check" loading={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
          <Button href="/admin" variant="secondary">
            Cancel
          </Button>
        </Row>
        {onDelete && (
          <Button variant="secondary" tone="danger" prefixIcon="trash" loading={deleting} onClick={onDelete}>
            Delete
          </Button>
        )}
      </Row>
    </Column>
  );
}
