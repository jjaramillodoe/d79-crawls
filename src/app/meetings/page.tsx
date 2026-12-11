'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  Button,
  Column,
  Dialog,
  EmptyState,
  Feedback,
  Grid,
  Heading,
  Icon,
  IconButton,
  type IconName,
  Row,
  SmartLink,
  StatTile,
  StatTiles,
  Tag,
  Text,
} from '@once-ui-system/core';
import { formatDate, formatTime } from '@/lib/utils';
import { MeetingType } from '@/types/session';
import { BackLink, LoadingState, PageFrame } from '@/components/PageShell';

interface Meeting {
  _id: string;
  programName: string;
  sessionDate: string;
  sessionTime: string;
  sessionType: string;
  meetingType: MeetingType;
  meetingLink: string;
  capacity: number;
}

const RELEASE_LABEL = 'February 22, 2027 at 10:00 AM Eastern Time';

type Platform = { label: string; icon: IconName; tone: 'brand' | 'accent' | 'neutral' };

const PLATFORMS: Record<string, Platform> = {
  [MeetingType.ZOOM]: { label: 'Zoom', icon: 'video', tone: 'brand' },
  [MeetingType.TEAMS]: { label: 'Microsoft Teams', icon: 'chat', tone: 'accent' },
};
const DEFAULT_PLATFORM: Platform = { label: 'Meeting', icon: 'video', tone: 'neutral' };

const platformFor = (meetingType: MeetingType) => PLATFORMS[meetingType] ?? DEFAULT_PLATFORM;

/** Page title and subtitle, laid out like the admin dashboard's. */
function PageHeading() {
  return (
    <Column gap="8">
      <Heading as="h1" textVariant="display-strong-s">
        Virtual Meeting Links
      </Heading>
      <Text onBackground="neutral-weak" textVariant="body-default-l">
        Zoom and Teams links for every D79 Takeover Week info session.
      </Text>
    </Column>
  );
}

