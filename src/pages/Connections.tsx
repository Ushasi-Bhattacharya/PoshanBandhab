import { useApp } from '@/stores/AppStore';
import { CONNECTIONS } from '@/constants/connections';
import PageHeading from '@/components/features/PageHeading';
import ServiceConnection from '@/components/features/ServiceConnection';
import SpoonacularConnection from '@/components/features/SpoonacularConnection';

export default function Connections() {
  const { syncStatus } = useApp();
  return (
    <>
      <PageHeading
        title="Connected services. Clear boundaries."
        description="Review your OnSpace Cloud workspace, server-side AI adapter and recipe provider configuration without exposing credentials."
        eyebrow="System Connections"
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {CONNECTIONS.filter(connection => connection.id !== 'security').map(connection => (
          <ServiceConnection
            key={connection.id}
            connection={connection}
            badge={connection.id === 'backend' ? `Workspace: ${syncStatus}` : 'Availability not verified'}
          />
        ))}
        <SpoonacularConnection />
        {CONNECTIONS.filter(connection => connection.id === 'security').map(connection => (
          <ServiceConnection key={connection.id} connection={connection} />
        ))}
      </div>
    </>
  );
}
