'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Card,
  Column,
  Grid,
  Heading,
  Icon,
  type IconName,
  Row,
  StatTile,
  Tag,
  Text,
} from '@once-ui-system/core';
import BackgroundPattern from '@/components/BackgroundPattern';
import SiteLogos from '@/components/SiteLogos';
import { useRegistrationStatus } from '@/hooks/useRegistrationStatus';

interface Program {
  _id: string;
  name: string;
  /** Whether this year's session dates are set. */
  scheduled: boolean;
}

// February 22, 2027 at 10:00 AM Eastern Time
const EVENT_DATE = new Date('2027-02-22T10:00:00-05:00').getTime();

const HIGHLIGHTS: { icon: IconName; text: string }[] = [
  { icon: 'sparkle', text: 'Discover the opportunities within D79' },
  { icon: 'people', text: 'Open to the public' },
  { icon: 'time', text: 'Evening sessions available' },
];

const SOCIAL_LINKS: { icon: IconName; label: string; href: string }[] = [
  { icon: 'instagram', label: 'Instagram', href: 'https://www.d79.nyc/#' },
  { icon: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/d79takeover' },
  { icon: 'twitter', label: 'Twitter', href: 'https://x.com/district79nyc?lang=en' },
];

function CountdownTile({ value, label }: { value: number; label: string }) {
  return (
    <Column
      background="surface"
      radius="l"
      shadow="m"
      paddingX="20"
      paddingY="12"
      minWidth="5rem"
      horizontal="center"
      gap="4"
    >
      <Text textVariant="display-strong-xs" onBackground="brand-medium">
        {value}
      </Text>
      <Text textVariant="label-default-s" onBackground="neutral-weak">
        {label.toUpperCase()}
      </Text>
    </Column>
  );
}

function EventCard({
  href,
  icon,
  date,
  title,
  description,
  audience,
  audienceTone,
  audienceIcon,
  action,
}: {
  href: string;
  icon: IconName;
  date: string;
  title: string;
  description: string;
  audience: string;
  audienceTone: 'success' | 'brand';
  audienceIcon: IconName;
  action: string;
}) {
  return (
    <Card
      href={href}
      fill
      radius="l"
      border="neutral-alpha-medium"
      background="surface"
    >
      <Column fill padding="32" s={{ padding: '24' }} gap="24">
        <Row fillWidth horizontal="between" vertical="center" gap="12">
          <Icon name={icon} box="solid" tone="brand" shape="circle" size="l" />
          <Tag tone={audienceTone} prefixIcon={audienceIcon} label={audience} />
        </Row>
        <Column gap="8" flex={1}>
          <Text textVariant="label-strong-s" onBackground="brand-medium">
            {date}
          </Text>
          <Heading as="h3" textVariant="display-strong-xs" onBackground="brand-strong">
            {title}
          </Heading>
          <Text textVariant="body-default-m" onBackground="neutral-weak">
            {description}
          </Text>
        </Column>
        <Row gap="8" vertical="center" textVariant="label-strong-m" onBackground="brand-strong">
          {action}
          <Icon name="arrowRight" size="xs" />
        </Row>
      </Column>
    </Card>
  );
}

export default function Home() {
  const [timeRemaining, setTimeRemaining] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  // Fetch programs for statistics
  const { data: programs, isLoading: programsLoading, isError: programsError } = useQuery<Program[]>({
    queryKey: ['programs'],
    queryFn: async () => {
      const response = await fetch('/api/programs');
      if (!response.ok) throw new Error('Failed to fetch programs');
      return response.json();
    },
  });

  // Until registration opens and session dates are set (or known), don't invite people to register
  const { data: registration } = useRegistrationStatus();
  const registrationOpen = Boolean(registration?.open && programs?.some((program) => program.scheduled));

  // Countdown timer
  useEffect(() => {
    const updateTimer = () => {
      const distance = EVENT_DATE - Date.now();

      if (distance > 0) {
        setTimeRemaining({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000)
        });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Column fillWidth horizontal="center" overflow="hidden" paddingX="16" paddingY="48" s={{ paddingY: "24" }}>
      <BackgroundPattern opacity={20} />

      <Column maxWidth="l" gap="48" horizontal="center">
        <SiteLogos />

        {/* Header */}
        <Column gap="24" horizontal="center">
          <Tag tone="brand" size="l" prefixIcon="sparkle" label="FEB 22 - 26, 2027" />
          <Heading as="h1" textVariant="display-strong-xl" onBackground="brand-strong" align="center">
            DISTRICT 79
            <br />
            TAKEOVER
            <br />
            WEEK
          </Heading>

          {/* Countdown Timer */}
          <Row gap="12" wrap horizontal="center" marginTop="8">
            {timeRemaining.days > 0 && <CountdownTile value={timeRemaining.days} label="Days" />}
            <CountdownTile value={timeRemaining.hours} label="Hours" />
            <CountdownTile value={timeRemaining.minutes} label="Minutes" />
            <CountdownTile value={timeRemaining.seconds} label="Seconds" />
          </Row>
        </Column>

        {/* Statistics: every program has one daytime and one evening session */}
        <Grid fillWidth columns="4" s={{ columns: "2" }} gap="16">
          <StatTile
            icon="people"
            label="Programs"
            value={programsError ? '—' : programs?.length ?? 0}
            hint={programsError ? "Couldn't load the program count" : undefined}
            loading={programsLoading}
          />
          <StatTile icon="video" label="Sessions" value={programs ? programs.length * 2 : '—'} loading={programsLoading} />
          <StatTile icon="time" label="Days" value={5} />
          <StatTile icon="calendar" label="Evening" value={programs?.length ?? '—'} loading={programsLoading} />
        </Grid>

        {/* Main content */}
        <Column
          fillWidth
          background="surface"
          border="brand-alpha-medium"
          radius="xl"
          shadow="l"
          padding="48"
          s={{ padding: "20" }}
          gap="40"
          horizontal="center"
        >
          <Column gap="16" horizontal="center">
            <Heading as="h2" textVariant="display-strong-m" onBackground="brand-strong" align="center">
              Join us as we &ldquo;take over&rdquo; NYC
            </Heading>
            <Row gap="8" wrap horizontal="center">
              {HIGHLIGHTS.map((item) => (
                <Tag key={item.text} tone="brand" size="l" prefixIcon={item.icon} label={item.text} />
              ))}
            </Row>
          </Column>

          {/* Virtual Sessions and District Crawls side by side */}
          <Grid fillWidth columns="2" s={{ columns: "1" }} gap="24">
            <EventCard
              href="/allprograms"
              icon="video"
              date="February 22 – 26, 2027"
              title="Virtual Sessions"
              description="Meet D79 programs online, with daytime and evening sessions to fit your schedule."
              audience="Open to the public"
              audienceTone="success"
              audienceIcon="people"
              action={registrationOpen ? 'Register now' : 'View programs'}
            />
            <EventCard
              href="/crawls"
              icon="mapPin"
              date="February 26, 2027"
              title="Site Crawls"
              description="Visit D79 sites across the city and see the programs in action."
              audience="NYCPS staff only"
              audienceTone="brand"
              audienceIcon="idCard"
              action="Explore crawls"
            />
          </Grid>

          {/* Call to action */}
          <Row gap="12" wrap horizontal="center">
            <Button href="/allprograms" size="l" suffixIcon="arrowRight">
              {registrationOpen ? 'Register for sessions' : 'View programs'}
            </Button>
            <Button href="/meetings" size="l" variant="secondary" prefixIcon="video">
              View all meetings
            </Button>
          </Row>
        </Column>

        {/* Socials */}
        <Column gap="16" horizontal="center">
          <Heading as="h2" textVariant="heading-strong-l" onBackground="brand-strong">
            Follow Us On Social Media
          </Heading>
          <Row gap="12" wrap horizontal="center">
            {SOCIAL_LINKS.map((link) => (
              <Button
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                prefixIcon={link.icon}
              >
                {link.label}
              </Button>
            ))}
          </Row>
        </Column>
      </Column>
    </Column>
  );
}
