'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { type TableColumn } from '@once-ui-system/core';
import { formatDate, formatTime } from '@/lib/utils';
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
import { useAdminRegistrations, useAdminSessions, useDeleteRecord } from './queries';
import { byDate, byNumber, byText, downloadCsv, searchFields, yesNo } from './tableUtils';
import {
  matchesEmail,
  matchesStatus,
  type AdminRegistration,
  type AdminSession,
  type EmailFilter,
  type StatusFilter,
} from './types';

const matchSearch = searchFields<AdminRegistration>((r) => [r.name, r.email, r.programName]);

export function RegistrationsTab() {
  const router = useRouter();
  const registrations = useAdminRegistrations();
  const sessions = useAdminSessions();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [emailFilter, setEmailFilter] = useState<EmailFilter>('all');
  const [toDelete, setToDelete] = useState<AdminRegistration | null>(null);
  const remove = useDeleteRecord('/api/admin/registrations', [['admin-registrations']], 'registration');

  const sessionById = useMemo(
    () => new Map((sessions.data ?? []).map((s) => [s._id, s] as const)),
    [sessions.data],
  );
  const sessionOf = (reg: AdminRegistration): AdminSession | undefined => sessionById.get(reg.sessionId);

  const rows = (registrations.data ?? []).filter(
    (r) => matchesStatus(r.status, statusFilter) && matchesEmail(r.emailSent, emailFilter),
  );

  const sessionLabel = (reg: AdminRegistration) => {
    const s = sessionOf(reg);
    return s ? `${formatDate(s.sessionDate)} · ${formatTime(s.sessionTime)}` : undefined;
  };
  const affiliation = (r: AdminRegistration) => (r.isNYCPSStaff ? 'NYCPS staff' : r.agencyName || 'Not NYCPS');

  const columns: TableColumn<AdminRegistration>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      sort: byText((r) => r.name),
      cell: (r) => (
        <NameCell href={`/admin/registrations/${r._id}`} name={r.name} detail={r.email} mobileDetail={r.programName} />
      ),
    },
    {
      key: 'programName',
      header: 'Program & session',
      sortable: true,
      sort: byText((r) => r.programName),
      hide: { s: true },
      cell: (r) => <TwoLineCell main={r.programName} detail={sessionLabel(r)} />,
    },
    {
      key: 'language',
      header: 'Language',
      sortable: true,
      sort: byText((r) => r.language),
      hide: { m: true },
    },
    {
      key: 'affiliation',
      header: 'Affiliation',
      sortable: true,
      sort: byText(affiliation),
      hide: { m: true },
      cell: affiliation,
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

  const exportCsv = (shown: AdminRegistration[]) =>
    downloadCsv(
      'registrations',
      ['Name', 'Email', 'Language', 'Program', 'Agency', 'NYCPS Staff', 'Status', 'Email Sent', 'Session Date', 'Session Time', 'Registered Date'],
      shown.map((r) => {
        const s = sessionOf(r);
        return [
          r.name,
          r.email,
          r.language,
          r.programName,
          r.agencyName || '',
          yesNo(r.isNYCPSStaff),
          r.status,
          yesNo(r.emailSent),
          s ? formatDate(s.sessionDate) : '',
          s ? formatTime(s.sessionTime) : '',
          new Date(r.createdAt).toLocaleString(),
        ];
      }),
    );

  return (
    <>
      <AdminTable
        noun="registrations"
        query={registrations}
        allRows={registrations.data}
        rows={rows}
        columns={columns}
        getRowId={(r) => r._id}
        matchSearch={matchSearch}
        emptyIcon="people"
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
          { icon: 'edit', tooltip: 'Edit registration', onClick: (r) => router.push(`/admin/registrations/${r._id}`) },
          { icon: 'trash', tooltip: 'Delete registration', tone: 'danger', onClick: (r) => setToDelete(r) },
        ]}
      />
      <ConfirmDeleteDialog
        open={toDelete !== null}
        title="Delete registration?"
        description={`This permanently removes ${toDelete?.name ?? 'this person'}'s registration. It can't be undone.`}
        pending={remove.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() => toDelete && remove.mutate(toDelete._id, { onSettled: () => setToDelete(null) })}
      />
    </>
  );
}
