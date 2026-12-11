'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Checkbox, Column, Form, Input, NumberInput } from '@once-ui-system/core';
import RichTextEditor from '@/components/RichTextEditor';
import { ConfirmDeleteDialog } from '../../_components/AdminTable';
import {
  DetailShell,
  FormActions,
  LabeledControl,
  surface,
  useAdminRecord,
  useSaveRecord,
} from '../../_components/detail';
import { useDeleteRecord } from '../../_components/queries';

interface CrawlDetail {
  _id: string;
  name: string;
  location: string;
  address: string;
  date: string;
  time: string;
  endTime?: string;
  borough?: string;
  capacity?: number;
  available?: boolean;
  description?: string;
  _count?: { registrations: number };
}

// Native date and time pickers read and write YYYY-MM-DD and HH:MM, the format
// the crawls are stored in. A value in any other shape stays a text field so
// opening the page never blanks it.
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const fieldType = (value: string, pattern: RegExp, native: 'date' | 'time') =>
  !value || pattern.test(value) ? native : 'text';

export default function EditCrawlPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = useAdminRecord<CrawlDetail>(['admin-crawl', id], `/api/admin/crawls/${id}`, 'crawl event');

  return (
    <DetailShell
      title="Edit Crawl Event"
      subtitle={(crawl) => {
        const count = crawl._count?.registrations ?? 0;
        return `${count} confirmed registration${count === 1 ? '' : 's'} for this crawl`;
      }}
      noun="crawl event"
      query={query}
    >
      {(crawl) => <CrawlForm crawl={crawl} />}
    </DetailShell>
  );
}

function CrawlForm({ crawl }: { crawl: CrawlDetail }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: crawl.name,
    location: crawl.location,
    address: crawl.address,
    date: crawl.date,
    time: crawl.time,
    endTime: crawl.endTime ?? '',
    borough: crawl.borough ?? '',
    capacity: crawl.capacity ?? 15,
    available: crawl.available ?? true,
    description: crawl.description ?? '',
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const save = useSaveRecord<typeof form>(
    `/api/admin/crawls/${crawl._id}`,
    [['admin-crawl', crawl._id], ['admin-crawls'], ['admin-crawl-registrations'], ['crawls']],
    'crawl event',
  );
  const remove = useDeleteRecord(
    '/api/admin/crawls',
    [['admin-crawls'], ['admin-crawl-registrations'], ['crawls']],
    'crawl event',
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
        <Input id="name" label="Event name" value={form.name} onChange={(e) => set('name', e.target.value)} span={2} required />
        <Input
          id="location"
          label="Location"
          value={form.location}
          onChange={(e) => set('location', e.target.value)}
          span={2}
          required
        />
        <Input
          id="address"
          label="Address"
          value={form.address}
          onChange={(e) => set('address', e.target.value)}
          span={2}
          required
        />
        <Input
          id="date"
          type={fieldType(form.date, DATE, 'date')}
          label="Date"
          placeholder="YYYY-MM-DD"
          value={form.date}
          onChange={(e) => set('date', e.target.value)}
          required
        />
        <Input id="borough" label="Borough" value={form.borough} onChange={(e) => set('borough', e.target.value)} />
        <Input
          id="time"
          type={fieldType(form.time, TIME, 'time')}
          label="Start time"
          placeholder="09:00"
          value={form.time}
          onChange={(e) => set('time', e.target.value)}
          required
        />
        <Input
          id="end-time"
          type={fieldType(form.endTime, TIME, 'time')}
          label="End time"
          placeholder="12:00"
          value={form.endTime}
          onChange={(e) => set('endTime', e.target.value)}
        />
        <NumberInput
          id="capacity"
          label="Capacity"
          min={1}
          value={form.capacity}
          onValueChange={(value) => set('capacity', Number.isFinite(value) && value >= 1 ? value : 1)}
          required
        />
        <Column vertical="center">
          <Checkbox
            label="Open for registration"
            checked={form.available}
            onCheckedChange={(checked) => set('available', checked)}
          />
        </Column>
        <LabeledControl labelId="description-label" label="Description" span={2}>
          <RichTextEditor
            value={form.description}
            onChange={(value) => set('description', value)}
            placeholder="Add a rich description (headings, lists, bold, links)..."
            required
          />
        </LabeledControl>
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
        title="Delete crawl event?"
        description={`This permanently removes "${crawl.name}" and every registration for it. It can't be undone.`}
        pending={remove.isPending}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() =>
          remove.mutate(crawl._id, {
            onSuccess: () => router.push('/admin'),
            onSettled: () => setConfirmingDelete(false),
          })
        }
      />
    </Column>
  );
}
