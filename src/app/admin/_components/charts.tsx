'use client';

import { useState } from 'react';
import { Column, Row, Text } from '@once-ui-system/core';

// One series per chart, so every bar takes the same brand hue and there is no
// legend: the chart's title names what it counts. Bars are at most 24px thick,
// square at the baseline and rounded 4px at the data end.
const BAR = 'var(--brand-solid-strong)';

export interface BarDatum {
  label: string;
  value: number;
  /** Shown after the value, e.g. "of 250". */
  detail?: string;
  /** Draws the bar against this instead of the largest value. */
  max?: number;
}

/** Horizontal bars with the label and value printed, so the list doubles as its own table. */
export function BarList({
  data,
  ariaLabel,
  labelWidth = '14rem',
}: {
  data: BarDatum[];
  ariaLabel: string;
  /** Width of the label column on wide screens. */
  labelWidth?: `${number}rem`;
}) {
  const largest = Math.max(1, ...data.map((d) => d.max ?? d.value));
  if (data.length === 0) {
    return (
      <Text textVariant="body-default-s" onBackground="neutral-weak">
        Nothing to show yet.
      </Text>
    );
  }
  return (
    <Column as="ul" gap="12" padding="0" margin="0" aria-label={ariaLabel}>
      {data.map((d) => {
        const scale = d.max ?? largest;
        const share = scale > 0 ? Math.min(1, d.value / scale) : 0;
        return (
          <Row
            as="li"
            key={d.label}
            gap="16"
            vertical="center"
            s={{ direction: 'column', vertical: 'start', horizontal: 'start', gap: '4' }}
          >
            <Column width={labelWidth} minWidth={labelWidth} s={{ width: '100%', minWidth: '0' }}>
              <Text textVariant="body-default-s">{d.label}</Text>
            </Column>
            <Row flex={1} fillWidth vertical="center" gap="12">
              <Row flex={1} height="12" radius="xs" background="neutral-alpha-weak" overflow="hidden">
                <div
                  style={{
                    width: `${share * 100}%`,
                    minWidth: d.value > 0 ? 4 : 0,
                    background: BAR,
                    borderRadius: '0 4px 4px 0',
                  }}
                />
              </Row>
              <Column minWidth="5.5rem" horizontal="end">
                <Text textVariant="label-strong-s" align="right">
                  {d.value.toLocaleString()}
                  {d.detail ? (
                    <Text as="span" textVariant="body-default-xs" onBackground="neutral-weak">
                      {' '}
                      {d.detail}
                    </Text>
                  ) : null}
                </Text>
              </Column>
            </Row>
          </Row>
        );
      })}
    </Column>
  );
}

/**
 * Columns over time. Hover or focus a column for its date and count; the first
 * and last dates and the busiest day are labelled under the axis.
 */
export function ColumnChart({
  data,
  ariaLabel,
  formatLabel,
}: {
  data: Array<{ label: string; value: number }>;
  ariaLabel: string;
  formatLabel: (label: string) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <Text textVariant="body-default-s" onBackground="neutral-weak">
        No signups yet.
      </Text>
    );
  }
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.findIndex((d) => d.value === max);
  const labelled = new Set([0, data.length - 1, peak]);
  const shown = active ?? peak;

  return (
    <Column gap="8">
      <Text textVariant="body-default-s" onBackground="neutral-weak" aria-live="polite">
        {formatLabel(data[shown].label)}:{' '}
        <Text as="span" textVariant="label-strong-s" onBackground="neutral-strong">
          {data[shown].value} {data[shown].value === 1 ? 'signup' : 'signups'}
        </Text>
        {active === null ? ' (busiest day)' : ''}
      </Text>
      <Row
        role="list"
        aria-label={ariaLabel}
        height="160"
        vertical="end"
        gap="2"
        borderBottom="neutral-alpha-medium"
        onMouseLeave={() => setActive(null)}
      >
        {data.map((d, i) => (
          <Column
            key={d.label}
            role="listitem"
            tabIndex={0}
            aria-label={`${formatLabel(d.label)}: ${d.value}`}
            flex={1}
            fillHeight
            vertical="end"
            horizontal="center"
            cursor="interactive"
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
          >
            <div
              style={{
                width: '100%',
                maxWidth: 24,
                height: `${(d.value / max) * 100}%`,
                minHeight: d.value > 0 ? 2 : 0,
                background: BAR,
                opacity: active === null || active === i ? 1 : 0.45,
                borderRadius: '4px 4px 0 0',
              }}
            />
          </Column>
        ))}
      </Row>
      <Row gap="2">
        {data.map((d, i) => (
          <Row key={d.label} flex={1} horizontal="center" style={{ minWidth: 0, overflow: 'visible' }}>
            {labelled.has(i) && (
              <Text textVariant="body-default-xs" onBackground="neutral-weak" style={{ whiteSpace: 'nowrap' }}>
                {formatLabel(d.label)}
              </Text>
            )}
          </Row>
        ))}
      </Row>
    </Column>
  );
}
