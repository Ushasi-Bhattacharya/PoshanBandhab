import type { ReactNode } from 'react';
import type { ConnectionInfo } from '@/constants/connections';

interface ServiceConnectionProps {
  connection: ConnectionInfo;
  badge?: string;
  children?: ReactNode;
}

export default function ServiceConnection({ connection, badge, children }: ServiceConnectionProps) {
  const Icon = connection.icon;
  return (
    <section className="panel p-6" aria-labelledby={`connection-${connection.id}`}>
      <Icon size={28} className="text-primary" aria-hidden="true" />
      <h2 id={`connection-${connection.id}`} className="mt-4 text-xl font-bold">{connection.title}</h2>
      {badge && <span className="chip mt-3" role="status">{badge}</span>}
      <p className="mt-4 leading-relaxed text-muted-foreground">{connection.description}</p>
      {connection.features.length > 0 && (
        <ul className="mt-5 list-disc space-y-3 pl-5 leading-relaxed">
          {connection.features.map(feature => <li key={feature}>{feature}</li>)}
        </ul>
      )}
      {children}
      <p className="mt-5 leading-relaxed text-muted-foreground">{connection.note}</p>
    </section>
  );
}
