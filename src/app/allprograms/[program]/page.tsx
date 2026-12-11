'use client';

import { useState, use } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Column,
  EmptyState,
  Feedback,
  Grid,
  Heading,
  Icon,
  type IconName,
  Row,
  SmartLink,
  StatTile,
  StatTiles,
  Tag,
  Text,
} from '@once-ui-system/core';
import { useRegistrationStatus } from '@/hooks/useRegistrationStatus';
import { opensLabel } from '@/lib/registrationFormat';
import { formatDate, formatTime } from '@/lib/utils';
import SessionRegistrationModal from '@/components/SessionRegistrationModal';
import { BackLink, LoadingState, PageFrame } from '@/components/PageShell';
import { PROGRAM_DESCRIPTIONS } from '@/lib/constants';

interface Session {
  _id: string;
  id?: string; // For backward compatibility
  programName: string;
  sessionDate: string;
  sessionTime: string;
  sessionType: 'daytime' | 'evening';
  meetingType?: 'none' | 'zoom' | 'teams';
  meetingLink?: string;
  teamsLink?: string; // Keep for backward compatibility
}

interface PageProps {
  params: Promise<{
    program: string;
  }>;
}

const BACK_TO_PROGRAMS = { href: '/allprograms', label: 'Back to All Programs' };

const PLATFORM_LABEL: Record<string, string> = { zoom: 'Zoom', teams: 'Teams' };

function SessionRow({
  session,
  first,
  opensAt,
  onRegister,
}: {
  session: Session;
  first: boolean;
  opensAt: string | null;
  onRegister: () => void;
}) {
  const link = session.meetingLink || session.teamsLink;
  const platform = PLATFORM_LABEL[session.meetingType ?? ''] ?? 'Meeting';

  return (
    <Row
      borderTop={!first}
      padding="20"
      gap="16"
      vertical="center"
      s={{ direction: 'column', vertical: 'start', horizontal: 'start' }}
    >
      <Column flex={1} gap="8">
        <Row gap="8" vertical="center">
          <Icon name="calendar" size="s" onBackground="brand-medium" />
          <Text textVariant="heading-strong-s">
            {formatDate(session.sessionDate)}
          </Text>
        </Row>
        <Row gap="12" vertical="center" wrap>
          <Row gap="8" vertical="center">
            <Icon name="time" size="s" onBackground="brand-medium" />
            <Text textVariant="body-default-m" onBackground="neutral-medium">
              {formatTime(session.sessionTime)}
            </Text>
          </Row>
          {link && <Tag size="s" prefixIcon="video" label={platform} />}
        </Row>
      </Column>

      <Row gap="8" wrap>
        {opensAt ? (
          <Text textVariant="label-default-m" onBackground="neutral-medium">
            Registration opens {opensLabel(opensAt)}
          </Text>
        ) : link ? (
          <>
            <Button
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              tone={session.meetingType === 'teams' ? 'accent' : 'brand'}
              prefixIcon="video"
              suffixIcon="externalLink"
            >
              Join {platform} Meeting
            </Button>
            <Button variant="secondary" onClick={onRegister}>
              Register for Updates
            </Button>
          </>
        ) : (
          <Button onClick={onRegister} suffixIcon="arrowRight">
            Register Now
          </Button>
        )}
      </Row>
    </Row>
  );
}

function SessionSection({
  title,
  icon,
  tone,
  sessions,
  opensAt,
  onRegister,
}: {
  title: string;
  icon: IconName;
  tone: 'warning' | 'accent';
  sessions: Session[];
  /** When registration opens, or null once it is open. */
  opensAt: string | null;
  onRegister: (session: Session) => void;
}) {
  if (sessions.length === 0) return null;

  return (
    <Column as="section" background="surface" border radius="l" shadow="m" overflow="hidden">
      <Row paddingX="24" paddingY="20" gap="16" vertical="center" borderBottom>
        <Icon name={icon} box tone={tone} size="m" />
        <Column gap="2">
          <Heading as="h2" textVariant="heading-strong-l">
            {title}
          </Heading>
          <Text textVariant="body-default-s" onBackground="neutral-weak">
            Open to the Public!
          </Text>
        </Column>
      </Row>
      {sessions.map((session, i) => (
        <SessionRow
          key={session._id || session.id}
          session={session}
          first={i === 0}
          opensAt={opensAt}
          onRegister={() => onRegister(session)}
        />
      ))}
    </Column>
  );
}

