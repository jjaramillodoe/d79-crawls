'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Column,
  EmptyState,
  Feedback,
  Heading,
  Icon,
  Row,
  StatTile,
  Tag,
  Text,
} from '@once-ui-system/core';
import { BackLink, LoadingState, PageFrame } from '@/components/PageShell';

interface Program {
  _id: string;
  name: string;
  description?: string;
  website?: string;
}

export default function AllProgramsPage() {
  const { data: programs, isLoading, error, refetch, isFetching } = useQuery<Program[]>({
    queryKey: ['programs'],
    queryFn: async () => {
      const response = await fetch('/api/programs');
      if (!response.ok) {
        throw new Error('Failed to fetch programs');
      }
      return response.json();
    },
  });

  if (isLoading) {
    return <LoadingState label="Loading programs..." />;
  }

  if (error) {
    return (
      <PageFrame maxWidth="40rem">
        <BackLink />
        <Feedback
          tone="danger"
          title="Error loading programs"
          description="We couldn't load the D79 programs. Please try again."
        >
          <Row marginTop="12">
            <Button variant="secondary" size="s" prefixIcon="refresh" loading={isFetching} onClick={() => refetch()}>
              Retry
            </Button>
          </Row>
        </Feedback>
      </PageFrame>
    );
  }

  if (!programs || programs.length === 0) {
    return (
      <PageFrame maxWidth="40rem">
        <Column background="surface" border radius="xl" padding="40">
          <EmptyState
            icon="video"
            title="No programs available"
            description="Programs will be listed here once sessions are scheduled."
            action={
              <Button href="/" variant="secondary" prefixIcon="arrowLeft">
                Back to Home
              </Button>
            }
          />
        </Column>
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <BackLink />

      {/* Header */}
      <Column horizontal="center" gap="16">
        <Tag tone="brand" size="l" prefixIcon="sparkle" label="FEBRUARY 22 - FEBRUARY 25, 2027" />
        <Heading as="h1" textVariant="display-strong-l" onBackground="brand-strong" align="center">
          D79 Programs
        </Heading>
        <Text textVariant="body-default-xl" onBackground="brand-medium" align="center">
          Explore all available programs and register for sessions
        </Text>
        <Row gap="16" wrap horizontal="center" marginTop="8">
          <StatTile size="s" icon="people" label="Programs" value={programs.length} />
          <StatTile size="s" icon="video" label="Sessions" value={16} />
        </Row>
      </Column>

      {/* Programs: one panel, one row per program */}
      <Column as="ul" margin="0" padding="0" background="surface" border radius="xl" shadow="m" overflow="hidden">
        {programs.map((program, i) => (
          <Row
            as="li"
            key={program._id}
            borderTop={i > 0}
            padding="24"
            gap="20"
            vertical="center"
            s={{ direction: 'column', vertical: 'start' }}
          >
            <Icon name="video" box="solid" tone="brand" size="l" />
            <Column flex={1} gap="4">
              <Heading as="h2" textVariant="heading-strong-l" onBackground="brand-strong">
                {program.name}
              </Heading>
              <Text
                textVariant="body-default-s"
                onBackground="neutral-weak"
                style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
              >
                {program.description ?? 'View and register for all available sessions'}
              </Text>
            </Column>
            <Button
              href={`/allprograms/${program._id}`}
              variant="secondary"
              suffixIcon="arrowRight"
              aria-label={`View sessions for ${program.name}`}
            >
              View Sessions
            </Button>
          </Row>
        ))}
      </Column>

      {/* Call to action */}
      <Column background="brand-alpha-weak" border="brand-alpha-medium" radius="xl" padding="32" gap="16" horizontal="center">
        <Heading as="h2" textVariant="heading-strong-l" onBackground="brand-strong" align="center">
          Ready to Register?
        </Heading>
        <Text onBackground="brand-medium" align="center">
          Choose a program above to view available sessions and register
        </Text>
        <Button href="/" variant="secondary" prefixIcon="arrowLeft">
          Back to Home
        </Button>
      </Column>
    </PageFrame>
  );
}
