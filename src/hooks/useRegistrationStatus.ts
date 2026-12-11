import { useQuery } from '@tanstack/react-query';
import type { RegistrationStatus } from '@/lib/registration';

export const REGISTRATION_STATUS_KEY = ['registration-status'];

/**
 * Whether sign-ups are open. While closed it checks again hourly and right at the
 * opening time, so a page left open switches over by itself.
 */
export const useRegistrationStatus = () =>
  useQuery<RegistrationStatus>({
    queryKey: REGISTRATION_STATUS_KEY,
    queryFn: async () => {
      const response = await fetch('/api/registration-status');
      if (!response.ok) throw new Error('Failed to load the registration status');
      return response.json();
    },
    refetchInterval: ({ state: { data } }) =>
      !data || data.open
        ? false
        : Math.min(Math.max(new Date(data.opensAt).getTime() - Date.now() + 500, 5_000), 3_600_000),
  });
