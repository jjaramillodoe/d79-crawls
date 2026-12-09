'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { type TableColumn } from '@once-ui-system/core';
import { formatDate, formatTimeRange } from '@/lib/utils';
import { AdminTable, ConfirmDeleteDialog } from './AdminTable';
import {
  CreatedCell,
  EmailFilterControl,
  EmailTag,
  NameCell,
  StatusFilterControl,
  StatusTag,
  TwoLineCell,
} from './cells';
import { useAdminCrawlRegistrations, useDeleteRecord } from './queries';
import { byDate, byNumber, byText, downloadCsv, searchFields, yesNo } from './tableUtils';
import {
  matchesEmail,
  matchesStatus,
  type AdminCrawlRegistration,
  type EmailFilter,
  type StatusFilter,
} from './types';

const matchSearch = searchFields<AdminCrawlRegistration>((r) => [r.name, r.email, r.crawlName, r.crawlLocation]);


export function CrawlRegistrationsTab() {
  const router = useRouter();
  const registrations = useAdminCrawlRegistrations();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [emailFilter, setEmailFilter] = useState<EmailFilter>('all');
  const [toDelete, setToDelete] = useState<AdminCrawlRegistration | null>(null);
  // The crawls list shows registration counts, so refresh it too.
  const remove = useDeleteRecord(
    '/api/admin/crawl-registrations',
    [['admin-crawl-registrations'], ['admin-crawls']],
    'crawl registration',
  );

  const rows = (registrations.data ?? []).filter(
    (r) => matchesStatus(r.status, statusFilter) && matchesEmail(r.emailSent, emailFilter),
  );

  const columns: TableColumn<AdminCrawlRegistration>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      sort: byText((r) => r.name),
      cell: (r) => (
        <NameCell
          href={`/admin/crawl-registrations/${r._id}`}
          name={r.name}
          detail={r.email}
          mobileDetail={r.crawlName || undefined}
        />
      ),
    },
    {
      key: 'crawlName',
      header: 'Crawl',
      sortable: true,
      sort: byText((r) => r.crawlName),
      hide: { s: true },
      cell: (r) => <TwoLineCell main={r.crawlName || '-'} detail={r.crawlAddress || undefined} />,
    },
    {
      key: 'crawlDate',
      header: 'Date & time',
      sortable: true,
      sort: byDate((r) => r.crawlDate),
      hide: { m: true },
      cell: (r) =>
        r.crawlDate ? (
          <TwoLineCell
            main={formatDate(r.crawlDate)}
            detail={r.crawlTime ? formatTimeRange(r.crawlTime, r.crawlEndTime) : undefined}
          />
        ) : (
          '-'
        ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sort: byText((r) => r.status),
      cell: (r) => <StatusTag status={r.status} />,
    },
    {
      key: 'emailSent',
      header: 'Email',
      sortable: true,
      sort: byNumber((r) => Number(Boolean(r.emailSent))),
      hide: { s: true },
      cell: (r) => <EmailTag sent={r.emailSent} />,
    },
    {
      key: 'createdAt',
      header: 'Registered',
      sortable: true,
      sort: byDate((r) => r.createdAt),
      hide: { m: true },
      cell: (r) => <CreatedCell value={r.createdAt} />,
    },
  ];

  const exportCsv = (shown: AdminCrawlRegistration[]) =>
    downloadCsv(
      'crawl-registrations',
      ['Name', 'Email', 'Crawl', 'Location', 'Address', 'Date', 'Time', 'Status', 'Email Sent', 'Registered'],
      shown.map((r) => [
        r.name,
        r.email,
        r.crawlName || '',
        r.crawlLocation || '',
        r.crawlAddress || '',
        formatDate(r.crawlDate),
        formatTimeRange(r.crawlTime, r.crawlEndTime),
        r.status,
        yesNo(r.emailSent),
        new Date(r.createdAt).toLocaleString(),
      ]),
    );

  return (
    <>
      <AdminTable
        noun="crawl registrations"
        query={registrations}
        allRows={registrations.data}
        rows={rows}
        columns={columns}
        getRowId={(r) => r._id}
        matchSearch={matchSearch}
        emptyIcon="mapPin"
        filtersActive={statusFilter !== 'all' || emailFilter !== 'all'}
        onClearFilters={() => {
          setStatusFilter('all');
          setEmailFilter('all');
        }}
        onExport={exportCsv}
        filters={
          <>
            <StatusFilterControl value={statusFilter} onChange={setStatusFilter} />
            <EmailFilterControl value={emailFilter} onChange={setEmailFilter} />
          </>
        }
        actions={[
          {
            icon: 'edit',
            tooltip: 'Edit crawl registration',
            onClick: (r) => router.push(`/admin/crawl-registrations/${r._id}`),
          },
          { icon: 'trash', tooltip: 'Delete crawl registration', tone: 'danger', onClick: (r) => setToDelete(r) },
        ]}
      />
      <ConfirmDeleteDialog
        open={toDelete !== null}
        title="Delete crawl registration?"
        description={`This permanently removes ${toDelete?.name ?? 'this person'}'s crawl registration. It can't be undone.`}
        pending={remove.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => toDelete && remove.mutate(toDelete._id, { onSettled: () => setToDelete(null) })}
      />
    </>
  );
}
