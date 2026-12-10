
import { useQuery } from '@tanstack/react-query';
import {
  ExternalLink,
  ShieldCheck,
  Database,
  Sparkles,
  Server,
  Activity
} from 'lucide-react';

import { useApp } from '@/stores/AppStore';
import { spoonacularService } from '@/lib/spoonacularService';
import PageHeading from '@/components/features/PageHeading';

export default function Connections() {
  const { syncStatus } = useApp();

  const query = useQuery({
    queryKey: ['provider-status'],
    queryFn: spoonacularService.status,
    staleTime: 0,
    retry: false
  });

  const status = query.data;

  return (
    <>
      <PageHeading
        title="Independent services. Clear boundaries."
        description="POSHAN BANDHAB uses its own Supabase project, server-side AI integration and recipe provider connection."
        eyebrow="System Connections"
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">

        {/* SUPABASE */}
        <section className="panel p-6">
          <Database size={28} className="text-primary" />

          <h2 className="mt-4 text-xl font-bold">
            Supabase
          </h2>

          <span className="chip mt-3">
            Workspace: {syncStatus}
          </span>

          <p className="mt-4 leading-relaxed text-muted-foreground">
            Supabase provides authentication, private user
            workspaces, database storage and Edge Functions.
            Each signed-in user accesses their own records.
          </p>

          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <ShieldCheck size={17} className="mt-0.5 text-primary" />
              Private user authentication
            </li>

            <li className="flex items-start gap-2">
              <Database size={17} className="mt-0.5 text-primary" />
              PostgreSQL database with Row Level Security
            </li>

            <li className="flex items-start gap-2">
              <Activity size={17} className="mt-0.5 text-primary" />
              Cloud storage for personal vital readings
            </li>

            <li className="flex items-start gap-2">
              <Server size={17} className="mt-0.5 text-primary" />
              Server-side Edge Functions
            </li>
          </ul>

          <p className="mt-5 text-sm text-muted-foreground">
            Provider credentials and privileged database
            credentials must remain in server-side secrets.
            They must never be placed in frontend code.
          </p>
        </section>

        {/* GEMINI */}
        <section className="panel p-6">
          <Sparkles size={28} className="text-primary" />

          <h2 className="mt-4 text-xl font-bold">
            Gemini AI
          </h2>

          <span className="chip mt-3">
            Server-side AI adapter
          </span>

          <p className="mt-4 leading-relaxed text-muted-foreground">
            The provider-independent AI adapter currently
            connects the application to Gemini.
          </p>

          <ul className="mt-5 space-y-3 text-sm">
            <li>NutriBuddy request interpretation</li>
            <li>Original recipe generation</li>
            <li>Existing recipe adaptation</li>
            <li>Recipe plating image generation</li>
          </ul>

          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Gemini availability is confirmed only when a
            configured backend request succeeds. The API
            credential is intended to be stored as a
            Supabase Edge Function secret.
          </p>

          <p className="mt-3 text-xs text-muted-foreground">
            AI-generated recipes and plating images are
            not professionally tested or certified.
          </p>
        </section>

        {/* SPOONACULAR */}
        <section className="panel p-6">
          <Database size={28} className="text-primary" />

          <h2 className="mt-4 text-xl font-bold">
            Spoonacular
          </h2>

          <span className="chip mt-3">
            {query.isPending
              ? 'Checking server configuration…'
              : query.isError
                ? 'Status unavailable'
                : status?.configured
                  ? 'Server credential configured'
                  : 'Not configured'}
          </span>

          {query.error && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {query.error.message}
            </p>
          )}

          <p className="mt-4 leading-relaxed text-muted-foreground">
            Spoonacular provides recipe discovery, complete
            recipe information, ingredient substitutions
            and ingredient-based nutritional analysis.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">
                Points used today
              </p>
              <p className="mt-2 text-2xl font-bold text-primary">
                {status?.quota.used ?? '—'}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Points remaining
              </p>
              <p className="mt-2 text-2xl font-bold text-primary">
                {status?.quota.remaining ?? '—'}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Quota values are observations from the active
            server instance. Check your provider dashboard
            for authoritative account-wide usage.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              className="btn-secondary"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Refresh status
            </button>

            <a
              className="btn-secondary"
              href="https://spoonacular.com/food-api/console#Dashboard"
              target="_blank"
              rel="noreferrer"
            >
              API dashboard
              <ExternalLink size={16} />
            </a>
          </div>
        </section>

        {/* SECURITY */}
        <section className="panel p-6">
          <ShieldCheck size={28} className="text-primary" />

          <h2 className="mt-4 text-xl font-bold">
            Security and data boundaries
          </h2>

          <ul className="mt-5 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>
              User data is stored in the independent Supabase
              project.
            </li>

            <li>
              Edge Functions authenticate requests before
              accessing private workspace information.
            </li>

            <li>
              AI and Spoonacular credentials remain on the
              server.
            </li>

            <li>
              Vital readings are personal records, not
              medical diagnoses.
            </li>

            <li>
              Automated ingredient checks cannot guarantee
              the absence of cross-contamination.
            </li>
          </ul>
        </section>

      </div>
    </>
  );
}
