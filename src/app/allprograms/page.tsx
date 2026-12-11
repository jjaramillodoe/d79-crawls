'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Card,
  Column,
  EmptyState,
  Grid,
  Feedback,
  Heading,
  Icon,
  Row,
  StatTile,
  StatTiles,
  Text,
} from '@once-ui-system/core';
import { useRegistrationStatus } from '@/hooks/useRegistrationStatus';
import { opensLabel } from '@/lib/registrationFormat';
import { BackLink, LoadingState, PageFrame } from '@/components/PageShell';

interface Program {
  _id: string;
  name: string;
  /** Whether this year's session dates are set. */
  scheduled: boolean;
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

  const { data: registration } = useRegistrationStatus();

  if (isLoading) {
    return <LoadingState label="Loading programs..." />;
  }

  if (error) {
    return (
      <PageFrame maxWidth="xl">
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
      <PageFrame maxWidth="xl">
        <BackLink />
        <Column background="surface" border radius="l" shadow="m" padding="40">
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

  const anyScheduled = programs.some((program) => program.scheduled);

  return (
    <PageFrame maxWidth="xl">
      <BackLink />

      <Column gap="8">
        <Heading as="h1" textVariant="display-strong-s">
          D79 Programs
        </Heading>
        <Text onBackground="neutral-weak" textVariant="body-default-l">
          Info sessions run February 22 – 26, 2027.{' '}
          {anyScheduled
            ? registration && !registration.open
              ? `Registration opens ${opensLabel(registration.opensAt)}. Choose a program to see its sessions.`
              : 'Choose a program to see its sessions and register.'
            : 'Session times are coming soon. Choose a program to learn more.'}
        </Text>
      </Column>

      <StatTiles columns={3}>
        <StatTile icon="people" label="Programs" value={programs.length} />
        <StatTile icon="video" label="Sessions" value={programs.length * 2} hint="Daytime and evening" />
        <StatTile icon="calendar" label="Dates" value="Feb 22 – 26" hint="2027 · online" />
      </StatTiles>

      {/* Programs: one card each, two across on wide screens */}
      <Grid as="ul" columns="2" m={{ columns: '1' }} gap="16" margin="0" padding="0">
        {programs.map((program) => (
          <Column as="li" key={program._id}>
            <Card
              href={`/allprograms/${program._id}`}
              aria-label={program.scheduled ? `View sessions for ${program.name}` : `Learn more about ${program.name}`}
              direction="column"
              fill
              border="neutral-alpha-medium"
              radius="l"
              padding="24"
              gap="16"
              background="surface"
            >
              <Row gap="16" vertical="center">
                <Icon name="video" box tone="brand" size="m" />
                <Heading as="h2" textVariant="heading-strong-l">
                  {program.name}
                </Heading>
              </Row>
              <Text
                textVariant="body-default-s"
                onBackground="neutral-weak"
                style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
              >
                {program.description ?? 'View and register for all available sessions'}
              </Text>
              <Row gap="4" vertical="center" marginTop="auto">
                <Text textVariant="label-strong-s" onBackground="brand-medium">
                  {program.scheduled ? 'View sessions' : 'Learn more'}
                </Text>
                <Icon name="arrowRight" size="xs" onBackground="brand-medium" />
              </Row>
            </Card>
          </Column>
        ))}
      </Grid>
    </PageFrame>
  );
}
