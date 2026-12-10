
import {
  createClient,
  FunctionsHttpError,
} from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Validate configuration before initialising Supabase.
if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase configuration is missing. ' +
    'Please check VITE_SUPABASE_URL and ' +
    'VITE_SUPABASE_PUBLISHABLE_KEY.'
  );
}
// Initialise the independent Supabase client.
export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

//Edge func
export async function invoke<T>(
  name: string,
  body: unknown
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(
    name,
    { body }
  );

  if (error) {
    let message = error.message;

    if (error instanceof FunctionsHttpError) {
      const responseText = await error.context.text();

      let parsed: { error?: string } | null = null;

      try {
        parsed = JSON.parse(responseText) as {
          error?: string;
        };
      } catch {
        // Expected when the gateway returns non-JSON text.
      }

      message =
        parsed?.error ||
        `Request failed (HTTP ${error.context.status}). ` +
        'Please retry or sign in again.';
    }

    throw new Error(message);
  }

  const serverError = (
    data as { error?: unknown } | null
  )?.error;

  if (serverError) {
    throw new Error(String(serverError));
  }

  return data as T;
}
