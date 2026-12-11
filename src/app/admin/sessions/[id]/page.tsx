'use client';

import { use, useState } from 'react';
import { Column, Form, Heading, Icon, Input, SegmentedControl, Text } from '@once-ui-system/core';
import { formatDate, formatTime } from '@/lib/utils';
import { DetailShell, Facts, FormActions, surface, useAdminRecord, useSaveRecord } from '../../_components/detail';
import type { AdminSession } from '../../_components/types';

type Platform = 'none' | 'zoom' | 'teams';

const PLATFORM_NAME: Record<Platform, string> = { none: 'None', zoom: 'Zoom', teams: 'Microsoft Teams' };

function detectPlatform(url: string): Platform {
  const lower = url.toLowerCase();
  if (lower.includes('zoom.us') || lower.includes('zoom.com')) return 'zoom';
  if (lower.includes('teams.microsoft.com') || lower.includes('teams.office.com')) return 'teams';
  return 'none';
}

export default function EditSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = useAdminRecord<AdminSession>(['admin-session', id], `/api/admin/sessions/${id}`, 'session');

  return (
    <DetailShell title="Edit Session" subtitle={() => 'Update the meeting link for this session'} noun="session" query={query}>
      {(session) => (
        <>
          <Facts
            title="Session details"
            items={[
              { label: 'Program', value: session.programName },
              { label: 'Date', value: formatDate(session.sessionDate) },
              { label: 'Time', value: formatTime(session.sessionTime) },
              { label: 'Type', value: session.sessionType === 'daytime' ? 'Daytime' : 'Evening' },
            ]}
          />
          <MeetingForm session={session} />
        </>
      )}
    </DetailShell>
  );
}

function MeetingForm({ session }: { session: AdminSession }) {
  const savedLink = session.meetingLink || session.teamsLink || '';
  const [platform, setPlatform] = useState<Platform>(
    (session.meetingType as Platform | undefined) || detectPlatform(savedLink),
  );
  const [link, setLink] = useState(savedLink);
  const save = useSaveRecord<{ meetingType: Platform; meetingLink: string }>(
    `/api/admin/sessions/${session._id}`,
    [['admin-session', session._id], ['admin-sessions'], ['meetings']],
    'session',
  );

  const handleLinkChange = (value: string) => {
    setLink(value);
    // A recognisable link picks its platform; anything else leaves the choice alone.
    const detected = detectPlatform(value);
    if (detected !== 'none') setPlatform(detected);
  };

  return (
    <Column {...surface} flex={2} fillWidth gap="24">
      <Column gap="4">
        <Heading as="h2" textVariant="heading-strong-m">
          Meeting information
        </Heading>
        <Text textVariant="body-default-s" onBackground="neutral-weak">
          Attendees see this link on the meetings page.
        </Text>
      </Column>
      <Form
        as="form"
        density="spacious"
        pending={save.isPending}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ meetingType: platform, meetingLink: platform === 'none' ? '' : link });
        }}
      >
        <Column gap="8">
          <Text id="platform-label" textVariant="label-default-s" onBackground="neutral-medium">
            Meeting platform
          </Text>
          <SegmentedControl
            aria-labelledby="platform-label"
            value={platform}
            onValueChange={(next) => setPlatform(next as Platform)}
            buttons={[
              { value: 'none', label: 'None', prefixIcon: 'close' },
              { value: 'zoom', label: 'Zoom', prefixIcon: 'video' },
              { value: 'teams', label: 'Teams', prefixIcon: 'people' },
            ]}
          />
        </Column>
        {platform !== 'none' && (
          <Input
            id="meeting-link"
            type="url"
            label="Meeting link"
            value={link}
            onChange={(e) => handleLinkChange(e.target.value)}
            placeholder={platform === 'zoom' ? 'https://zoom.us/j/...' : 'https://teams.microsoft.com/...'}
            description={`Paste the ${PLATFORM_NAME[platform]} meeting link`}
            prefix={<Icon name="link" size="xs" />}
            required
          />
        )}
        <FormActions saving={save.isPending} error={save.error} />
      </Form>
    </Column>
  );
}
