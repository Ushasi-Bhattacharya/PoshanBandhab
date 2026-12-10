import { Database, Server, ShieldCheck, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface ConnectionInfo {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  features: string[];
  note: string;
}

export const CONNECTIONS: ConnectionInfo[] = [
  {
    id: 'backend',
    title: 'OnSpace Cloud',
    icon: Server,
    description: 'The project backend provides Supabase-compatible authentication, PostgreSQL, private file storage and serverless Edge Functions.',
    features: [
      'Signed-in access to private nutrition workspaces',
      'Row Level Security for personal records',
      'Private storage for recipe plating images',
      'Server-side recipe provider requests',
    ],
    note: 'Workspace sync reflects workspace saves, not the health of every backend service. Other services may report separate errors.',
  },
  {
    id: 'ai',
    title: 'Gemini AI adapter',
    icon: Sparkles,
    description: 'The current server-side adapter targets Gemini for recipe assistance and plating. Its availability is not checked by the recipe provider status request.',
    features: [
      'NutriBuddy request interpretation',
      'Original recipe generation and adaptation',
      'Recipe-grounded plating image generation',
    ],
    note: 'The current adapter requires GEMINI_API_KEY and supported models in backend secrets. Availability is confirmed only by a successful AI request; generated recipes and images are untested.',
  },
  {
    id: 'security',
    title: 'Security and data boundaries',
    icon: ShieldCheck,
    description: 'Keep personal records private and treat provider and AI outputs as information to review, not safety guarantees.',
    features: [
      'Edge Functions authenticate private workspace requests',
      'Provider keys and privileged credentials remain server-side',
      'Dietary exclusions are rechecked before recipe use',
      'Ingredient checks cannot establish cross-contamination safety',
    ],
    note: 'Personal measurements are records for reference, not medical diagnoses. Review ingredient labels and seek professional advice for health concerns.',
  },
];

export const RECIPE_PROVIDER_ICON = Database;
