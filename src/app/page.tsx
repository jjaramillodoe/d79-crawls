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

interface Program {
  _id: string;
  name: string;
}

// February 23, 2027 at 10:00 AM Eastern Time
const EVENT_DATE = new Date('2027-02-23T10:00:00').getTime();

const HIGHLIGHTS: { icon: IconName; text: string }[] = [
  { icon: 'sparkle', text: 'LEARN MORE ABOUT THE OPPORTUNITIES WITHIN D79!' },
  { icon: 'people', text: 'OPEN TO THE PUBLIC!' },
  { icon: 'video', text: 'SPECIAL EVENING SESSIONS AVAILABLE FOR THE PUBLIC!' },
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
  eyebrow,
  title,
  audience,
  action,
}: {
  href: string;
  icon: IconName;
  date: string;
  eyebrow: string;
  title: string;
  audience: string;
  action: string;
}) {
  return (
    <Card href={href} tint="brand" fillHeight>
      <Column fill padding="32" gap="16" horizontal="center" align="center">
        <Icon name={icon} box="solid" tone="brand" shape="circle" size="xl" />
        <Text textVariant="heading-strong-m" onBackground="brand-strong">
          {date}
        </Text>
        <Column gap="4" horizontal="center">
          <Text textVariant="label-strong-m" onBackground="brand-medium">
            {eyebrow}
          </Text>
          <Heading as="h3" textVariant="display-strong-xs" onBackground="brand-strong">
            {title}
          </Heading>
        </Column>
        <Tag tone="brand" label={audience} />
        <Row gap="8" vertical="center" textVariant="label-strong-s" onBackground="brand-medium">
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
          <Tag tone="brand" size="l" prefixIcon="sparkle" label="FEB 22 - 25, 2027" />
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

        {/* Statistics: only the program count is fetched; the rest are fixed */}
        <Grid fillWidth columns="4" s={{ columns: "2" }} gap="16">
          <StatTile
            icon="people"
            label="Programs"
            value={programsError ? '—' : programs?.length ?? 0}
            hint={programsError ? "Couldn't load the program count" : undefined}
            loading={programsLoading}
          />
          <StatTile icon="video" label="Sessions" value={16} />
          <StatTile icon="time" label="Days" value={4} />
          <StatTile icon="calendar" label="Evening" value={8} />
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
              JOIN US AS WE &ldquo;TAKEOVER&rdquo; NYC
            </Heading>
            <Column gap="12" horizontal="center">
              {HIGHLIGHTS.map((item) => (
                <Row key={item.text} gap="8" center>
                  <Icon name={item.icon} size="s" onBackground="brand-medium" />
                  <Text textVariant="label-strong-l" onBackground="brand-medium" align="center">
                    {item.text}
                  </Text>
                </Row>
              ))}
            </Column>
          </Column>

          {/* Virtual Sessions and District Crawls side by side */}
          <Grid fillWidth columns="2" s={{ columns: "1" }} gap="24">
            <EventCard
              href="/allprograms"
              icon="video"
              date="FEBRUARY 22 - 25, 2027"
              eyebrow="D79 PROGRAM"
              title="VIRTUAL SESSIONS"
              audience="Open for the Public!"
              action="Register Now"
            />
            <EventCard
              href="/crawls"
              icon="mapPin"
              date="FEBRUARY 26, 2027"
              eyebrow="DISTRICT 79"
              title="SITE CRAWLS!"
              audience="NYCPS Staff Only"
              action="Explore Crawls"
            />
          </Grid>

          {/* Call to action */}
          <Row gap="12" wrap horizontal="center">
            <Button href="/allprograms" size="l" suffixIcon="arrowRight">
              Register for Sessions
            </Button>
            <Button href="/meetings" size="l" tone="accent" prefixIcon="video" suffixIcon="arrowRight">
              View All Meetings
            </Button>
            <Button href="/crawls" size="l" variant="secondary" suffixIcon="arrowRight">
              View Site Crawls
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
