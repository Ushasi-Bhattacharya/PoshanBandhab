import { createClient } from 'npm:@supabase/supabase-js@2';
import { AppError } from './cors.ts';
import type { AppState } from './model.ts';
export const admin = () => createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
export async function context(req: Request) {
 const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
 if (!token) throw new AppError(401, 'Sign in to use recipe intelligence.');
 const db = admin(); const { data: { user }, error } = await db.auth.getUser(token);
 if (error || !user) throw new AppError(401, 'Your session expired. Please sign in again.');
 const { data, error: workspaceError } = await db.from('nutrition_workspaces').select('state').eq('user_id', user.id).maybeSingle();
 if (workspaceError) throw new AppError(500, 'Unable to load private preferences.');
 if (!data?.state?.profile) throw new AppError(409, 'Finish creating your private workspace before searching.');
 return { db, user, state: data.state as AppState };
}
