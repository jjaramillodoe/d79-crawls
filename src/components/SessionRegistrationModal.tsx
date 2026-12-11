'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import {
  Button,
  Column,
  Dialog,
  Feedback,
  Icon,
  Input,
  Row,
  Select,
  Tag,
  Text,
} from '@once-ui-system/core';
import { formatDate, formatTime } from '@/lib/utils';

interface TimeSlot {
  id: string;
  date: string;
  time: string;
  sessionType: 'daytime' | 'evening';
}

interface SessionRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  programName: string;
  timeSlot: TimeSlot;
}

interface RegistrationFormData {
  name: string;
  email: string;
  language?: string;
  agencyName?: string;
}

const LANGUAGES = [
  { value: 'ASL', label: 'American Sign Language' },
  { value: 'ARABIC', label: 'العربية (Arabic)' },
  { value: 'BANGLA', label: 'বাংলা (Bangla)' },
  { value: 'CHINESE_MANDARIN', label: '普通话 (Chinese Mandarin)' },
  { value: 'CHINESE_CANTONESE', label: '廣東話 (Chinese Cantonese)' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'FRENCH', label: 'Français (French)' },
  { value: 'HAITIAN_CREOLE', label: 'Kreyòl Ayisyen (Haitian Creole)' },
  { value: 'KOREAN', label: '한국어 (Korean)' },
  { value: 'RUSSIAN', label: 'Русский (Russian)' },
  { value: 'SPANISH', label: 'Español (Spanish)' },
  { value: 'URDU', label: 'اردو (Urdu)' }
];

const FORM_ID = 'session-registration-form';

export default function SessionRegistrationModal({
  isOpen,
  onClose,
  programName,
  timeSlot
}: SessionRegistrationModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<RegistrationFormData>();

  const onSubmit = async (data: RegistrationFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          programName,
          timeSlotId: timeSlot.id,
          isNYCPSStaff: data.email.toLowerCase().endsWith('@schools.nyc.gov'),
          // Set default language to English for daytime sessions
          language: timeSlot.sessionType === 'daytime' ? 'ENGLISH' : data.language,
          // Set default agency name to "Public" if not provided
          agencyName: data.agencyName || 'Public'
        }),
      });

      if (!response.ok) {
        const result = await response.json();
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

  const isDaytimeSession = timeSlot.sessionType === 'daytime';

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Register for ${programName}`}
      footer={
        success ? undefined : (
          <Row fillWidth gap="8" horizontal="end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID} loading={isLoading} disabled={isLoading}>
              {isLoading ? 'Registering...' : 'Register'}
            </Button>
          </Row>
        )
      }
    >
      <Column gap="24">
        {/* The session being booked, as a summary panel */}
        <Column background="brand-alpha-weak" border="brand-alpha-medium" radius="l" padding="16" gap="12">
          <Row horizontal="between" vertical="center" gap="8" wrap>
            <Text textVariant="label-default-s" onBackground="neutral-weak">
              Your session
            </Text>
            <Tag
              size="s"
              tone={isDaytimeSession ? 'warning' : 'accent'}
              prefixIcon={isDaytimeSession ? 'light' : 'dark'}
              label={isDaytimeSession ? 'Daytime · open to all' : 'Evening · open to all'}
            />
          </Row>
          <Row gap="24" wrap s={{ gap: '8' }}>
            <Row gap="8" vertical="center">
              <Icon name="calendar" size="s" onBackground="brand-medium" />
              <Text textVariant="body-strong-m">{formatDate(timeSlot.date)}</Text>
            </Row>
            <Row gap="8" vertical="center">
              <Icon name="time" size="s" onBackground="brand-medium" />
              <Text textVariant="body-strong-m">{formatTime(timeSlot.time)}</Text>
            </Row>
          </Row>
        </Column>

        {success ? (
          <Feedback
            tone="success"
            title="Registration successful!"
            description="You will receive a confirmation email shortly."
          />
        ) : (
          <Column as="form" id={FORM_ID} gap="16" onSubmit={handleSubmit(onSubmit)}>
            {error && <Feedback tone="danger" description={error} />}

            <Input
              id="name"
              type="text"
              label="Full name"
              {...register('name', { required: 'Name is required' })}
              errorMessage={errors.name?.message}
            />

            <Input
              id="email"
              type="email"
              label="Email address"
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address'
                }
              })}
              errorMessage={errors.email?.message}
            />

            {/* Organization/Agency Name - Optional, defaults to "Public" */}
            <Input
              id="agencyName"
              type="text"
              label="Organization/Agency name (optional)"
              {...register('agencyName')}
              description='If left blank, will default to "Public"'
            />

            {/* Language Selection - Only for evening sessions */}
            {!isDaytimeSession && (
              <Controller
                name="language"
                control={control}
                rules={{ required: 'Language selection is required for evening sessions' }}
                render={({ field, fieldState }) => (
                  <Select
                    id="language"
                    label="Preferred language"
                    options={LANGUAGES}
                    value={field.value ?? ''}
                    onValueChange={(value) => field.onChange(value as string)}
                    errorMessage={fieldState.error?.message}
                  />
                )}
              />
            )}
          </Column>
        )}
      </Column>
    </Dialog>
  );
}
