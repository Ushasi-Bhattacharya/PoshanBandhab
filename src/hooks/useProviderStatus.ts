import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { spoonacularService } from '@/lib/spoonacularService';
import { useAuth } from '@/stores/AuthProvider';

export function useProviderStatus() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['provider-status', user?.id],
    queryFn: spoonacularService.status,
    enabled: Boolean(user),
    staleTime: 30_000,
    retry: false,
  });
  useEffect(() => {
    if (query.error) toast.error(`Provider status unavailable: ${query.error.message}`);
  }, [query.error]);
  const badge = query.isFetching ? 'Checking server configuration…'
    : query.isError ? 'Status unavailable'
    : query.data?.configured ? 'Server credential configured'
    : query.data ? 'Not configured' : 'Status not checked';
  return { query, badge };
}
