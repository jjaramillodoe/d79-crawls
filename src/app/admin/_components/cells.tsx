import { Column, SegmentedControl, SmartLink, Tag, Text } from '@once-ui-system/core';
import { toTitleCase } from '@/lib/utils';
import type { EmailFilter, StatusFilter } from './types';

export function StatusTag({ status }: { status: string }) {
  const confirmed = status === 'CONFIRMED';
  return (
    <Tag size="s" tone={confirmed ? 'success' : 'danger'} prefixIcon={confirmed ? 'checkCircle' : 'close'}>
      {toTitleCase(status)}
    </Tag>
  );
}

export function EmailTag({ sent }: { sent: boolean | undefined }) {
  return sent ? (
    <Tag size="s" tone="success" prefixIcon="mail">
      Sent
    </Tag>
  ) : (
    <Tag size="s" tone="warning" prefixIcon="time">
      Pending
    </Tag>
  );
}

/**
 * A record's name linking to its edit page, with a second line under it.
 * `mobileDetail` is a third line shown only at s, standing in for the columns hidden there.
 */
export function NameCell({
  href,
  name,
  detail,
  mobileDetail,
}: {
  href: string;
  name: string;
  detail?: string;
  mobileDetail?: string;
}) {
  return (
    <Column gap="4">
      <SmartLink href={href}>{name}</SmartLink>
      {detail && (
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {detail}
        </Text>
      )}
      {mobileDetail && (
        <Column hide s={{ hide: false }} textVariant="body-default-s" onBackground="neutral-weak">
          {mobileDetail}
        </Column>
      )}
    </Column>
  );
}

/** A main line with a weaker line under it. */
export function TwoLineCell({ main, detail }: { main: string; detail?: string }) {
  return (
    <Column gap="4">
      <Text textVariant="body-default-m">{main}</Text>
      {detail && (
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          {detail}
        </Text>
      )}
    </Column>
  );
}

/** "12 / 30", red once full, green while there is room. */
export function CapacityCell({ count, capacity }: { count: number; capacity: number }) {
  return (
    <Text textVariant="label-strong-s" onBackground={count >= capacity ? 'danger-medium' : 'success-medium'}
      style={{ whiteSpace: 'nowrap' }}>
      {count} / {capacity}
    </Text>
  );
}

/** The date and time a record was created, short, with the full timestamp on hover. */
export function CreatedCell({ value }: { value: string }) {
  const date = new Date(value);
  return (
    <Text textVariant="body-default-s" title={date.toLocaleString()}>
      {date.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
    </Text>
  );
}

export function StatusFilterControl({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Filter by status"
      fillWidth={false}
      value={value}
      onValueChange={(next) => onChange(next as StatusFilter)}
      buttons={[
        { value: 'all', label: 'All statuses' },
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'cancelled', label: 'Cancelled' },
      ]}
    />
  );
}

export function EmailFilterControl({ value, onChange }: { value: EmailFilter; onChange: (value: EmailFilter) => void }) {
  return (
    <SegmentedControl
      aria-label="Filter by confirmation email"
      fillWidth={false}
      value={value}
      onValueChange={(next) => onChange(next as EmailFilter)}
      buttons={[
        { value: 'all', label: 'All emails' },
        { value: 'sent', label: 'Sent' },
        { value: 'pending', label: 'Pending' },
      ]}
    />
  );
}
