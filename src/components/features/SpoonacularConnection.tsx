import { ExternalLink, Info } from 'lucide-react';
import { useProviderStatus } from '@/hooks/useProviderStatus';
import ServiceConnection from '@/components/features/ServiceConnection';
import { RECIPE_PROVIDER_ICON, type ConnectionInfo } from '@/constants/connections';

const CONNECTION: ConnectionInfo = {
  id: 'spoonacular',
  title: 'Spoonacular',
  icon: RECIPE_PROVIDER_ICON,
  description: 'Recipe discovery, full recipe information, ingredient substitutions and ingredient-based nutrition analysis use a secure Edge Function.',
  features: [],
  note: 'A configured key does not verify endpoint access or subscription limits. Quota figures are server-instance observations; use the provider dashboard for authoritative account-wide usage.',
};

export default function SpoonacularConnection() {
  const { query, badge } = useProviderStatus();
  const status = query.isError ? undefined : query.data;
  return (
    <ServiceConnection connection={CONNECTION} badge={badge}>
      {query.error && <p role="alert" className="mt-4 flex items-start gap-2 text-destructive"><Info size={20} className="shrink-0" aria-hidden="true" />{query.error.message}</p>}
      <dl className="mt-5 grid grid-cols-2 gap-4">
        <div><dt className="text-muted-foreground">Points used today</dt><dd className="mt-2 text-2xl font-bold text-primary">{status?.quota?.used ?? '—'}</dd></div>
        <div><dt className="text-muted-foreground">Points remaining</dt><dd className="mt-2 text-2xl font-bold text-primary">{status?.quota?.remaining ?? '—'}</dd></div>
      </dl>
      {status?.quota?.observedAt && <p className="mt-4 text-muted-foreground">Last quota observation: {new Date(status.quota.observedAt).toLocaleString()}</p>}
      {!query.isError && query.data && !query.data.configured && <p className="mt-4 text-muted-foreground">Configure SPOONACULAR_API_KEY in Cloud → Secrets to enable recipe requests. Never place it in frontend code.</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh status</button>
        <a className="btn-secondary" href="https://spoonacular.com/food-api/console#Dashboard" target="_blank" rel="noopener noreferrer">API dashboard<ExternalLink size={16} aria-hidden="true" /></a>
      </div>
    </ServiceConnection>
  );
}
