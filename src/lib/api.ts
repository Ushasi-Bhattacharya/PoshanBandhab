import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true}});
export async function invoke<T>(name: string, body: unknown): Promise<T> {
 const {data,error}=await supabase.functions.invoke(name,{body});
 if(error) {
  let message=error.message;
  if(error instanceof FunctionsHttpError) {
   const text=await error.context.text();let parsed: {error?:string}|null=null;
   try {parsed=JSON.parse(text) as {error?:string};} catch { /* Expected non-JSON gateway error. */ }
   message=parsed?.error||`Request failed (HTTP ${error.context.status}). Please retry or sign in again.`;
  }
  throw new Error(message);
 }
 if(data?.error) throw new Error(String(data.error));
 return data as T;
}
