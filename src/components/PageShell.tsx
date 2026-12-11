import type { ReactNode } from 'react';
import { Column, Row, SmartLink, Spinner, Text } from '@once-ui-system/core';
import BackgroundPattern from '@/components/BackgroundPattern';

/** Centred public page with the asterisk pattern behind it. */
export function PageFrame({
  children,
  maxWidth = 'l',
}: {
  children: ReactNode;
  maxWidth?: 'l' | 'xl' | '40rem';
}) {
  return (
    <Column fillWidth horizontal="center" overflow="hidden" paddingX="16" paddingY="48" minHeight="100vh">
      <BackgroundPattern />
      {/* Comes after the absolutely positioned pattern, so it paints above it. */}
      <Column maxWidth={maxWidth} gap="32">
        {children}
      </Column>
    </Column>
  );
}

export function BackLink({ href = '/', label = 'Back to Home' }: { href?: string; label?: string }) {
  return (
    <Row>
      <SmartLink href={href} prefixIcon="arrowLeft">
        {label}
      </SmartLink>
    </Row>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <Column fillWidth center gap="16" minHeight="100vh">
      <Spinner size="l" />
      <Text onBackground="brand-medium">{label}</Text>
    </Column>
  );
}
