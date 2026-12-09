'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import {
  Button,
  Column,
  Dialog,
  Feedback,
  Heading,
  Icon,
  Input,
  Row,
  Tag,
  Text,
} from '@once-ui-system/core';
import { formatDate, formatTimeRange } from '@/lib/utils';
import RichTextContent from '@/components/RichTextContent';

interface CrawlRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  crawl: {
    id: string;
    name: string;
    location: string;
    address: string;
    date: string;
    time: string;
    endTime?: string;
    capacity: number;
    description?: string;
    _count?: {
      registrations: number;
    };
  };
}

interface RegistrationFormData {
  name: string;
  email: string;
}

const FORM_ID = 'crawl-registration-form';

export default function CrawlRegistrationModal({
  isOpen,
  onClose,
  crawl
}: CrawlRegistrationModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<RegistrationFormData>();

  const onSubmit = async (data: RegistrationFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/crawls/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          crawlId: crawl.id
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to register');
      }

      setSuccess(true);
      reset();
      setTimeout(() => {
        onClose();
        setSuccess(false);
        router.push('/');
      }, 2000);
    } catch (error) {
      console.error('Registration failed:', error);
      setError(error instanceof Error ? error.message : 'Failed to register');
    } finally {
      setIsLoading(false);
    }
  };

  const spotsLeft = crawl.capacity - (crawl._count?.registrations || 0);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Register for site crawl"
      footer={
        success ? undefined : (
          <Row fillWidth gap="8" horizontal="end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID} loading={isLoading} disabled={isLoading}>
              {isLoading ? 'Registering…' : 'Register'}
            </Button>
          </Row>
        )
      }
    >
      <Column gap="24">
        {/* Event details */}
        <Column gap="12">
          <Row>
            <Tag tone="brand" label={`${spotsLeft} spots remaining`} />
          </Row>
          <Heading as="h3" textVariant="heading-strong-m">
            {crawl.name}
          </Heading>
          <Column gap="8">
            <Row gap="8" vertical="start">
              <Icon name="mapPin" size="s" onBackground="brand-medium" />
              <Text textVariant="body-default-s" onBackground="neutral-medium">
                {crawl.address}
              </Text>
            </Row>
            <Row gap="8" vertical="center">
              <Icon name="calendar" size="s" onBackground="brand-medium" />
              <Text textVariant="body-default-s" onBackground="neutral-medium">
                {formatDate(crawl.date)}
              </Text>
            </Row>
            <Row gap="8" vertical="center">
              <Icon name="time" size="s" onBackground="brand-medium" />
              <Text textVariant="body-default-s" onBackground="neutral-medium">
                {formatTimeRange(crawl.time, crawl.endTime)}
              </Text>
            </Row>
          </Column>
          {crawl.description && (
            <Column borderTop paddingTop="12" textVariant="body-default-s" onBackground="neutral-medium">
              <RichTextContent html={crawl.description} />
            </Column>
          )}
        </Column>

        {success ? (
          <Column horizontal="center" gap="12" paddingY="32" align="center">
            <Icon name="checkCircle" box tone="success" shape="circle" size="l" />
            <Text textVariant="heading-strong-s">You’re registered</Text>
            <Text textVariant="body-default-s" onBackground="neutral-weak">
              You’ll receive a confirmation email shortly.
            </Text>
          </Column>
        ) : (
          <Column as="form" id={FORM_ID} gap="16" borderTop paddingTop="24" onSubmit={handleSubmit(onSubmit)}>
            {error && <Feedback tone="danger" description={error} />}

            <Input
              id="name"
              type="text"
              label="Full name"
              prefix={<Icon name="person" size="xs" onBackground="neutral-weak" />}
              {...register('name', { required: 'Name is required' })}
              errorMessage={errors.name?.message}
            />

            <Input
              id="email"
              type="email"
              label="NYCPS email"
              placeholder="username@schools.nyc.gov"
              prefix={<Icon name="mail" size="xs" onBackground="neutral-weak" />}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@schools\.nyc\.gov$/i,
                  message: 'Must be a valid @schools.nyc.gov email address',
                },
              })}
              errorMessage={errors.email?.message}
            />
          </Column>
        )}
      </Column>
    </Dialog>
  );
}
