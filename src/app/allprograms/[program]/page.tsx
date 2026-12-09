'use client';

import { useState, use } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Column,
  EmptyState,
  Feedback,
  Heading,
  Icon,
  type IconName,
  Row,
  SmartLink,
  StatTile,
  Tag,
  Text,
} from '@once-ui-system/core';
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
  onRegister,
}: {
  session: Session;
  first: boolean;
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
      s={{ direction: 'column', vertical: 'start' }}
    >
      <Column flex={1} gap="8">
        <Row gap="8" vertical="center">
          <Icon name="calendar" size="s" onBackground="brand-medium" />
          <Text textVariant="heading-strong-s" onBackground="brand-strong">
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
        {link ? (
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
  onRegister,
}: {
  title: string;
  icon: IconName;
  tone: 'warning' | 'accent';
  sessions: Session[];
  onRegister: (session: Session) => void;
}) {
  if (sessions.length === 0) return null;

  return (
    <Column as="section" background="surface" border radius="xl" shadow="m" overflow="hidden">
      <Row paddingX="24" paddingY="20" gap="16" vertical="center" borderBottom>
        <Icon name={icon} box="solid" tone={tone} size="l" />
        <Column gap="2">
          <Heading as="h2" textVariant="heading-strong-xl" onBackground="brand-strong">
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

  const { data: sessions, isLoading, error, refetch, isFetching } = useQuery<Session[]>({
    queryKey: ['sessions', program],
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
    enabled: !!program, // Only run query when program is available
  });

  if (isLoading) {
    return <LoadingState label="Loading sessions..." />;
  }

  if (error) {
    return (
      <PageFrame maxWidth="40rem">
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

  if (!sessions || sessions.length === 0) {
    return (
      <PageFrame maxWidth="40rem">
        <Column background="surface" border radius="xl" padding="40">
          <EmptyState
            icon="video"
            title="No Sessions Available"
            description="There are currently no sessions scheduled for this program."
            action={
              <Button href={BACK_TO_PROGRAMS.href} variant="secondary" prefixIcon="arrowLeft">
                {BACK_TO_PROGRAMS.label}
              </Button>
            }
          />
        </Column>
      </PageFrame>
    );
  }

  const handleRegister = (session: Session) => {
    setSelectedSession(session);
    setIsModalOpen(true);
  };

  const daytimeSessions = sessions.filter((session) => session.sessionType === 'daytime');
  const eveningSessions = sessions.filter((session) => session.sessionType === 'evening');

  const programName = sessions[0].programName;
  const programInfo = PROGRAM_DESCRIPTIONS[programName];
  const programLinks = [
    programInfo?.website && { href: programInfo.website, label: programInfo.websiteLabel ?? 'Learn more' },
    programInfo?.website2 && { href: programInfo.website2, label: programInfo.website2Label ?? 'Learn more' },
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <PageFrame>
      <BackLink {...BACK_TO_PROGRAMS} />

      {/* Header */}
      <Column horizontal="center" gap="16">
        <Tag tone="brand" size="l" prefixIcon="sparkle" label="FEBRUARY 22 - FEBRUARY 25, 2027" />
        <Heading as="h1" textVariant="display-strong-l" onBackground="brand-strong" align="center">
          {programName}
        </Heading>
        <Text textVariant="body-default-xl" onBackground="brand-medium" align="center">
          Available Sessions for Registration
        </Text>
        <Row gap="16" wrap horizontal="center" marginTop="8">
          <StatTile size="s" icon="video" label="Total Sessions" value={sessions.length} />
          <StatTile size="s" icon="light" label="Daytime" value={daytimeSessions.length} />
          <StatTile size="s" icon="dark" label="Evening" value={eveningSessions.length} />
        </Row>
      </Column>

      {/* Program description */}
      {programInfo?.description && (
        <Column background="surface" border="brand-alpha-medium" radius="xl" padding="24" gap="16">
          <Text textVariant="body-default-l" onBackground="neutral-strong">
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

      <SessionSection
        title="Daytime Sessions"
        icon="light"
        tone="warning"
        sessions={daytimeSessions}
        onRegister={handleRegister}
      />
      <SessionSection
        title="Evening Sessions"
        icon="dark"
        tone="accent"
        sessions={eveningSessions}
        onRegister={handleRegister}
      />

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
