"use client";

import { useState, type ReactNode } from 'react';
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
  SegmentedControl,
  SmartLink,
  Spinner,
  Tag,
  Text,
} from '@once-ui-system/core';
import CrawlRegistrationModal from '@/components/CrawlRegistrationModal';
import CrawlMap from '@/components/CrawlMap';
import RichTextContent from '@/components/RichTextContent';
import BackgroundPattern from '@/components/BackgroundPattern';
import SiteLogos from '@/components/SiteLogos';
import { useRegistrationStatus } from '@/hooks/useRegistrationStatus';
import { opensLabel } from '@/lib/registrationFormat';
import { formatDate, formatTimeRange } from '@/lib/utils';

interface Crawl {
  id: string;
  name: string;
  location: string;
  address: string;
  date: string;
  time: string;
  endTime?: string;
  borough?: string;
  capacity: number;
  available: boolean;
  coordinates: [number, number];
  description: string;
  _count?: {
    registrations: number;
  };
}

type View = 'list' | 'map';

function DetailLine({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <Row gap="8" vertical="start">
      <Icon name={icon} size="s" onBackground="brand-medium" />
      <Column gap="2" textVariant="body-default-s" onBackground="neutral-medium">
        {children}
      </Column>
    </Row>
  );
}

function CrawlRow({
  crawl,
  first,
  opensAt,
  onRegister,
}: {
  crawl: Crawl;
  first: boolean;
  /** When registration opens, or null once it is open. */
  opensAt: string | null;
  onRegister: () => void;
}) {
  const spotsLeft = crawl.capacity - (crawl._count?.registrations || 0);
  const isFullyBooked = !crawl.available || spotsLeft <= 0;

  return (
    <Row
      borderTop={!first}
      padding="24"
      gap="24"
      vertical="center"
      s={{ direction: 'column', vertical: 'start' }}
    >
      <Column flex={1} gap="12">
        <Row gap="12" vertical="center" wrap>
          <Heading as="h2" textVariant="heading-strong-m" onBackground="brand-strong">
            {crawl.name}
          </Heading>
          <Tag
            size="s"
            tone={isFullyBooked ? 'danger' : 'success'}
            prefixIcon="people"
            label={isFullyBooked ? 'Fully booked' : `${spotsLeft} spots remaining`}
          />
        </Row>

        <Row gap="24" wrap>
          <DetailLine icon="mapPin">
            <Text weight="strong" onBackground="neutral-strong">{crawl.location}</Text>
            <Text>{crawl.address}</Text>
          </DetailLine>
          <DetailLine icon="calendar">{formatDate(crawl.date)}</DetailLine>
          <DetailLine icon="time">{formatTimeRange(crawl.time, crawl.endTime)}</DetailLine>
        </Row>

        {crawl.description && (
          <Column
            textVariant="body-default-s"
            onBackground="neutral-weak"
            style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            <RichTextContent html={crawl.description} />
          </Column>
        )}
      </Column>

      {opensAt && !isFullyBooked ? (
        <Text textVariant="label-default-m" onBackground="neutral-medium">
          Registration opens {opensLabel(opensAt)}
        </Text>
      ) : (
        <Button
          onClick={onRegister}
          disabled={isFullyBooked}
          suffixIcon={isFullyBooked ? undefined : 'arrowRight'}
        >
          {isFullyBooked ? 'Fully Booked' : 'Register'}
        </Button>
      )}
    </Row>
  );
}

export default function CrawlsPage() {
  const [selectedCrawl, setSelectedCrawl] = useState<Crawl | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [view, setView] = useState<View>('list');

  const registration = useRegistrationStatus();
  // If the status can't load, show the buttons: the server still refuses early sign-ups.
  const opensAt = registration.data && !registration.data.open ? registration.data.opensAt : null;

  const { data: crawls, isLoading, error, refetch, isFetching } = useQuery<Crawl[]>({
    queryKey: ['crawls'],
    queryFn: async () => {
      const response = await fetch('/api/crawls');
      if (!response.ok) {
        throw new Error('Failed to fetch crawls');
      }
      return response.json();
    },
  });

  const handleRegister = (crawl: Crawl) => {
    setSelectedCrawl(crawl);
    setIsModalOpen(true);
  };

  let content: ReactNode;
  if (isLoading || registration.isLoading) {
    content = (
      <Column fillWidth center paddingY="64">
        <Spinner size="l" />
      </Column>
    );
  } else if (error) {
    content = (
      <Feedback tone="danger" title="Error loading crawls" description="We couldn't load the site crawls. Please try again.">
        <Row marginTop="12">
          <Button variant="secondary" size="s" prefixIcon="refresh" loading={isFetching} onClick={() => refetch()}>
            Retry
          </Button>
        </Row>
      </Feedback>
    );
  } else if (!crawls || crawls.length === 0) {
    content = (
      <EmptyState
        icon="mapPin"
        title="No site crawls yet"
        description="Check back soon: site crawls will be listed here once they're scheduled."
      />
    );
  } else if (view === 'map') {
    content = (
      <Column fillWidth radius="l" overflow="hidden">
        <CrawlMap crawls={crawls} />
      </Column>
    );
  } else {
    content = (
      <Column fillWidth border radius="l" overflow="hidden">
        {crawls.map((crawl, i) => (
          <CrawlRow key={crawl.id} crawl={crawl} first={i === 0} opensAt={opensAt} onRegister={() => handleRegister(crawl)} />
        ))}
      </Column>
    );
  }

  return (
    <Column fillWidth horizontal="center" overflow="hidden" paddingX="16" paddingY="48" s={{ paddingY: '24' }}>
      <BackgroundPattern opacity={20} />

      <Column maxWidth="l" gap="32" horizontal="center">
        <SiteLogos linkHome />

        <Row fillWidth>
          <SmartLink href="/" prefixIcon="arrowLeft">
            Back to Home
          </SmartLink>
        </Row>

        <Column
          fillWidth
          background="surface"
          border="brand-alpha-medium"
          radius="xl"
          shadow="l"
          padding="48"
          s={{ padding: '20' }}
          gap="32"
        >
          <Column gap="16" horizontal="center">
            <Tag tone="brand" size="l" prefixIcon="mapPin" label="FEBRUARY 26, 2027" />
            <Heading as="h1" textVariant="display-strong-m" onBackground="brand-strong" align="center">
              DISTRICT 79 SITE CRAWLS
            </Heading>
            <Text textVariant="body-default-l" onBackground="brand-medium" align="center">
              {opensAt
                ? `In-person tours of our D79 locations. Registration opens ${opensLabel(opensAt)}.`
                : 'Register for an in-person tour of our D79 locations'}
            </Text>
            {crawls && crawls.length > 0 && (
              <Row marginTop="8">
                <SegmentedControl
                  aria-label="Crawls view"
                  fillWidth={false}
                  value={view}
                  onValueChange={(value) => setView(value as View)}
                  buttons={[
                    { value: 'list', label: 'List', prefixIcon: 'list' },
                    { value: 'map', label: 'Map', prefixIcon: 'map' },
                  ]}
                />
              </Row>
            )}
          </Column>

          <Feedback
            tone="info"
            description="Registration is only available for NYCPS staff members with valid @schools.nyc.gov email addresses."
          />

          {content}
        </Column>
      </Column>

      {selectedCrawl && (
        <CrawlRegistrationModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCrawl(null);
          }}
          crawl={selectedCrawl}
        />
      )}
    </Column>
  );
}
