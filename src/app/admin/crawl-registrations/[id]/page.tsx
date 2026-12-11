'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Checkbox, Column, Form, Input } from '@once-ui-system/core';
import { formatDate, formatTimeRange } from '@/lib/utils';
import { ConfirmDeleteDialog } from '../../_components/AdminTable';
import {
  DetailShell,
  Facts,
  FormActions,
  StatusField,
  surface,
  useAdminRecord,
  useSaveRecord,
  type RegistrationStatusValue,
  FormCell,
} from '../../_components/detail';
import { useDeleteRecord } from '../../_components/queries';
import type { AdminCrawlRegistration } from '../../_components/types';

export default function EditCrawlRegistrationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = useAdminRecord<AdminCrawlRegistration>(
    ['admin-crawl-registration', id],
    `/api/admin/crawl-registrations/${id}`,
    'crawl registration',
  );

  return (
    <DetailShell
      title="Edit Crawl Registration"
      subtitle={() => 'Update the name, email, status or email-sent flag'}
      noun="crawl registration"
      query={query}
    >
      {(registration) => (
        <>
          <Facts
            title="Site crawl"
            items={[
              { label: 'Crawl', value: registration.crawlName },
              { label: 'Location', value: registration.crawlLocation },
              { label: 'Address', value: registration.crawlAddress },
              {
                label: 'When',
                value: registration.crawlDate
                  ? `${formatDate(registration.crawlDate)}${
                      registration.crawlTime ? ` · ${formatTimeRange(registration.crawlTime, registration.crawlEndTime)}` : ''
                    }`
                  : '',
              },
            ]}
          />
          <CrawlRegistrationForm registration={registration} />
        </>
      )}
    </DetailShell>
  );
}

function CrawlRegistrationForm({ registration }: { registration: AdminCrawlRegistration }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: registration.name,
    email: registration.email,
    status: registration.status as RegistrationStatusValue,
    emailSent: registration.emailSent ?? false,
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // The crawls list shows registration counts, so refresh it too.
  const save = useSaveRecord<typeof form>(
    `/api/admin/crawl-registrations/${registration._id}`,
    [['admin-crawl-registration', registration._id], ['admin-crawl-registrations'], ['admin-crawls']],
    'crawl registration',
  );
  const remove = useDeleteRecord(
    '/api/admin/crawl-registrations',
    [['admin-crawl-registrations'], ['admin-crawls']],
    'crawl registration',
  );

  return (
    <Column {...surface} flex={2} fillWidth>
      <Form
        as="form"
        density="spacious"
        columns={{ xl: 2, l: 2, m: 2, s: 1 }}
        pending={save.isPending}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(form);
        }}
      >
        <Input
          id="name"
          label="Name"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          autoComplete="off"
          required
        />
        <Input
          id="email"
          type="email"
          label="NYCPS email"
          placeholder="user@schools.nyc.gov"
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          autoComplete="off"
          required
        />
        <StatusField span={2} value={form.status} onChange={(value) => set('status', value)} />
        <FormCell span={2}>
          <Checkbox
            label="Confirmation email sent"
            description="Tick this once the registrant has been emailed. Confirmed registrations left unticked are picked up by the email flow."
            checked={form.emailSent}
            onCheckedChange={(checked) => set('emailSent', checked)}
          />
        </FormCell>
        <FormActions
          span={2}
          saving={save.isPending}
          error={save.error}
          onDelete={() => setConfirmingDelete(true)}
          deleting={remove.isPending}
        />
      </Form>
      <ConfirmDeleteDialog
        open={confirmingDelete}
        title="Delete crawl registration?"
        description={`This permanently removes ${registration.name}'s crawl registration. It can't be undone.`}
        pending={remove.isPending}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(registration._id, {
            onSuccess: () => router.push('/admin'),
            onSettled: () => setConfirmingDelete(false),
          })
        }
      />
    </Column>
  );
}
