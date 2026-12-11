'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Checkbox, Column, Form, Input, Select } from '@once-ui-system/core';
import { Language } from '@/types/registration';
import { toTitleCase } from '@/lib/utils';
import { ConfirmDeleteDialog } from '../../_components/AdminTable';
import {
  DetailShell,
  FormActions,
  StatusField,
  surface,
  useAdminRecord,
  useSaveRecord,
  type RegistrationStatusValue,
  FormCell,
} from '../../_components/detail';
import { useDeleteRecord } from '../../_components/queries';
import type { AdminRegistration } from '../../_components/types';

const languageLabel = (lang: string) => toTitleCase(lang.replace(/_/g, ' '));
const LANGUAGE_OPTIONS = Object.values(Language).map((lang) => ({ value: lang, label: languageLabel(lang) }));

/** The known languages, plus the saved one if it isn't among them, so the field never shows blank. */
const languageOptions = (current: string) =>
  !current || LANGUAGE_OPTIONS.some((o) => o.value === current)
    ? LANGUAGE_OPTIONS
    : [{ value: current, label: languageLabel(current) }, ...LANGUAGE_OPTIONS];

export default function EditRegistrationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = useAdminRecord<AdminRegistration>(
    ['admin-registration', id],
    `/api/admin/registrations/${id}`,
    'registration',
  );

  return (
    <DetailShell
      title="Edit Registration"
      subtitle={(reg) => `${reg.programName} · registered ${new Date(reg.createdAt).toLocaleDateString()}`}
      noun="registration"
      query={query}
    >
      {(registration) => <RegistrationForm registration={registration} />}
    </DetailShell>
  );
}

function RegistrationForm({ registration }: { registration: AdminRegistration }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: registration.name,
    email: registration.email,
    language: registration.language,
    agencyName: registration.agencyName || '',
    isNYCPSStaff: registration.isNYCPSStaff,
    status: registration.status as RegistrationStatusValue,
    emailSent: registration.emailSent || false,
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const save = useSaveRecord<typeof form>(
    `/api/admin/registrations/${registration._id}`,
    [['admin-registration', registration._id], ['admin-registrations']],
    'registration',
  );
  const remove = useDeleteRecord('/api/admin/registrations', [['admin-registrations']], 'registration');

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
          label="Email"
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          autoComplete="off"
          required
        />
        <Input id="program" label="Program" value={registration.programName} disabled />
        <Select
          id="language"
          label="Language"
          options={languageOptions(registration.language)}
          value={form.language}
          onValueChange={(value) => set('language', String(value))}
        />
        <Input
          id="agency"
          label="Agency name"
          value={form.agencyName}
          onChange={(e) => set('agencyName', e.target.value)}
          description="For attendees who aren't NYCPS staff"
        />
        <FormCell>
          <Checkbox
            label="NYCPS staff member"
            checked={form.isNYCPSStaff}
            onCheckedChange={(checked) => set('isNYCPSStaff', checked)}
          />
        </FormCell>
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
        title="Delete registration?"
        description={`This permanently removes ${registration.name}'s registration. It can't be undone.`}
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
