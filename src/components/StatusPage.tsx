import type { ReactNode } from 'react';
import { Column, EmptyState, Row, type IconName } from '@once-ui-system/core';
import BackgroundPattern from '@/components/BackgroundPattern';

/** A full-height page with one centred message: 404s, crashes. */
export function StatusPage({
  icon,
  title,
  description,
  action,
  secondaryAction,
  children,
}: {
  icon: IconName;
  title: string;
  description: string;
  action: ReactNode;
  secondaryAction?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Column as="main" fillWidth center overflow="hidden" paddingX="16" paddingY="48" minHeight="100vh">
      <BackgroundPattern />
      <Column
        maxWidth="40rem"
        gap="24"
        background="surface"
        border
        radius="xl"
        shadow="l"
        padding="40"
        s={{ padding: '24' }}
      >
        <EmptyState
          icon={icon}
          title={title}
          titleAs="h1"
          description={description}
          action={
            // One wrapping row, so the two buttons stack on a phone instead of
            // pushing the panel off-screen.
            <Row gap="8" wrap horizontal="center">
              {action}
              {secondaryAction}
            </Row>
          }
        />
        {children}
      </Column>
    </Column>
  );
}
