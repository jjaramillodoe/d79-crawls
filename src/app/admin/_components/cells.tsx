import { Column, ProgressBar, Row, SegmentedControl, SmartLink, Tag, Text } from '@once-ui-system/core';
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

/**
 * "17 / 250" over a thin meter. The bar turns amber at 90% and red when full;
 * the count stays in text colour, with "Full" spelled out so colour isn't the only signal.
 */
export function CapacityCell({ count, capacity }: { count: number; capacity: number }) {
  const full = count >= capacity;
  const ratio = capacity > 0 ? count / capacity : 0;
  return (
    <Column gap="4" minWidth="6rem" maxWidth="10rem">
      <Row gap="4" vertical="center">
        <Text textVariant="label-strong-s" style={{ whiteSpace: 'nowrap' }}>
          {count} / {capacity}
        </Text>
        {full && (
          <Text textVariant="label-default-xs" onBackground="danger-medium">
            Full
          </Text>
        )}
      </Row>
      <ProgressBar
        value={Math.min(count, capacity)}
        max={Math.max(capacity, 1)}
        size="s"
        showLabel={false}
        aria-label={`${count} of ${capacity} seats taken`}
        barBackground={full ? 'danger-strong' : ratio >= 0.9 ? 'warning-strong' : 'brand-strong'}
      />
    </Column>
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
