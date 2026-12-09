import type { TableColumn, TableSort } from '@once-ui-system/core';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export const byText =
  <T,>(get: (row: T) => string | undefined | null) =>
  (a: T, b: T) =>
    collator.compare(get(a) ?? '', get(b) ?? '');

export const byNumber =
  <T,>(get: (row: T) => number) =>
  (a: T, b: T) =>
    get(a) - get(b);

export const byDate = <T,>(get: (row: T) => string) => byNumber<T>((row) => new Date(get(row)).getTime() || 0);

/** "HH:MM" as minutes past midnight. */
export const minutesOf = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};

/** Case-insensitive search over the given fields; `query` arrives trimmed and lowercased. */
export const searchFields =
  <T,>(get: (row: T) => Array<string | undefined | null>) =>
  (row: T, query: string) =>
    get(row).some((value) => value?.toLowerCase().includes(query));

/**
 * The rows the Table is showing, in its order — what the CSV export writes.
 * Every sortable column in this dashboard defines `sort`, so this mirrors Table.
 */
export function visibleRows<T>(
  rows: T[],
  columns: TableColumn<T>[],
  search: string,
  sort: TableSort | null,
  matchSearch: (row: T, query: string) => boolean,
): T[] {
  const query = search.trim().toLowerCase();
  const found = query ? rows.filter((row) => matchSearch(row, query)) : rows;
  const compare = sort && columns.find((column) => column.key === sort.key)?.sort;
  if (!sort || !compare) return found;
  const direction = sort.direction === 'asc' ? 1 : -1;
  return [...found].sort((a, b) => direction * compare(a, b));
}

/** Writes a CSV (every field quoted) and downloads it as `${name}-YYYY-MM-DD.csv`. */
export function downloadCsv(name: string, header: string[], rows: Array<Array<string | number | boolean>>) {
  const quote = (value: string | number | boolean) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((row) => row.map(quote).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export const yesNo = (value: boolean | undefined) => (value ? 'Yes' : 'No');
