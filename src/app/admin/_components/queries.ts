'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@once-ui-system/core';
import type { AdminCrawl, AdminCrawlRegistration, AdminRegistration, AdminSession } from './types';

// One retry, so a failed load reaches its error state (with Retry) in a couple of seconds.
const retry = 1;

async function getJson<T>(url: string, what: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${what}`);
  return response.json();
}

// The tabs and the page header share these through React Query's cache, so
// each list is fetched once however many components read it.
export const useAdminSessions = () =>
  useQuery<AdminSession[]>({ queryKey: ['admin-sessions'], queryFn: () => getJson('/api/sessions', 'sessions'), retry });

export const useAdminRegistrations = () =>
  useQuery<AdminRegistration[]>({
    queryKey: ['admin-registrations'],
    queryFn: () => getJson('/api/registrations', 'registrations'),
    retry,
  });

export const useAdminCrawls = () =>
  useQuery<AdminCrawl[]>({ queryKey: ['admin-crawls'], queryFn: () => getJson('/api/crawls', 'crawls'), retry });

export const useAdminCrawlRegistrations = () =>
  useQuery<AdminCrawlRegistration[]>({
    queryKey: ['admin-crawl-registrations'],
    queryFn: () => getJson('/api/admin/crawl-registrations', 'crawl registrations'),
    retry,
  });

/** DELETE `${endpoint}/${id}`, then refresh the given lists; toasts the outcome. */
export function useDeleteRecord(endpoint: string, invalidate: string[][], noun: string) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${endpoint}/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Failed to delete ${noun}`);
      }
      return response.json();
    },
    onSuccess: async () => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      addToast({ tone: 'success', message: `Deleted the ${noun}.` });
    },
    onError: (error) => {
      addToast({ tone: 'danger', message: error instanceof Error ? error.message : `Failed to delete ${noun}` });
    },
  });
}
