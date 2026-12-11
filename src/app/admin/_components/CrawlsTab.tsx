'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Text, type TableColumn } from '@once-ui-system/core';
import { formatDate, formatShortDate, formatTimeRange } from '@/lib/utils';
import { AdminTable, ConfirmDeleteDialog } from './AdminTable';
import { CapacityCell, NameCell, TwoLineCell } from './cells';
import { useAdminCrawls, useDeleteRecord } from './queries';
import { byDate, byNumber, byText, searchFields } from './tableUtils';
import type { AdminCrawl } from './types';

const regCount = (c: AdminCrawl) => c._count?.registrations ?? 0;
const spotsLeft = (c: AdminCrawl) => Math.max(0, c.capacity - regCount(c));

const matchSearch = searchFields<AdminCrawl>((c) => [c.name, c.location, c.address, c.borough, c.description]);

/** One line, clipped, with the whole text on hover. */
function ClippedText({ text }: { text: string }) {
  return text ? (
    <Text textVariant="body-default-s" title={text} style={{ display: 'block', maxWidth: '12rem' }} truncate>
      {text}
    </Text>
  ) : (
    '-'
  );
}

export function CrawlsTab() {
  const router = useRouter();
  const crawls = useAdminCrawls();
  const [toDelete, setToDelete] = useState<AdminCrawl | null>(null);
  const remove = useDeleteRecord(
    '/api/admin/crawls',
    [['admin-crawls'], ['admin-crawl-registrations']],
    'crawl event',
  );

  const columns: TableColumn<AdminCrawl>[] = [
    {
      key: 'name',
      header: 'Event',
      sortable: true,
      sort: byText((c) => c.name),
      cell: (c) => (
        <NameCell
          href={`/admin/crawls/${c.id}`}
          name={c.name}
          detail={c.location}
          mobileDetail={`${formatShortDate(c.date)} · ${formatTimeRange(c.time, c.endTime)}`}
        />
      ),
    },
    {
      key: 'borough',
      header: 'Borough',
      sortable: true,
      sort: byText((c) => c.borough),
      hide: { s: true },
      cell: (c) => c.borough || '-',
    },
    { key: 'address', header: 'Address', hide: { m: true }, cell: (c) => <ClippedText text={c.address} /> },
    {
      key: 'date',
      header: 'Date & time',
      sortable: true,
      sort: byDate((c) => c.date),
      hide: { s: true },
      cell: (c) => <TwoLineCell main={formatShortDate(c.date)} detail={formatTimeRange(c.time, c.endTime)} />,
    },
    {
      key: 'regCount',
      header: 'Registered',
      sortable: true,
      sort: byNumber(regCount),
      cell: (c) => <CapacityCell count={regCount(c)} capacity={c.capacity} />,
    },
    {
      key: 'spotsLeft',
      header: 'Spots left',
      sortable: true,
      sort: byNumber(spotsLeft),
      align: 'right',
      hide: { s: true },
      cell: (c) => String(spotsLeft(c)),
    },
  ];

  return (
    <>
      <AdminTable
        noun="crawls"
        query={crawls}
        allRows={crawls.data}
        rows={crawls.data ?? []}
        columns={columns}
        getRowId={(c) => c.id}
        matchSearch={matchSearch}
        emptyIcon="mapPin"
        actions={[
          { icon: 'edit', tooltip: 'Edit crawl', onClick: (c) => router.push(`/admin/crawls/${c.id}`) },
          { icon: 'trash', tooltip: 'Delete crawl and its registrations', tone: 'danger', onClick: (c) => setToDelete(c) },
        ]}
      />
      <ConfirmDeleteDialog
        open={toDelete !== null}
        title="Delete crawl event?"
        description={`This permanently removes "${toDelete?.name ?? ''}" and every registration for it. It can't be undone.`}
        pending={remove.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </>
  );
}