export default function ProgramPage({ params }: PageProps) {
  // Unwrap the params Promise using React.use()
  const { program } = use(params);

  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const registration = useRegistrationStatus();
  // If the status can't load, show the buttons: the server still refuses early sign-ups.
  const opensAt = registration.data && !registration.data.open ? registration.data.opensAt : null;
  const registrationOpen = registration.data?.open;

  const { data, isLoading, error, refetch, isFetching } = useQuery<{ programName: string; sessions: Session[] }>({
    // Refetched when registration opens, because meeting links arrive only then
    queryKey: ['sessions', program, registrationOpen],
    queryFn: async () => {
      if (!program) {
        throw new Error('Program ID is required');
      }
      const response = await fetch(`/api/sessions/${program}`);
      if (!response.ok) {
        throw new Error('Failed to fetch session data');
      }
      return response.json();
    },
    enabled: !!program && !registration.isLoading,
  });

  if (isLoading || registration.isLoading) {
    return <LoadingState label="Loading sessions..." />;
  }

  if (error) {
    return (
      <PageFrame maxWidth="xl">
        <BackLink {...BACK_TO_PROGRAMS} />
        <Feedback
          tone="danger"
          title="Error loading session data"
          description="We couldn't load this program's sessions. Please try again."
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

  if (!data) return null;

  const handleRegister = (session: Session) => {
    setSelectedSession(session);
    setIsModalOpen(true);
  };

  const { programName, sessions } = data;
  const daytimeSessions = sessions.filter((session) => session.sessionType === 'daytime');
  const eveningSessions = sessions.filter((session) => session.sessionType === 'evening');

  const programInfo = PROGRAM_DESCRIPTIONS[programName];
  const programLinks = [
    programInfo?.website && { href: programInfo.website, label: programInfo.websiteLabel ?? 'Learn more' },
    programInfo?.website2 && { href: programInfo.website2, label: programInfo.website2Label ?? 'Learn more' },
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <PageFrame maxWidth="xl">
      <BackLink {...BACK_TO_PROGRAMS} />

      <Column gap="8">
        <Heading as="h1" textVariant="display-strong-s">
          {programName}
        </Heading>
        <Text onBackground="neutral-weak" textVariant="body-default-l">
          {opensAt
            ? `Info sessions, February 2027. Open to the public. Registration opens ${opensLabel(opensAt)}.`
            : sessions.length > 0
            ? "Info sessions, February 2027. Choose a session to register; they're open to the public."
            : 'Info sessions, February 2027. Open to the public.'}
        </Text>
      </Column>

      {sessions.length > 0 ? (
        <StatTiles columns={3}>
          <StatTile icon="video" label="Sessions" value={sessions.length} />
          <StatTile icon="light" label="Daytime" value={daytimeSessions.length} />
          <StatTile icon="dark" label="Evening" value={eveningSessions.length} />
        </StatTiles>
      ) : (
        <Column background="surface" border radius="l" shadow="m" padding="40">
          <EmptyState
            icon="calendar"
            title="2027 dates coming soon"
            description="This program's daytime and evening session times are being scheduled. Check back here to register."
            action={
              <Button href={BACK_TO_PROGRAMS.href} variant="secondary" prefixIcon="arrowLeft">
                {BACK_TO_PROGRAMS.label}
              </Button>
            }
          />
        </Column>
      )}

      {/* Program description */}
      {programInfo?.description && (
        <Column background="surface" border radius="l" shadow="m" padding="24" gap="16">
          <Heading as="h2" textVariant="heading-strong-m">
            About the program
          </Heading>
          <Text textVariant="body-default-m" onBackground="neutral-medium">
            {programInfo.description}
          </Text>
          {programLinks.length > 0 && (
            <Row gap="20" wrap>
              {programLinks.map((link) => (
                <SmartLink
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  suffixIcon="externalLink"
                >
                  {link.label}
                </SmartLink>
              ))}
            </Row>
          )}
        </Column>
      )}

      {/* Daytime and evening side by side on wide screens */}
      <Grid columns={daytimeSessions.length > 0 && eveningSessions.length > 0 ? '2' : '1'} m={{ columns: '1' }} gap="24">
        <SessionSection
          title="Daytime Sessions"
          icon="light"
          tone="warning"
          sessions={daytimeSessions}
          opensAt={opensAt}
          onRegister={handleRegister}
        />
        <SessionSection
          title="Evening Sessions"
          icon="dark"
          tone="accent"
          sessions={eveningSessions}
          opensAt={opensAt}
          onRegister={handleRegister}
        />
      </Grid>

      {selectedSession && (
        <SessionRegistrationModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedSession(null);
          }}
          programName={selectedSession.programName}
          timeSlot={{
            id: selectedSession._id || selectedSession.id || '',
            date: selectedSession.sessionDate,
            time: selectedSession.sessionTime,
            sessionType: selectedSession.sessionType,
          }}
        />
      )}
    </PageFrame>
  );
}
