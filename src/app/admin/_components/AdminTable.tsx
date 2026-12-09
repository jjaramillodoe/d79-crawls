'use client';

import { useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  EmptyState,
  Feedback,
  Row,
  Table,
  type IconName,
  type TableAction,
  type TableColumn,
  type TableSort,
} from '@once-ui-system/core';
import { visibleRows } from './tableUtils';

interface AdminTableProps<T> {
  /** Plural, lower case: "sessions". */
  noun: string;
  query: { isLoading: boolean; isError: boolean; isFetching: boolean; refetch: () => unknown };
  /** Every record, before the toolbar filters. */
  allRows: T[] | undefined;
  /** The records the toolbar filters leave. */
  rows: T[];
  columns: TableColumn<T>[];
  getRowId: (row: T) => string;
  matchSearch: (row: T, query: string) => boolean;
  actions?: TableAction<T>[];
  filters?: ReactNode;
  filtersActive?: boolean;
  onClearFilters?: () => void;
  /** Gets the searched, sorted rows the table is showing. */
  onExport?: (rows: T[]) => void;
  emptyIcon: IconName;
}

export function AdminTable<T>({
  noun,
  query,
  allRows,
  rows,
  columns,
  getRowId,
  matchSearch,
  actions,
  filters,
  filtersActive,
  onClearFilters,
  onExport,
  emptyIcon,
}: AdminTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<TableSort | null>(null);

  if (query.isError) {
    return (
      <Feedback tone="danger" title={`Couldn't load ${noun}`} description="Check your connection and try again.">
        <Row marginTop="12">
          <Button
            variant="secondary"
            size="s"
            prefixIcon="refresh"
            loading={query.isFetching}
            onClick={() => query.refetch()}
          >
            Retry
          </Button>
        </Row>
      </Feedback>
    );
  }

  const shown = () => visibleRows(rows, columns, search, sort, matchSearch);

  return (
    <Table
      aria-label={noun}
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      loading={query.isLoading}
      searchable
      searchPlaceholder={`Search ${noun}`}
      search={search}
      onSearchChange={setSearch}
      matchSearch={matchSearch}
      sort={sort}
      onSortChange={setSort}
      paginated
      defaultPerPage={25}
      perPageOptions={[10, 25, 50, 100]}
      actions={actions}
      toolbar={
        <Row gap="8" vertical="center" wrap>
          {filters}
          {onExport && (
            <Button
              variant="secondary"
              size="s"
              prefixIcon="download"
              disabled={rows.length === 0}
              onClick={() => onExport(shown())}
            >
              Export CSV
            </Button>
          )}
        </Row>
      }
      emptyState={
        allRows?.length && filtersActive ? (
          <EmptyState
            icon="filter"
            title={`No ${noun} match these filters`}
            titleAs="h3"
            size="s"
            action={
              <Button size="s" variant="secondary" onClick={onClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState icon={emptyIcon} title={`No ${noun} yet`} titleAs="h3" size="s" />
        )
      }
    />
  );
}

/** Asks before a delete; stays open with a loading button until it settles. */
export function ConfirmDeleteDialog({
  open,
  title,
  description,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => !pending && onClose()}
      title={title}
      description={description}
      footer={
        <Row fillWidth horizontal="end" gap="8">
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button tone="danger" prefixIcon="trash" loading={pending} onClick={onConfirm}>
            Delete
          </Button>
        </Row>
      }
    />
  );
}