export default function MeetingsPage() {
  const [selectedQRCode, setSelectedQRCode] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [timeUntilRelease, setTimeUntilRelease] = useState<string>('');

  // Check if meetings page should be available
  useEffect(() => {
    const checkAvailability = () => {
      // Release: February 22, 2027 at 10:00 AM Eastern (EST, UTC-5) = 15:00 UTC
      const releaseDateUTC = new Date('2027-02-22T15:00:00Z');
      const now = new Date();

      const available = now >= releaseDateUTC;
      setIsAvailable(available);

      if (!available) {
        const diff = releaseDateUTC.getTime() - now.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) {
          setTimeUntilRelease(`${days} day${days > 1 ? 's' : ''}, ${hours} hour${hours !== 1 ? 's' : ''}`);
        } else if (hours > 0) {
          setTimeUntilRelease(`${hours} hour${hours > 1 ? 's' : ''}, ${minutes} minute${minutes !== 1 ? 's' : ''}`);
        } else {
          setTimeUntilRelease(`${minutes} minute${minutes !== 1 ? 's' : ''}`);
        }
      }
    };

    checkAvailability();
    // Update every minute
    const interval = setInterval(checkAvailability, 60000);

    return () => clearInterval(interval);
  }, []);

  const { data: meetings, isLoading, error, refetch, isFetching } = useQuery<Meeting[]>({
    queryKey: ['meetings'],
    queryFn: async () => {
      const response = await fetch('/api/meetings');
      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }
      return response.json();
    },
    enabled: isAvailable === true, // Only fetch when available
  });

  if (isAvailable === null) {
    return <LoadingState label="Checking availability..." />;
  }

  // Before the release time: "coming soon" with a countdown
  if (!isAvailable) {
    return (
      <PageFrame maxWidth="xl">
        <BackLink />
        {/* The countdown first on small screens; the explanation beside it on wide ones. */}
        <Row fillWidth gap="48" vertical="center" s={{ direction: 'column-reverse', gap: '32' }}>
          <Column flex={1} gap="24">
            <PageHeading />
            <Column gap="12">
              <Text onBackground="neutral-medium">
                All Zoom and Teams meeting links for D79 Takeover Week will be published here on {RELEASE_LABEL}.
              </Text>
              <Text textVariant="body-default-s" onBackground="neutral-weak">
                Please check back then to join your sessions.
              </Text>
            </Column>
          </Column>

          <Column
            flex={1}
            maxWidth="28rem"
            background="surface"
            border
            radius="l"
            shadow="m"
            padding="40"
            s={{ padding: '24', maxWidth: '100%' }}
            gap="24"
          >
            <Icon name="lock" box tone="brand" shape="circle" size="l" />
            <Column gap="8">
              <Heading as="h2" textVariant="heading-strong-l">
                Coming soon
              </Heading>
              <Text onBackground="neutral-weak">Links open on {RELEASE_LABEL}.</Text>
            </Column>
            <Column background="brand-alpha-weak" radius="m" padding="20" gap="4">
              <Text textVariant="label-default-s" onBackground="brand-medium">
                Available in
              </Text>
              <Text textVariant="heading-strong-l" onBackground="brand-strong">
                {timeUntilRelease || 'Calculating...'}
              </Text>
            </Column>
          </Column>
        </Row>
      </PageFrame>
    );
  }

  if (isLoading) {
    return <LoadingState label="Loading meetings..." />;
  }

  if (error) {
    return (
      <PageFrame maxWidth="xl">
        <BackLink />
        <PageHeading />
        <Feedback
          tone="danger"
          title="Error loading meetings"
          description="We couldn't load the meeting links. Please try again."
        >
          <Row marginTop="12">
            <Button
              variant="secondary"
              size="s"
              prefixIcon="refresh"
              loading={isFetching}
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </Row>
        </Feedback>
      </PageFrame>
    );
  }

  if (!meetings || meetings.length === 0) {
    return (
      <PageFrame maxWidth="xl">
        <BackLink />
        <PageHeading />
        <Column background="surface" border radius="l" shadow="m" padding="40">
          <EmptyState
            icon="video"
            title="No Meetings Available"
            description="There are currently no meetings scheduled."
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

  // Group meetings by date, each day sorted by time
  const meetingsByDate = meetings.reduce((acc, meeting) => {
    (acc[meeting.sessionDate] ??= []).push(meeting);
    return acc;
  }, {} as Record<string, Meeting[]>);

  const sortedDates = Object.keys(meetingsByDate).sort();

  const zoomCount = meetings.filter((m) => m.meetingType === MeetingType.ZOOM).length;
  const teamsCount = meetings.filter((m) => m.meetingType === MeetingType.TEAMS).length;

  return (
    <PageFrame maxWidth="xl">
      <BackLink />
      <PageHeading />
      <StatTiles columns={3}>
        <StatTile icon="video" label="Meetings" value={meetings.length} hint={`Across ${sortedDates.length} ${sortedDates.length === 1 ? 'day' : 'days'}`} />
        <StatTile icon="video" label="Zoom" value={zoomCount} />
        <StatTile icon="chat" label="Microsoft Teams" value={teamsCount} />
      </StatTiles>

      {/* Meetings by date: one panel per day (two across on wide screens), one row per meeting */}
      <Grid columns="2" m={{ columns: '1' }} gap="24">
        {sortedDates.map((date) => {
          const dayMeetings = [...meetingsByDate[date]].sort((a, b) =>
            a.sessionTime.localeCompare(b.sessionTime)
          );

          return (
            <Column key={date} as="section" background="surface" border radius="l" shadow="m" overflow="hidden">
              <Row paddingX="24" paddingY="20" gap="12" vertical="center" borderBottom wrap>
                <Icon name="calendar" onBackground="brand-medium" />
                <Heading as="h2" textVariant="heading-strong-l">
                  {formatDate(date)}
                </Heading>
                <Tag size="s" label={`${dayMeetings.length} ${dayMeetings.length === 1 ? 'meeting' : 'meetings'}`} />
              </Row>

              {dayMeetings.map((meeting, i) => {
                const platform = platformFor(meeting.meetingType);
                const isDaytime = meeting.sessionType === 'daytime';

                return (
                  <Row
                    key={meeting._id}
                    borderTop={i > 0}
                    paddingX="24"
                    paddingY="16"
                    gap="16"
                    vertical="center"
                    s={{ direction: 'column', vertical: 'start', horizontal: 'start' }}
                  >
                    <Column flex={1} gap="8">
                      <Row gap="8" vertical="center" wrap>
                        <Row gap="4" vertical="center">
                          <Icon name="time" size="xs" onBackground="brand-medium" />
                          <Text textVariant="label-strong-m" onBackground="brand-medium">
                            {formatTime(meeting.sessionTime)}
                          </Text>
                        </Row>
                        <Tag
                          size="s"
                          tone={isDaytime ? 'warning' : 'accent'}
                          prefixIcon={isDaytime ? 'light' : 'dark'}
                          label={isDaytime ? 'Daytime' : 'Evening'}
                        />
                        <Tag size="s" prefixIcon={platform.icon} label={platform.label} />
                      </Row>
                      <Heading as="h3" textVariant="heading-strong-m">
                        {meeting.programName}
                      </Heading>
                    </Column>

                    <Row gap="8" vertical="center">
                      <Button
                        href={meeting.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        tone={platform.tone}
                        prefixIcon={platform.icon}
                        suffixIcon="externalLink"
                      >
                        Join Meeting
                      </Button>
                      <IconButton
                        icon="qrCode"
                        variant="secondary"
                        tooltip="Show QR code"
                        aria-label={`Show QR code for ${meeting.programName}`}
                        onClick={() => setSelectedQRCode(meeting.meetingLink)}
                      />
                    </Row>
                  </Row>
                );
              })}
            </Column>
          );
        })}
      </Grid>

      <Dialog
        open={selectedQRCode !== null}
        onClose={() => setSelectedQRCode(null)}
        title="Scan to Join Meeting"
      >
        {selectedQRCode && (
          <Column horizontal="center" gap="16">
            <Row border radius="l" overflow="hidden">
              <QRCodeSVG value={selectedQRCode} size={256} level="H" marginSize={4} />
            </Row>
            <Text textVariant="body-default-s" onBackground="neutral-weak" align="center">
              Scan this QR code with your phone camera to join the meeting
            </Text>
            <SmartLink
              href={selectedQRCode}
              target="_blank"
              rel="noopener noreferrer"
              suffixIcon="externalLink"
            >
              Or open link directly
            </SmartLink>
          </Column>
        )}
      </Dialog>
    </PageFrame>
  );
}
