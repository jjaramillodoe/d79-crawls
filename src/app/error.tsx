'use client';

import { useEffect } from 'react';
import { Button, Column, Feedback, Text } from '@once-ui-system/core';
import { StatusPage } from '@/components/StatusPage';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      icon="warning"
      title="Something went wrong"
      description="Sorry about that. Try again, or head back to the home page."
      action={
        <Button prefixIcon="refresh" onClick={() => reset()}>
          Try again
        </Button>
      }
      secondaryAction={
        <Button href="/" variant="secondary" prefixIcon="home">
          Return home
        </Button>
      }
    >
      {process.env.NODE_ENV === 'development' && (
        <Feedback tone="danger" title="Error details (development only)" description={error.message}>
          {error.stack && (
            <Column as="details" marginTop="8" gap="8">
              <Text as="summary" textVariant="label-default-s" style={{ cursor: 'pointer' }}>
                Stack trace
              </Text>
              <Column as="pre" maxHeight="12rem" overflow="auto" textVariant="code-default-xs" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {error.stack}
              </Column>
            </Column>
          )}
        </Feedback>
      )}
    </StatusPage>
  );
}
